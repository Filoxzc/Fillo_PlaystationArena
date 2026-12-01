<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Maintenance;
use App\Models\Playstation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MaintenanceController extends Controller
{
    public function index(Request $request)
    {
        $q = Maintenance::with('playstation');
        if ($s = $request->query('status')) $q->where('status', $s);
        if ($p = $request->query('playstation_id')) $q->where('playstation_id', $p);
        return $q->orderByDesc('maintenance_date')->orderByDesc('id')->get();
    }

    public function show(Maintenance $maintenance)
    {
        return $maintenance->load('playstation');
    }

    private function guardRented(int $psId, string $status): void
    {
        if ($status !== 'in_progress') return;
        $ps = Playstation::lockForUpdate()->findOrFail($psId);
        if ($ps->status === 'rented') {
            abort(422, "Unit {$ps->ps_code} sedang disewa. Selesaikan transaksi (pengembalian) terlebih dahulu.");
        }
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'playstation_id' => 'required|exists:playstations,id',
            'description' => 'required|string|max:1000',
            'maintenance_date' => 'required|date',
            'cost' => 'nullable|numeric|min:0',
            'status' => 'required|in:scheduled,in_progress,completed',
        ]);
        $data['cost'] = $data['cost'] ?? 0;
        if ($data['status'] === 'completed') $data['completed_date'] = now()->toDateString();

        $id = DB::transaction(function () use ($data) {
            $this->guardRented($data['playstation_id'], $data['status']);
            $m = Maintenance::create($data);
            Maintenance::syncUnit($m->playstation_id);
            return $m->id;
        });

        return response()->json(Maintenance::with('playstation')->find($id), 201);
    }

    public function update(Request $request, Maintenance $maintenance)
    {
        $data = $request->validate([
            'description' => 'required|string|max:1000',
            'maintenance_date' => 'required|date',
            'cost' => 'nullable|numeric|min:0',
            'status' => 'required|in:scheduled,in_progress,completed',
        ]);
        $data['cost'] = $data['cost'] ?? 0;
        $data['completed_date'] = $data['status'] === 'completed' ? ($maintenance->completed_date ?? now()->toDateString()) : null;

        DB::transaction(function () use ($data, $maintenance) {
            $this->guardRented($maintenance->playstation_id, $data['status']);
            $maintenance->update($data);
            Maintenance::syncUnit($maintenance->playstation_id);
        });

        return $maintenance->fresh()->load('playstation');
    }

    public function destroy(Maintenance $maintenance)
    {
        DB::transaction(function () use ($maintenance) {
            $psId = $maintenance->playstation_id;
            $maintenance->delete();
            Maintenance::syncUnit($psId);
        });
        return response()->json(['message' => 'Data maintenance dihapus.']);
    }
}
