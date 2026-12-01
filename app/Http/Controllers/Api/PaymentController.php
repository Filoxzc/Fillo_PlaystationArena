<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Rental;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class PaymentController extends Controller
{
    private function load(Payment $p): Payment
    {
        return $p->load(['rental.customer', 'receiver']);
    }

    public function index(Request $request)
    {
        $q = Payment::with(['rental.customer', 'receiver']);
        if ($m = $request->query('method')) $q->where('payment_method', $m);
        if ($r = $request->query('rental_id')) $q->where('rental_id', $r);
        if ($f = $request->query('from')) $q->whereDate('payment_date', '>=', $f);
        if ($t = $request->query('to')) $q->whereDate('payment_date', '<=', $t);
        return $q->orderByDesc('payment_date')->orderByDesc('id')->limit(500)->get();
    }

    public function show(Payment $payment)
    {
        return $this->load($payment);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'rental_id' => 'required|exists:rentals,id',
            'amount' => 'required|numeric|min:1',
            'payment_method' => 'required|in:cash,transfer,qris',
            'payment_date' => 'nullable|date',
            'proof' => 'nullable|image|max:4096',
        ]);

        $id = DB::transaction(function () use ($data, $request) {
            $rental = Rental::lockForUpdate()->findOrFail($data['rental_id']);
            if ($rental->status === 'cancelled') abort(422, 'Transaksi dibatalkan, pembayaran tidak dapat dicatat.');

            $rental->load('payments');
            if ($data['amount'] > $rental->remaining + 0.001) {
                abort(422, 'Jumlah pembayaran melebihi sisa tagihan (Rp '.number_format($rental->remaining, 0, ',', '.').').');
            }

            $payment = Payment::create([
                'rental_id' => $rental->id,
                'received_by' => $request->user()->id,
                'amount' => $data['amount'],
                'payment_method' => $data['payment_method'],
                'payment_date' => ! empty($data['payment_date']) ? Carbon::parse($data['payment_date']) : now(),
                'payment_status' => 'partial',
                'proof_image' => $request->hasFile('proof') ? $request->file('proof')->store('proofs', 'public') : null,
            ]);
            Payment::resync($rental);
            return $payment->id;
        });

        return response()->json($this->load(Payment::findOrFail($id)), 201);
    }

    public function update(Request $request, Payment $payment)
    {
        $data = $request->validate([
            'amount' => 'required|numeric|min:1',
            'payment_method' => 'required|in:cash,transfer,qris',
            'payment_date' => 'nullable|date',
            'proof' => 'nullable|image|max:4096',
        ]);

        DB::transaction(function () use ($data, $request, $payment) {
            $rental = Rental::lockForUpdate()->with('payments')->findOrFail($payment->rental_id);
            $otherPaid = (float) $rental->payments->where('id', '!=', $payment->id)->sum('amount');
            if ($otherPaid + $data['amount'] > (float) $rental->total_price + 0.001) {
                abort(422, 'Jumlah pembayaran melebihi total tagihan transaksi.');
            }

            $update = [
                'amount' => $data['amount'],
                'payment_method' => $data['payment_method'],
            ];
            if (! empty($data['payment_date'])) $update['payment_date'] = Carbon::parse($data['payment_date']);
            if ($request->hasFile('proof')) {
                if ($payment->proof_image) Storage::disk('public')->delete($payment->proof_image);
                $update['proof_image'] = $request->file('proof')->store('proofs', 'public');
            }
            $payment->update($update);
            Payment::resync($rental->fresh());
        });

        return $this->load($payment->fresh());
    }

    public function destroy(Payment $payment)
    {
        DB::transaction(function () use ($payment) {
            $rental = Rental::lockForUpdate()->findOrFail($payment->rental_id);
            if ($payment->proof_image) Storage::disk('public')->delete($payment->proof_image);
            $payment->delete();
            Payment::resync($rental->fresh());
        });
        return response()->json(['message' => 'Pembayaran dihapus.']);
    }
}
