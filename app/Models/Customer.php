<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Customer extends Model
{
    protected $fillable = ['customer_code', 'name', 'phone', 'address'];

    public function rentals() { return $this->hasMany(Rental::class); }

    public static function nextCode(): string
    {
        $n = (static::max('id') ?? 0) + 1;
        while (static::where('customer_code', $code = 'CUS-'.str_pad((string) $n, 4, '0', STR_PAD_LEFT))->exists()) {
            $n++;
        }
        return $code;
    }
}
