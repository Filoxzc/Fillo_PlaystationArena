<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Maintenance extends Model
{
    protected $table = 'maintenance';
    protected $fillable = ['playstation_id', 'description', 'maintenance_date', 'completed_date', 'cost', 'status'];
    protected $casts = ['cost' => 'float', 'maintenance_date' => 'date:Y-m-d', 'completed_date' => 'date:Y-m-d'];

    public function playstation() { return $this->belongsTo(Playstation::class); }

    /**
     * Sinkronkan status unit dengan data maintenance.
     * Unit yang sedang disewa tidak pernah diubah di sini.
     */
    public static function syncUnit(int $playstationId): void
    {
        $ps = Playstation::lockForUpdate()->find($playstationId);
        if (! $ps || $ps->status === 'rented') return;

        $active = static::where('playstation_id', $playstationId)->where('status', 'in_progress')->exists();
        if ($active) {
            $ps->update(['status' => 'maintenance']);
        } elseif ($ps->status === 'maintenance') {
            $ps->update(['status' => 'available']);
        }
    }
}
