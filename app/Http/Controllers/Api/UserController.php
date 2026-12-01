<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index()
    {
        return User::orderBy('name')->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:6',
            'role' => 'required|in:admin,petugas',
        ]);
        return response()->json(User::create($data), 201);
    }

    public function show(User $user)
    {
        return $user;
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => ['required', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => 'nullable|string|min:6',
            'role' => 'required|in:admin,petugas',
        ]);
        if (empty($data['password'])) unset($data['password']);

        if ($user->id === $request->user()->id && $data['role'] !== 'admin') {
            abort(422, 'Anda tidak dapat menurunkan role akun Anda sendiri.');
        }
        $user->update($data);
        return $user;
    }

    public function destroy(Request $request, User $user)
    {
        if ($user->id === $request->user()->id) abort(422, 'Anda tidak dapat menghapus akun Anda sendiri.');
        if ($user->rentals()->exists()) abort(422, 'Akun ini memiliki riwayat transaksi sehingga tidak dapat dihapus.');
        $user->tokens()->delete();
        $user->delete();
        return response()->json(['message' => 'Akun dihapus.']);
    }
}
