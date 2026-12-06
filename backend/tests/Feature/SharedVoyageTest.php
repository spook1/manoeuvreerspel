<?php

namespace Tests\Feature;

use App\Models\Harbor;
use App\Models\Scenario;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SharedVoyageTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        // Historical role migrations contain MySQL-only ALTER ENUM statements.
        // Use the real schema migrations relevant to this feature on a fresh in-memory DB.
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:']);
        DB::purge('sqlite');
        foreach ([
            '0001_01_01_000000_create_users_table.php',
            '2025_02_15_120000_add_role_to_users_table.php',
            '2025_02_16_100000_create_harbors_table.php',
            '2026_03_01_174703_create_scenarios_table.php',
            '2026_03_08_110647_add_is_official_to_scenarios_table.php',
            '2026_12_04_160000_create_shared_voyages_table.php',
        ] as $migration) {
            (require database_path('migrations/'.$migration))->up();
        }
        // Equivalent of the two MySQL role ENUM alterations on SQLite.
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('role'));
        Schema::table('users', fn (Blueprint $table) => $table->enum('role', ['user', 'speler', 'pro', 'gamemaster', 'admin', 'super_admin'])->default('speler'));
    }

    private function maker(string $role = 'pro'): User
    {
        return User::create(['name' => 'Maker', 'email' => uniqid().'@example.test', 'password' => 'test-password', 'role' => $role]);
    }

    private function harbor(User $owner, bool $official = false): Harbor
    {
        return Harbor::create(['user_id' => $owner->id, 'is_official' => $official, 'json_data' => [
            'name' => 'Testhaven', 'version' => '1', 'boatStart' => ['x' => 100, 'y' => 100, 'heading' => 0],
            'jetties' => [], 'piles' => [], 'worldBounds' => ['minX' => 0, 'minY' => 0, 'maxX' => 1000, 'maxY' => 700],
            'private_notes' => 'Never publish this',
        ]]);
    }

    private function track(): array
    {
        return [['x' => 100, 'y' => 100, 't' => 0], ['x' => 90, 'y' => 100, 't' => 2]];
    }

    public function test_guest_can_share_each_intro_lesson(): void
    {
        foreach ([1, 2, 3] as $lesson) {
            $token = $this->postJson('/api/shared-voyages', ['lesson' => $lesson, 'track' => $this->track()])
                ->assertCreated()->json('token');
            $this->getJson('/api/shared-voyages/'.$token)->assertOk()->assertJsonPath('lesson', $lesson)
                ->assertJsonPath('track.1.x', 90);
        }
    }

    public function test_public_scenario_snapshot_survives_source_changes_and_removes_private_fields(): void
    {
        $owner = $this->maker();
        $harbor = $this->harbor($owner, true);
        $scenario = Scenario::create(['user_id' => $owner->id, 'harbor_id' => $harbor->id, 'name' => 'Opdracht',
            'is_official' => true, 'json_data' => ['coins' => [], 'mooringSpots' => [],
                'physics' => ['windForceFactor' => 2.34567], 'private_notes' => 'secret']]);
        $token = $this->postJson('/api/shared-voyages', ['harbor_id' => $harbor->id,
            'scenario_id' => $scenario->id, 'track' => $this->track()])->assertCreated()->json('token');
        $harbor->update(['json_data' => ['name' => 'Changed']]);
        $scenario->delete();
        $snapshot = $this->getJson('/api/shared-voyages/'.$token)->assertOk()->assertJsonPath('harbor.name', 'Testhaven')
            ->assertJsonPath('scenario.name', 'Opdracht')->assertJsonPath('harbor.worldBounds.maxX', 1000)
            ->assertJsonPath('scenario.physics.windForceFactor', 2.34567)->json();
        $this->assertArrayNotHasKey('private_notes', $snapshot['harbor']);
        $this->assertArrayNotHasKey('private_notes', $snapshot['scenario']);
        $this->assertArrayNotHasKey('user_id', $snapshot);
    }

    public function test_guest_and_other_maker_cannot_share_a_private_harbor(): void
    {
        $harbor = $this->harbor($this->maker());
        $payload = ['harbor_id' => $harbor->id, 'track' => $this->track()];
        $this->postJson('/api/shared-voyages', $payload)->assertForbidden();
        Sanctum::actingAs($this->maker());
        $this->postJson('/api/shared-voyages', $payload)->assertForbidden();
    }

    public function test_owner_with_creator_role_can_share_private_harbor_and_scenario(): void
    {
        foreach (['pro', 'gamemaster', 'admin', 'super_admin'] as $role) {
            $owner = $this->maker($role);
            Sanctum::actingAs($owner);
            $harbor = $this->harbor($owner);
            $scenario = Scenario::create(['user_id' => $owner->id, 'harbor_id' => $harbor->id,
                'name' => 'Eigen opdracht', 'json_data' => ['coins' => [], 'mooringSpots' => []]]);
            $this->postJson('/api/shared-voyages', ['harbor_id' => $harbor->id,
                'scenario_id' => $scenario->id, 'track' => $this->track()])->assertCreated();
        }
    }

    public function test_player_role_cannot_publish_own_private_harbor(): void
    {
        $owner = $this->maker('speler');
        Sanctum::actingAs($owner);
        $this->postJson('/api/shared-voyages', ['harbor_id' => $this->harbor($owner)->id, 'track' => []])->assertForbidden();
    }

    public function test_private_scenario_in_official_harbor_stays_protected_and_wrong_harbor_is_rejected(): void
    {
        $owner = $this->maker();
        $harbor = $this->harbor($owner, true);
        $scenario = Scenario::create(['user_id' => $owner->id, 'harbor_id' => $harbor->id, 'name' => 'Private', 'json_data' => []]);
        $this->postJson('/api/shared-voyages', ['harbor_id' => $harbor->id, 'scenario_id' => $scenario->id, 'track' => []])->assertForbidden();
        $this->postJson('/api/shared-voyages', ['harbor_id' => $this->harbor($owner, true)->id,
            'scenario_id' => $scenario->id, 'track' => []])->assertUnprocessable();
    }

    public function test_shared_copy_can_be_replayed_and_reshared_with_a_new_route(): void
    {
        $source = $this->postJson('/api/shared-voyages', ['lesson' => 2, 'track' => $this->track()])->assertCreated()->json('token');
        $token = $this->postJson('/api/shared-voyages', ['source_token' => $source, 'track' => []])->assertCreated()->json('token');
        $this->getJson('/api/shared-voyages/'.$token)->assertOk()->assertJsonPath('lesson', 2)->assertJsonPath('track', []);
        $this->getJson('/api/shared-voyages/'.$source)->assertJsonCount(2, 'track');
        $this->assertNotSame($source, $token);
    }

    public function test_invalid_payloads_and_unknown_tokens_are_rejected(): void
    {
        foreach ([['lesson' => 4, 'track' => []], ['lesson' => 1, 'track' => [['x' => 'bad', 'y' => 0, 't' => 0]]],
            ['lesson' => 1, 'track' => array_fill(0, 6001, $this->track()[0])]] as $payload) {
            $this->postJson('/api/shared-voyages', $payload)->assertUnprocessable();
        }
        $this->getJson('/api/shared-voyages/'.str_repeat('z', 40))->assertNotFound();
    }

    public function test_practice_wind_factor_is_preserved_in_shared_and_reshared_routes(): void
    {
        $harbor = $this->harbor($this->maker(), true);
        foreach ([0, 1.234567, 5] as $factor) {
            $token = $this->postJson('/api/shared-voyages', ['harbor_id' => $harbor->id,
                'track' => $this->track(), 'physics' => ['windForceFactor' => $factor]])->assertCreated()->json('token');
            $this->getJson('/api/shared-voyages/'.$token)->assertOk()->assertJsonPath('practicePhysics.windForceFactor', $factor);
            $copy = $this->postJson('/api/shared-voyages', ['source_token' => $token, 'track' => []])->assertCreated()->json('token');
            $this->getJson('/api/shared-voyages/'.$copy)->assertOk()->assertJsonPath('practicePhysics.windForceFactor', $factor);
        }
        foreach ([-0.1, 5.1, 'invalid'] as $factor) {
            $this->postJson('/api/shared-voyages', ['harbor_id' => $harbor->id,
                'track' => [], 'physics' => ['windForceFactor' => $factor]])->assertUnprocessable();
        }
    }
}
