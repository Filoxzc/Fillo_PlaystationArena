<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Rental extends Model
{
    protected $fillable = [
        'rental_code', 'customer_id', 'user_id', 'rental_date', 'start_time', 'planned_end_time',
        'actual_end_time', 'total_hours', 'total_price', 'status',
    ];

    protected $casts = [
        'rental_date' => 'date:Y-m-d',
        'start_time' => 'datetime',
        'planned_end_time' => 'datetime',
        'actual_end_time' => 'datetime',
        'total_price' => 'float',
    ];

    protected $appends = ['paid_total', 'remaining', 'payment_status'];

    public function customer() { return $this->belongsTo(Customer::class); }
    public function user() { return $this->belongsTo(User::class); }
    public function details() { return $this->hasMany(RentalDetail::class); }
    public function payments() { return $this->hasMany(Payment::class); }

    public function getPaidTotalAttribute(): float
    {
        return (float) $this->payments->sum('amount');
    }

    public function getRemainingAttribute(): float
    {
        return max(0, (float) $this->total_price - $this->paid_total);
    }

    public function getPaymentStatusAttribute(): string
    {
        $paid = $this->paid_total;
        if ($paid <= 0) return 'unpaid';
        return $paid >= (float) $this->total_price ? 'paid' : 'partial';
    }

    /** Tandai transaksi yang melewati batas waktu sebagai "late". */
    public static function syncLate(): void
    {
        static::where('status', 'ongoing')->where('planned_end_time', '<', now())->update(['status' => 'late']);
    }

    public static function nextCode($date): string
    {
        $prefix = 'RNT-'.$date->format('Ymd').'-';
        $last = static::where('rental_code', 'like', $prefix.'%')->orderByDesc('rental_code')->value('rental_code');
        $n = $last ? ((int) substr($last, -4)) + 1 : 1;
        return $prefix.str_pad((string) $n, 4, '0', STR_PAD_LEFT);
    }
}
