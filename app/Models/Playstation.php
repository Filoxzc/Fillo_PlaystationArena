<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Playstation extends Model
{
    protected $fillable = ['ps_code', 'name', 'type', 'price_per_hour', 'status', 'description', 'image'];
    protected $casts = ['price_per_hour' => 'float'];
    protected $appends = ['image_url'];

    public function getImageUrlAttribute(): ?string
    {
        return $this->image ? '/storage/'.ltrim($this->image, '/') : null;
    }

    public function rentalDetails() { return $this->hasMany(RentalDetail::class); }
    public function maintenances() { return $this->hasMany(Maintenance::class); }

    public static function nextCode(): string
    {
        $n = (static::max('id') ?? 0) + 1;
        while (static::where('ps_code', $code = 'PS-'.str_pad((string) $n, 3, '0', STR_PAD_LEFT))->exists()) {
            $n++;
        }
        return $code;
    }
}
