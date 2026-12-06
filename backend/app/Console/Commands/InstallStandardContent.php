<?php

namespace App\Console\Commands;

use App\Models\Game;
use App\Models\Harbor;
use App\Models\Scenario;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class InstallStandardContent extends Command
{
    protected $signature = 'game:install-standard-content {--owner= : ID van de beheerder die eigenaar wordt}';

    protected $description = 'Installeer de meegeleverde standaardhavens en games in een lege officiële catalogus';

    public function handle(): int
    {
        $catalog = json_decode(file_get_contents(database_path('data/standard-content.json')), true, 512, JSON_THROW_ON_ERROR);
        if (($catalog['version'] ?? null) !== 1) {
            throw new RuntimeException('Onbekende versie van de standaardinhoud.');
        }

        $created = DB::transaction(function () use ($catalog) {
            // All installations lock the same administrator, including with --owner.
            $firstAdmin = User::whereIn('role', [User::ROLE_ADMIN, User::ROLE_SUPER_ADMIN])
                ->orderBy('id')->lockForUpdate()->first();
            $owner = $this->option('owner') === null ? $firstAdmin
                : User::whereIn('role', [User::ROLE_ADMIN, User::ROLE_SUPER_ADMIN])->find($this->option('owner'));
            if (!$firstAdmin || !$owner) {
                throw new RuntimeException('Maak eerst een beheerdersaccount, of geef het juiste beheerders-ID mee met --owner.');
            }
            if (Harbor::where('is_official', true)->exists()
                || Scenario::where('is_official', true)->exists()
                || Game::where('is_official', true)->exists()) {
                return false;
            }

            $harbors = [];
            foreach ($catalog['harbors'] as $item) {
                $harbors[$item['key']] = Harbor::create([
                    'user_id' => $owner->id, 'is_official' => true, 'is_public' => true,
                    'json_data' => $item['data'],
                ]);
            }

            $scenarios = [];
            foreach ($catalog['scenarios'] as $item) {
                if (!isset($harbors[$item['harbor']])) {
                    throw new RuntimeException('De basisset verwijst naar een ontbrekende haven.');
                }
                $scenarios[$item['key']] = Scenario::create([
                    'user_id' => $owner->id, 'harbor_id' => $harbors[$item['harbor']]->id,
                    'name' => $item['name'], 'description' => $item['description'],
                    'points' => $item['points'], 'time_limit' => $item['time_limit'],
                    'json_data' => $item['data'], 'is_official' => true,
                ]);
            }

            foreach ($catalog['games'] as $item) {
                $game = Game::create([
                    'user_id' => $owner->id, 'name' => $item['name'], 'description' => $item['description'],
                    'end_message' => $item['end_message'] ?? null,
                    'start_points' => $item['start_points'], 'target_points' => $item['target_points'],
                    'is_official' => true, 'is_public' => true,
                ]);
                $sequence = [];
                foreach ($item['scenarios'] as $index => $key) {
                    if (!isset($scenarios[$key])) {
                        throw new RuntimeException('De basisset verwijst naar een ontbrekende opdracht.');
                    }
                    $sequence[$scenarios[$key]->id] = ['order' => $index + 1];
                }
                $game->scenarios()->attach($sequence);
            }
            return true;
        }, 3);

        if ($created) {
            $this->info('Basisset geïnstalleerd: '.count($catalog['harbors']).' havens, '.count($catalog['scenarios']).' opdrachten en '.count($catalog['games']).' games.');
        } else {
            $this->info('Er bestaat al officiële inhoud. De huidige catalogus is behouden; de basisset is overgeslagen.');
        }
        return self::SUCCESS;
    }
}
