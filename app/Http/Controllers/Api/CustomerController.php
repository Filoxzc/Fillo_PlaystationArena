<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $q = Customer::query()->withCount('rentals');
        if ($s = $request->query('search')) {
            $q->where(fn ($w) => $w->where('name', 'like', "%$s%")->orWhere('phone', 'like', "%$s%")->orWhere('customer_code', 'like', "%$s%"));
        }
        return $q->orderByDesc('id')->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'phone' => 'required|string|max:30',
            'address' => 'nullable|string|max:500',
        ]);
        $data['customer_code'] = Customer::nextCode();
        return response()->json(Customer::create($data), 201);
    }

    public function show(Customer $customer)
    {
        $customer->load(['rentals' => fn ($q) => $q->with(['details.playstation', 'payments'])->orderByDesc('start_time')]);
        return $customer;
    }

    public function update(Request $request, Customer $customer)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'phone' => 'required|string|max:30',
            'address' => 'nullable|string|max:500',
        ]);
        $customer->update($data);
        return $customer;
    }

    public function destroy(Customer $customer)
    {
        if ($customer->rentals()->exists()) {
            abort(422, 'Pelanggan memiliki riwayat rental sehingga tidak dapat dihapus.');
        }
        $customer->delete();
        return response()->json(['message' => 'Pelanggan dihapus.']);
    }
}
