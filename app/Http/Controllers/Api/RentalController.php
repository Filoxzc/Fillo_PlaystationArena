<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Maintenance;
use App\Models\Payment;
use App\Models\Playstation;
use App\Models\Rental;
use App\Models\RentalDetail;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RentalController extends Controller
{
    /** Toleransi keterlambatan (menit) sebelum dihitung jam tambahan. */
    private const GRACE_MINUTES = 5;

    private function full(int $id): Rental
    {
        return Rental::with(['customer', 'user', 'details.playstation', 'payments.receiver'])->findOrFail($id);
    }

    public function index(Request $request)
    {
        Rental::syncLate();
        $q = Rental::with(['customer', 'user', 'details.playstation', 'payments']);

        if ($st = $request->query('status')) $q->where('status', $st);
        if ($s = $request->query('search')) {
            $q->where(fn ($w) => $w->where('rental_code', 'like', "%$s%")
                ->orWhereHas('customer', fn ($c) => $c->where('name', 'like', "%$s%")));
        }
        if ($f = $request->query('from')) $q->whereDate('rental_date', '>=', $f);
        if ($t = $request->query('to')) $q->whereDate('rental_date', '<=', $t);

        return $q->orderByDesc('start_time')->limit(500)->get();
    }

    public function show(Rental $rental)
    {
        Rental::syncLate();
        return $this->full($rental->id);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'customer_id' => 'required|exists:customers,id',
            'items' => 'required|array|min:1',
            'items.*.playstation_id' => 'required|integer|distinct|exists:playstations,id',
            'items.*.duration' => 'required|integer|min:1|max:24',
            'start_time' => 'nullable|date',
        ]);

        $rentalId = DB::transaction(function () use ($data, $request) {
            $ids = collect($data['items'])->pluck('playstation_id')->all();

            // Kunci baris unit agar dua kasir tidak bisa menyewa unit yang sama bersamaan.
            $units = Playstation::whereIn('id', $ids)->lockForUpdate()->get()->keyBy('id');

            foreach ($units as $u) {
                if ($u->status !== 'available') {
                    abort(422, "Unit {$u->ps_code} tidak tersedia (status: {$u->status}).");
                }
            }
            $busy = RentalDetail::whereIn('playstation_id', $ids)
                ->whereHas('rental', fn ($q) => $q->whereIn('status', ['ongoing', 'late']))->exists();
            if ($busy) abort(422, 'Salah satu unit masih terikat transaksi aktif.');

            $start = ! empty($data['start_time']) ? Carbon::parse($data['start_time']) : now();
            $maxHours = (int) max(array_column($data['items'], 'duration'));

            $rental = Rental::create([
                'rental_code' => Rental::nextCode($start),
                'customer_id' => $data['customer_id'],
                'user_id' => $request->user()->id,
                'rental_date' => $start->toDateString(),
                'start_time' => $start,
                'planned_end_time' => $start->copy()->addHours($maxHours),
                'total_hours' => $maxHours,
                'total_price' => 0,
                'status' => 'ongoing',
            ]);

            $total = 0;
            foreach ($data['items'] as $item) {
                $unit = $units[$item['playstation_id']];
                $subtotal = $unit->price_per_hour * $item['duration'];
                $total += $subtotal;
                $rental->details()->create([
                    'playstation_id' => $unit->id,
                    'price_per_hour' => $unit->price_per_hour,
                    'duration' => $item['duration'],
                    'subtotal' => $subtotal,
                ]);
                $unit->update(['status' => 'rented']);
            }
            $rental->update(['total_price' => $total]);

            return $rental->id;
        });

        return response()->json($this->full($rentalId), 201);
    }

    public function update(Request $request, Rental $rental)
    {
        $data = $request->validate([
            'customer_id' => 'required|exists:customers,id',
            'items' => 'required|array|min:1',
            'items.*.playstation_id' => 'required|integer|distinct|exists:playstations,id',
            'items.*.duration' => 'required|integer|min:1|max:24',
            'start_time' => 'required|date',
        ]);

        DB::transaction(function () use ($data, $rental) {
            $r = Rental::with(['details', 'payments'])->lockForUpdate()->findOrFail($rental->id);
            if (! in_array($r->status, ['ongoing', 'late'], true)) {
                abort(422, 'Hanya transaksi aktif yang dapat diubah.');
            }

            $oldIds = $r->details->pluck('playstation_id')->all();
            $newIds = collect($data['items'])->pluck('playstation_id')->all();
            $addedIds = array_values(array_diff($newIds, $oldIds));
            $removedIds = array_values(array_diff($oldIds, $newIds));

            if (! empty($addedIds)) {
                $addedUnits = Playstation::whereIn('id', $addedIds)->lockForUpdate()->get()->keyBy('id');
                foreach ($addedUnits as $u) {
                    if ($u->status !== 'available') {
                        abort(422, "Unit {$u->ps_code} tidak tersedia (status: {$u->status}).");
                    }
                }
                $busy = RentalDetail::whereIn('playstation_id', $addedIds)
                    ->where('rental_id', '!=', $r->id)
                    ->whereHas('rental', fn ($q) => $q->whereIn('status', ['ongoing', 'late']))->exists();
                if ($busy) {
                    abort(422, 'Salah satu unit masih terikat transaksi aktif.');
                }
            }

            $existingDetails = $r->details->keyBy('playstation_id');
            $allUnits = Playstation::whereIn('id', $newIds)->lockForUpdate()->get()->keyBy('id');

            $total = 0;
            $newDetailsPayload = [];
            foreach ($data['items'] as $item) {
                $psId = (int) $item['playstation_id'];
                $duration = (int) $item['duration'];
                // Pertahankan tarif historis unit jika sudah ada pada transaksi ini.
                $pricePerHour = isset($existingDetails[$psId])
                    ? (float) $existingDetails[$psId]->price_per_hour
                    : (float) $allUnits[$psId]->price_per_hour;
                $subtotal = $pricePerHour * $duration;
                $total += $subtotal;
                $newDetailsPayload[] = [
                    'playstation_id' => $psId,
                    'price_per_hour' => $pricePerHour,
                    'duration' => $duration,
                    'subtotal' => $subtotal,
                ];
            }

            $paidTotal = (float) $r->payments->sum('amount');
            if ($total + 0.001 < $paidTotal) {
                abort(422, 'Total tagihan baru tidak boleh lebih kecil dari jumlah yang sudah dibayar.');
            }

            foreach ($removedIds as $psId) {
                $ps = Playstation::lockForUpdate()->find($psId);
                if ($ps) {
                    $hasMaint = Maintenance::where('playstation_id', $ps->id)->where('status', 'in_progress')->exists();
                    $ps->update(['status' => $hasMaint ? 'maintenance' : 'available']);
                }
            }

            $r->details()->delete();
            foreach ($newDetailsPayload as $payload) {
                $r->details()->create($payload);
                $allUnits[$payload['playstation_id']]->update(['status' => 'rented']);
            }

            $start = Carbon::parse($data['start_time']);
            $maxHours = (int) max(array_column($data['items'], 'duration'));
            $plannedEnd = $start->copy()->addHours($maxHours);

            $r->update([
                'customer_id' => $data['customer_id'],
                'rental_date' => $start->toDateString(),
                'start_time' => $start,
                'planned_end_time' => $plannedEnd,
                'total_hours' => $maxHours,
                'total_price' => $total,
                'status' => $plannedEnd->lt(now()) ? 'late' : 'ongoing',
            ]);

            Payment::resync($r->fresh());
        });

        return response()->json($this->full($rental->id));
    }

    public function returnUnit(Request $request, Rental $rental)
    {
        $data = $request->validate(['actual_end_time' => 'nullable|date']);

        DB::transaction(function () use ($rental, $data) {
            $r = Rental::with('details')->lockForUpdate()->findOrFail($rental->id);
            if (! in_array($r->status, ['ongoing', 'late'], true)) {
                abort(422, 'Transaksi ini sudah selesai atau dibatalkan.');
            }

            $end = ! empty($data['actual_end_time']) ? Carbon::parse($data['actual_end_time']) : now();
            if ($end->lt($r->start_time)) abort(422, 'Waktu pengembalian tidak boleh sebelum waktu mulai.');

            $minutes = (int) floor($r->start_time->diffInMinutes($end));
            $hours = max(1, (int) ceil(max(0, $minutes - self::GRACE_MINUTES) / 60));

            $total = 0;
            foreach ($r->details as $d) {
                $subtotal = $d->price_per_hour * $hours;
                $d->update(['duration' => $hours, 'subtotal' => $subtotal]);
                $total += $subtotal;
            }

            $r->update([
                'actual_end_time' => $end,
                'total_hours' => $hours,
                'total_price' => $total,
                'status' => 'completed',
            ]);

            // Bebaskan unit: kembali available kecuali ada maintenance aktif.
            foreach ($r->details as $d) {
                $ps = Playstation::lockForUpdate()->find($d->playstation_id);
                $hasMaint = Maintenance::where('playstation_id', $ps->id)->where('status', 'in_progress')->exists();
                $ps->update(['status' => $hasMaint ? 'maintenance' : 'available']);
            }

            Payment::resync($r->fresh());
        });

        return response()->json($this->full($rental->id));
    }

    public function cancel(Rental $rental)
    {
        DB::transaction(function () use ($rental) {
            $r = Rental::with(['details', 'payments'])->lockForUpdate()->findOrFail($rental->id);
            if (! in_array($r->status, ['ongoing', 'late'], true)) abort(422, 'Hanya transaksi aktif yang dapat dibatalkan.');
            if ($r->payments->count() > 0) abort(422, 'Hapus data pembayaran transaksi ini terlebih dahulu sebelum membatalkan.');

            $r->update(['status' => 'cancelled', 'actual_end_time' => now()]);
            foreach ($r->details as $d) {
                $ps = Playstation::lockForUpdate()->find($d->playstation_id);
                $hasMaint = Maintenance::where('playstation_id', $ps->id)->where('status', 'in_progress')->exists();
                $ps->update(['status' => $hasMaint ? 'maintenance' : 'available']);
            }
        });

        return response()->json($this->full($rental->id));
    }

    public function destroy(Rental $rental)
    {
        DB::transaction(function () use ($rental) {
            $r = Rental::with('payments')->lockForUpdate()->findOrFail($rental->id);
            if ($r->status !== 'cancelled') {
                abort(422, 'Hanya transaksi berstatus batal yang dapat dihapus.');
            }
            if ($r->payments->count() > 0) {
                abort(422, 'Hapus data pembayaran transaksi ini terlebih dahulu.');
            }
            $r->delete();
        });

        return response()->json(['message' => 'Transaksi dihapus.']);
    }
}
