<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Maintenance;
use App\Models\Payment;
use App\Models\Playstation;
use App\Models\Rental;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::create(['name' => 'Admin Fillo', 'email' => 'admin@fillo.test', 'password' => 'password', 'role' => 'admin']);
        $staff = User::create(['name' => 'Petugas Fillo', 'email' => 'petugas@fillo.test', 'password' => 'password', 'role' => 'petugas']);

        $units = [
            ['Arena Alpha', 'PS5', 15000], ['Arena Beta', 'PS5', 15000], ['Arena Gamma', 'PS5', 15000],
            ['Lounge One', 'PS4', 10000], ['Lounge Two', 'PS4', 10000], ['Lounge Three', 'PS4', 10000],
            ['Lounge Four', 'PS4', 10000], ['Classic One', 'PS3', 6000], ['Classic Two', 'PS3', 6000],
            ['Classic Three', 'PS3', 6000],
        ];
        foreach ($units as [$name, $type, $price]) {
            Playstation::create([
                'ps_code' => Playstation::nextCode(), 'name' => $name, 'type' => $type, 'price_per_hour' => $price,
                'status' => 'available', 'description' => "Unit $type lengkap dengan 2 stik dan layar 4K/Full HD.",
            ]);
        }

        $names = ['Budi Santoso', 'Rizky Pratama', 'Dimas Aditya', 'Fajar Nugroho', 'Andi Wijaya', 'Rafi Maulana',
            'Bagas Saputra', 'Putra Mahendra', 'Galang Ramadhan', 'Yoga Permana', 'Arya Kusuma', 'Dewi Lestari',
            'Nadia Putri', 'Kevin Hartono', 'Reza Firmansyah'];
        foreach ($names as $i => $n) {
            Customer::create([
                'customer_code' => Customer::nextCode(), 'name' => $n,
                'phone' => '0812'.str_pad((string) (34560000 + $i * 137), 8, '0', STR_PAD_LEFT),
                'address' => 'Mulyorejo, Surabaya',
            ]);
        }

        // Riwayat transaksi selesai (10 hari terakhir)
        $methods = ['cash', 'transfer', 'qris'];
        for ($i = 0; $i < 22; $i++) {
            $start = now()->subDays(rand(0, 9))->setTime(rand(10, 20), 0, 0);
            if ($start->isFuture()) $start = now()->subHours(5)->startOfHour();
            $unit = Playstation::find(rand(1, 10));
            $hours = rand(1, 5);
            $rental = Rental::create([
                'rental_code' => Rental::nextCode($start),
                'customer_id' => rand(1, 15), 'user_id' => rand(0, 1) ? $admin->id : $staff->id,
                'rental_date' => $start->toDateString(), 'start_time' => $start,
                'planned_end_time' => $start->copy()->addHours($hours), 'actual_end_time' => $start->copy()->addHours($hours),
                'total_hours' => $hours, 'total_price' => $unit->price_per_hour * $hours, 'status' => 'completed',
            ]);
            $rental->details()->create([
                'playstation_id' => $unit->id, 'price_per_hour' => $unit->price_per_hour,
                'duration' => $hours, 'subtotal' => $unit->price_per_hour * $hours,
            ]);
            Payment::create([
                'rental_id' => $rental->id, 'received_by' => $rental->user_id, 'amount' => $rental->total_price,
                'payment_method' => $methods[array_rand($methods)], 'payment_status' => 'paid',
                'payment_date' => $start->copy()->addHours($hours),
            ]);
        }

        // Dua rental yang sedang berjalan
        foreach ([[1, 3, 2], [5, 7, 3]] as [$psId, $custId, $hours]) {
            $unit = Playstation::find($psId);
            $start = now()->subMinutes(30);
            $rental = Rental::create([
                'rental_code' => Rental::nextCode($start), 'customer_id' => $custId, 'user_id' => $staff->id,
                'rental_date' => $start->toDateString(), 'start_time' => $start,
                'planned_end_time' => $start->copy()->addHours($hours), 'total_hours' => $hours,
                'total_price' => $unit->price_per_hour * $hours, 'status' => 'ongoing',
            ]);
            $rental->details()->create([
                'playstation_id' => $unit->id, 'price_per_hour' => $unit->price_per_hour,
                'duration' => $hours, 'subtotal' => $unit->price_per_hour * $hours,
            ]);
            $unit->update(['status' => 'rented']);
        }

        // Maintenance contoh
        Maintenance::create(['playstation_id' => 10, 'description' => 'Ganti thermal paste & bersihkan kipas', 'maintenance_date' => now()->toDateString(), 'cost' => 75000, 'status' => 'in_progress']);
        Playstation::find(10)->update(['status' => 'maintenance']);
        Maintenance::create(['playstation_id' => 8, 'description' => 'Ganti stik kiri', 'maintenance_date' => now()->subDays(6)->toDateString(), 'completed_date' => now()->subDays(5)->toDateString(), 'cost' => 120000, 'status' => 'completed']);
    }
}
