<?php

namespace App\Http\Controllers;

use App\Models\Harbor;
use App\Models\Scenario;
use App\Models\SharedVoyage;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class SharedVoyageController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'lesson' => 'nullable|integer|between:1,3',
            'source_token' => 'nullable|string|size:40|exists:shared_voyages,token',
            'harbor_id' => 'required_without_all:lesson,source_token|nullable|integer|exists:harbors,id',
            'scenario_id' => 'nullable|integer|exists:scenarios,id',
            'track' => 'present|array|max:6000',
            'track.*' => 'array:x,y,t',
            'track.*.x' => 'required|numeric|between:-10000000,10000000',
            'track.*.y' => 'required|numeric|between:-10000000,10000000',
            'track.*.t' => 'required|numeric|between:0,604800',
            'wind.direction' => 'nullable|numeric|between:0,360',
            'wind.force' => 'nullable|numeric|between:0,100',
            'physics' => 'nullable|array',
            'physics.mass' => 'nullable|numeric|min:0.1|max:100000',
            'physics.dragCoeff' => 'nullable|numeric|min:0|max:10000',
            'physics.lateralDragCoeff' => 'nullable|numeric|min:0|max:100000',
            'physics.windForceFactor' => 'nullable|numeric|min:0|max:5',
            'physics.thrustGain' => 'nullable|numeric|min:0|max:100000',
            'physics.rudderWashGain' => 'nullable|numeric|min:0|max:100000',
            'physics.rudderHydroGain' => 'nullable|numeric|min:0|max:100000',
            'physics.lineStrength' => 'nullable|numeric|min:0.1|max:100000',
            'physics.propDirection' => 'nullable|in:rechts,links',
        ]);
        $user = Auth::guard('sanctum')->user();
        $snapshot = ['version' => 1, 'track' => $data['track']];
        if (isset($data['source_token'])) {
            $snapshot = SharedVoyage::where('token', $data['source_token'])->firstOrFail()->snapshot;
            $snapshot['track'] = $data['track'];
        } elseif (isset($data['lesson'])) {
            $snapshot['lesson'] = $data['lesson'];
        } else {
            $harbor = Harbor::findOrFail($data['harbor_id']);
            $scenario = isset($data['scenario_id']) ? Scenario::findOrFail($data['scenario_id']) : null;
            abort_if($scenario && (int) $scenario->harbor_id !== (int) $harbor->id, 422, 'Scenario hoort bij een andere haven.');
            $creator = $user && in_array($user->role, ['pro', 'gamemaster', 'admin', 'super_admin'], true);
            $ownsHarbor = $creator && ((int) $harbor->user_id === (int) $user->id || $user->isAdmin());
            $ownsScenario = !$scenario || ($creator && ((int) $scenario->user_id === (int) $user->id || $user->isAdmin()));
            abort_unless(($harbor->is_official || $ownsHarbor)
                && (!$scenario || $scenario->is_official || $ownsScenario), 403, 'Je mag deze haven of opdracht niet delen.');
            $snapshot['harbor'] = Arr::only($harbor->json_data ?? [], [
                'name', 'version', 'boatStart', 'bounds', 'worldBounds', 'wind',
                'jetties', 'piles', 'shores', 'npcs', 'mooringSpots', 'coins'
            ]);
            $snapshot['harbor']['id'] = 'shared';
            $snapshot['scenario'] = $scenario ? [
                'id' => 'shared',
                'harborId' => 'shared',
                'name' => $scenario->name,
                'description' => $scenario->description,
                ...Arr::only($scenario->json_data ?? [], [
                    'wind', 'boatStart', 'instructions', 'mooringSpots', 'coins',
                    'physics', 'objectPenalties', 'coinSettings'
                ])
            ] : null;
            if (!$scenario) {
                $snapshot['harbor']['wind'] = $data['wind'] ?? $snapshot['harbor']['wind'] ?? ['direction' => 0, 'force' => 0];
                $snapshot['practicePhysics'] = Arr::only($data['physics'] ?? [], [
                    'mass', 'dragCoeff', 'lateralDragCoeff', 'windForceFactor', 'thrustGain', 'rudderWashGain',
                    'rudderHydroGain', 'lineStrength', 'propDirection'
                ]);
            }
        }
        $share = SharedVoyage::create([
            'token' => Str::random(40),
            'user_id' => $user?->id,
            'snapshot' => $snapshot,
        ]);
        return response()->json(['token' => $share->token], 201);
    }

    public function show(string $token)
    {
        $share = SharedVoyage::where('token', $token)->firstOrFail();
        return response()->json($share->snapshot);
    }
}
