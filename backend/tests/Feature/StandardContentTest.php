<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\Harbor;
use App\Models\Scenario;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StandardContentTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:']);
        DB::purge('sqlite');
        // Historical later role migrations use MySQL ALTER ENUM. The original role
        // migration supports the admin role needed for these isolated import tests.
        foreach ([
            '0001_01_01_000000_create_users_table.php',
            '2025_02_15_120000_add_role_to_users_table.php',
            '2025_02_16_100000_create_harbors_table.php',
            '2026_03_01_174703_create_scenarios_table.php',
            '2026_03_01_174746_create_games_table.php',
            '2026_03_01_174747_create_game_scenario_table.php',
            '2026_03_08_110647_add_is_official_to_scenarios_table.php',
            '2026_03_08_134000_add_is_official_to_games_table.php',
            '2026_03_08_163850_add_points_to_games_table.php',
            '2026_12_06_180000_add_end_message_to_games_table.php',
        ] as $migration) {
            (require database_path('migrations/'.$migration))->up();
        }
    }

    private function owner(): User
    {
        return User::create(['name' => 'Testbeheerder', 'email' => 'admin@example.test', 'password' => 'test-only-password', 'role' => 'admin']);
    }

    public function test_installation_preserves_private_content_and_remaps_references(): void
    {
        $owner = $this->owner();
        $private = Harbor::create(['user_id' => $owner->id, 'json_data' => ['name' => 'Eigen haven']]);
        $this->artisan('game:install-standard-content', ['--owner' => $owner->id])->assertSuccessful();

        $this->assertSame(5, Harbor::where('is_official', true)->count());
        $this->assertSame(13, Scenario::where('is_official', true)->count());
        $this->assertSame(3, Game::where('is_official', true)->count());
        $this->assertSame('Eigen haven', $private->fresh()->json_data['name']);
        $catalog = json_decode(file_get_contents(database_path('data/standard-content.json')), true);
        $harborNames = collect($catalog['harbors'])->mapWithKeys(fn ($item) => [$item['key'] => $item['data']['name']]);
        foreach ($catalog['scenarios'] as $item) {
            $scenario = Scenario::where('name', $item['name'])->firstOrFail();
            $this->assertSame($harborNames[$item['harbor']], $scenario->harbor->json_data['name']);
            $this->assertSame($owner->id, $scenario->user_id);
        }
        $tutorial = Game::where('name', 'Tutorial')->firstOrFail();
        $this->assertSame(['Tutorial 1', 'Tutorial 2', 'Tutorial 3', 'Tutorial 4', 'Tutorial 5', 'Tutorial 6'], $tutorial->scenarios->pluck('name')->all());
    }

    public function test_repeated_installation_preserves_edits_and_game_order(): void
    {
        $owner = $this->owner();
        $this->artisan('game:install-standard-content')->assertSuccessful();
        $harbor = Harbor::where('is_official', true)->firstOrFail();
        $data = $harbor->json_data;
        $data['name'] = 'Mijn aangepaste standaardhaven';
        $harbor->update(['json_data' => $data]);
        $tutorial = Game::where('name', 'Tutorial')->firstOrFail();
        $tutorial->update(['name' => 'Mijn eigen introductie']);
        $firstScenario = $tutorial->scenarios()->first();
        $tutorial->scenarios()->updateExistingPivot($firstScenario->id, ['order' => 100]);

        $this->artisan('game:install-standard-content', ['--owner' => $owner->id])->assertSuccessful();
        $this->assertDatabaseCount('harbors', 5);
        $this->assertDatabaseCount('scenarios', 13);
        $this->assertDatabaseCount('games', 3);
        $this->assertSame($data, $harbor->fresh()->json_data);
        $this->assertSame('Mijn eigen introductie', $tutorial->fresh()->name);
        $this->assertSame(100, (int) $tutorial->scenarios()->find($firstScenario->id)->pivot->order);
    }

    public function test_import_failure_rolls_back_the_whole_basis_set(): void
    {
        $this->owner();
        Game::creating(function () { throw new RuntimeException('Simulated import failure'); });
        try {
            $this->artisan('game:install-standard-content');
            $this->fail('The failed import should throw.');
        } catch (RuntimeException $error) {
            $this->assertSame('Simulated import failure', $error->getMessage());
        } finally {
            Game::flushEventListeners();
        }
        $this->assertDatabaseCount('harbors', 0);
        $this->assertDatabaseCount('scenarios', 0);
        $this->assertDatabaseCount('games', 0);
    }

    public function test_owner_can_save_read_and_clear_a_game_ending(): void
    {
        $owner = $this->owner();
        $game = Game::create(['user_id' => $owner->id, 'name' => 'Tutorial', 'is_official' => true]);
        Sanctum::actingAs($owner);
        $this->putJson('/api/games/'.$game->id, ['end_message' => "Goed gedaan.\nKies je volgende spel."])
            ->assertOk()->assertJsonPath('game.end_message', "Goed gedaan.\nKies je volgende spel.");
        $this->getJson('/api/games/'.$game->id)->assertOk()->assertJsonPath('end_message', "Goed gedaan.\nKies je volgende spel.");
        $this->putJson('/api/games/'.$game->id, ['name' => 'Tutorial vernieuwd'])->assertOk();
        $this->assertSame("Goed gedaan.\nKies je volgende spel.", $game->fresh()->end_message);
        $this->putJson('/api/games/'.$game->id, ['end_message' => null])->assertOk()->assertJsonPath('game.end_message', null);
    }

    public function test_another_maker_can_save_a_copy_with_an_ending_and_cannot_overwrite_the_original(): void
    {
        $owner = $this->owner();
        $game = Game::create(['user_id' => $owner->id, 'name' => 'Tutorial', 'end_message' => 'Originele afsluiting', 'is_official' => true]);
        $maker = User::create(['name' => 'Maker', 'email' => 'maker@example.test', 'password' => 'test-only-password', 'role' => 'pro']);
        Sanctum::actingAs($maker);
        $this->putJson('/api/games/'.$game->id, ['end_message' => 'Overschrijven'])->assertForbidden();
        $this->postJson('/api/games', ['name' => 'Mijn tutorial', 'end_message' => 'Mijn afsluiting', 'scenario_ids' => []])
            ->assertCreated()->assertJsonPath('game.end_message', 'Mijn afsluiting')->assertJsonPath('game.user_id', $maker->id);
        $this->assertSame('Originele afsluiting', $game->fresh()->end_message);
    }
}
