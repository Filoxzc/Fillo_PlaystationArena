<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Maintenance;
use App\Models\Payment;
use App\Models\Playstation;
use App\Models\Rental;

class DashboardController extends Controller
{
    public function index()
    {
        Rental::syncLate();
        $now = now();

        $stats = [
            'total_units' => Playstation::count(),
            'available_units' => Playstation::where('status', 'available')->count(),
            'rented_units' => Playstation::where('status', 'rented')->count(),
            'maintenance_units' => Playstation::where('status', 'maintenance')->count(),
            'total_customers' => Customer::count(),
            'active_rentals' => Rental::whereIn('status', ['ongoing', 'late'])->count(),
            'today_revenue' => (float) Payment::whereDate('payment_date', $now->toDateString())->sum('amount'),
            'monthly_revenue' => (float) Payment::whereYear('payment_date', $now->year)->whereMonth('payment_date', $now->month)->sum('amount'),
        ];

        // Grafik pendapatan 7 hari terakhir
        $raw = Payment::selectRaw('DATE(payment_date) as d, SUM(amount) as total')
            ->where('payment_date', '>=', $now->copy()->subDays(6)->startOfDay())
            ->groupBy('d')->pluck('total', 'd');
        $chart = [];
        for ($i = 6; $i >= 0; $i--) {
            $d = $now->copy()->subDays($i);
            $chart[] = ['date' => $d->toDateString(), 'label' => $d->format('d/m'), 'total' => (float) ($raw[$d->toDateString()] ?? 0)];
        }

        $recent = Rental::with(['customer', 'details.playstation', 'payments'])->orderByDesc('id')->limit(6)->get();
        $active = Rental::with(['customer', 'details.playstation'])->whereIn('status', ['ongoing', 'late'])->orderBy('planned_end_time')->get();
        $units = Playstation::orderBy('ps_code')->get(['id', 'ps_code', 'name', 'type', 'status']);

        // Recent activities: gabungan transaksi, pembayaran, maintenance
        $activities = collect();
        foreach (Rental::with('customer')->latest()->limit(5)->get() as $r) {
            $activities->push(['type' => 'rental', 'text' => "{$r->customer->name} memulai rental {$r->rental_code}", 'at' => $r->created_at]);
        }
        foreach (Payment::with('rental')->latest()->limit(5)->get() as $p) {
            $activities->push(['type' => 'payment', 'text' => 'Pembayaran Rp '.number_format($p->amount, 0, ',', '.')." untuk {$p->rental->rental_code} ({$p->payment_method})", 'at' => $p->created_at]);
        }
        foreach (Maintenance::with('playstation')->latest()->limit(5)->get() as $m) {
            $activities->push(['type' => 'maintenance', 'text' => "Maintenance {$m->playstation->ps_code}: {$m->description} ({$m->status})", 'at' => $m->updated_at]);
        }
        $activities = $activities->sortByDesc('at')->take(8)->values();

        return response()->json(compact('stats', 'chart', 'recent', 'active', 'units', 'activities'));
    }
}
