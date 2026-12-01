<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RentalDetail extends Model
{
    protected $fillable = ['rental_id', 'playstation_id', 'price_per_hour', 'duration', 'subtotal'];
    protected $casts = ['price_per_hour' => 'float', 'subtotal' => 'float'];

    public function rental() { return $this->belongsTo(Rental::class); }
    public function playstation() { return $this->belongsTo(Playstation::class); }
}
