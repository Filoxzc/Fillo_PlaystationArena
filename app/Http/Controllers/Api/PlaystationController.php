<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Playstation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PlaystationController extends Controller
{
    public function index(Request $request)
    {
        $q = Playstation::query();
        if ($s = $request->query('search')) {
            $q->where(fn ($w) => $w->where('name', 'like', "%$s%")->orWhere('ps_code', 'like', "%$s%"));
        }
        if ($t = $request->query('type')) $q->where('type', $t);
        if ($st = $request->query('status')) $q->where('status', $st);
        return $q->orderBy('ps_code')->get();
    }

    public function show(Playstation $playstation)
    {
        return $playstation;
    }

    private function rules(): array
    {
        return [
            'name' => 'required|string|max:100',
            'type' => 'required|in:PS3,PS4,PS5',
            'price_per_hour' => 'required|numeric|min:0',
            'status' => 'nullable|in:available,maintenance',
            'description' => 'nullable|string|max:1000',
            'image' => 'nullable|image|max:4096',
        ];
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $data['ps_code'] = Playstation::nextCode();
        $data['status'] = $data['status'] ?? 'available';
        if ($request->hasFile('image')) $data['image'] = $request->file('image')->store('playstations', 'public');
        return response()->json(Playstation::create($data), 201);
    }

    public function update(Request $request, Playstation $playstation)
    {
        $data = $request->validate($this->rules());
        // Status unit yang sedang disewa tidak boleh diubah manual.
        if ($playstation->status === 'rented') unset($data['status']);
        if ($request->hasFile('image')) {
            if ($playstation->image) Storage::disk('public')->delete($playstation->image);
            $data['image'] = $request->file('image')->store('playstations', 'public');
        } else {
            unset($data['image']);
        }
        $playstation->update($data);
        return $playstation->fresh();
    }

    public function destroy(Playstation $playstation)
    {
        if ($playstation->status === 'rented') abort(422, 'Unit sedang disewa dan tidak dapat dihapus.');
        if ($playstation->rentalDetails()->exists()) abort(422, 'Unit memiliki riwayat transaksi sehingga tidak dapat dihapus.');
        if ($playstation->image) Storage::disk('public')->delete($playstation->image);
        $playstation->delete();
        return response()->json(['message' => 'Unit dihapus.']);
    }
}
