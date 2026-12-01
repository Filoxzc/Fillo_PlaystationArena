<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Payment extends Model
{
    protected $fillable = ['rental_id', 'received_by', 'amount', 'payment_method', 'payment_status', 'payment_date', 'proof_image'];
    protected $casts = ['amount' => 'float', 'payment_date' => 'datetime'];
    protected $appends = ['proof_url'];

    public function rental() { return $this->belongsTo(Rental::class); }
    public function receiver() { return $this->belongsTo(User::class, 'received_by'); }

    public function getProofUrlAttribute(): ?string
    {
        return $this->proof_image ? '/storage/'.ltrim($this->proof_image, '/') : null;
    }

    /** Hitung ulang status tiap baris pembayaran secara kronologis (partial / paid). */
    public static function resync(Rental $rental): void
    {
        $running = 0;
        foreach ($rental->payments()->orderBy('payment_date')->orderBy('id')->get() as $p) {
            $running += (float) $p->amount;
            $p->update(['payment_status' => $running >= (float) $rental->total_price ? 'paid' : 'partial']);
        }
    }
}
