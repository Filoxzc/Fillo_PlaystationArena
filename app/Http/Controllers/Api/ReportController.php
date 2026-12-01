<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Rental;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['from' => 'nullable|date', 'to' => 'nullable|date']);
        $from = Carbon::parse($request->query('from', now()->startOfMonth()->toDateString()))->startOfDay();
        $to = Carbon::parse($request->query('to', now()->toDateString()))->endOfDay();
        if ($to->lt($from)) abort(422, 'Tanggal akhir tidak boleh sebelum tanggal awal.');

        $pay = fn () => Payment::whereBetween('payment_date', [$from, $to]);

        $paymentsInRange = $pay()->orderBy('payment_date')->get(['payment_date', 'amount']);

        $daily = $paymentsInRange
            ->filter(fn ($p) => $p->payment_date !== null)
            ->groupBy(fn ($p) => $p->payment_date->toDateString())
            ->map(fn ($items, $period) => [
                'period' => $period,
                'total' => (float) $items->sum('amount'),
                'count' => $items->count(),
            ])
            ->values();

        $weekly = $paymentsInRange
            ->filter(fn ($p) => $p->payment_date !== null)
            ->groupBy(fn ($p) => $p->payment_date->copy()->startOfWeek()->toDateString())
            ->map(fn ($items, $startDate) => [
                'period' => Carbon::parse($startDate)->format('o-\WW'),
                'start_date' => $startDate,
                'total' => (float) $items->sum('amount'),
                'count' => $items->count(),
            ])
            ->values();

        $monthly = $paymentsInRange
            ->filter(fn ($p) => $p->payment_date !== null)
            ->groupBy(fn ($p) => $p->payment_date->format('Y-m'))
            ->map(fn ($items, $period) => [
                'period' => $period,
                'total' => (float) $items->sum('amount'),
                'count' => $items->count(),
            ])
            ->values();

        $rentalIds = fn () => Rental::whereBetween('rental_date', [$from->toDateString(), $to->toDateString()])->where('status', '!=', 'cancelled');

        $topUnits = DB::table('rental_details as rd')
            ->join('rentals as r', 'r.id', '=', 'rd.rental_id')
            ->join('playstations as p', 'p.id', '=', 'rd.playstation_id')
            ->whereBetween('r.rental_date', [$from->toDateString(), $to->toDateString()])
            ->where('r.status', '!=', 'cancelled')
            ->selectRaw('p.id, p.ps_code, p.name, p.type, COUNT(*) as rentals_count, SUM(rd.duration) as hours, SUM(rd.subtotal) as revenue')
            ->groupBy('p.id', 'p.ps_code', 'p.name', 'p.type')
            ->orderByDesc('rentals_count')->limit(5)->get();

        $topCustomers = DB::table('rentals as r')
            ->join('customers as c', 'c.id', '=', 'r.customer_id')
            ->whereBetween('r.rental_date', [$from->toDateString(), $to->toDateString()])
            ->where('r.status', '!=', 'cancelled')
            ->selectRaw('c.id, c.customer_code, c.name, COUNT(*) as rentals_count, SUM(r.total_price) as spent')
            ->groupBy('c.id', 'c.customer_code', 'c.name')
            ->orderByDesc('rentals_count')->limit(5)->get();

        $transactions = Rental::with(['customer', 'user', 'details.playstation', 'payments'])
            ->whereBetween('rental_date', [$from->toDateString(), $to->toDateString()])
            ->orderByDesc('start_time')->get();

        return response()->json([
            'range' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
            'summary' => [
                'total_revenue' => (float) $pay()->sum('amount'),
                'total_transactions' => $rentalIds()->count(),
                'cancelled_transactions' => Rental::whereBetween('rental_date', [$from->toDateString(), $to->toDateString()])->where('status', 'cancelled')->count(),
                'outstanding' => (float) $transactions->where('status', '!=', 'cancelled')->sum('remaining'),
            ],
            'daily' => $daily,
            'weekly' => $weekly,
            'monthly' => $monthly,
            'top_units' => $topUnits,
            'top_customers' => $topCustomers,
            'transactions' => $transactions,
        ]);
    }
}
