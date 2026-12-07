<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use Inertia\Inertia;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;

class UserController extends Controller
{
    public function index()
    {
        $users = User::all();
        return Inertia::render('Users/Index', [
            'initialUsers' => $users
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => ['required', Rules\Password::defaults()],
            'department' => 'nullable|string|max:255',
            'role' => 'required|string',
            'status' => 'required|string',
            'phone' => 'nullable|string|max:15', // 🌟 อนุญาตให้บันทึกเบอร์โทร
        ]);

        User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password), 
            'department' => $request->department,
            'role' => $request->role,
            'status' => $request->status,
            'phone' => $request->phone, // 🌟 บันทึกเบอร์โทรลง Database
        ]);

        return redirect()->back();
    }

    public function update(Request $request, User $user)
    {
        $request->validate([
            'name' => 'required|string|max:255', // 🌟 รับค่าชื่อ
            // 🌟 รับค่าอีเมลและเช็คซ้ำ (แต่ยกเว้นอีเมลเดิมของตัวเอง)
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
            'role' => 'required|string',
            'status' => 'required|string',
            'department' => 'nullable|string',
            'phone' => 'nullable|string|max:15', // 🌟 รับค่าเบอร์โทร
            'new_password' => 'nullable|string|min:8', 
        ]);

        $dataToUpdate = [
            'name' => $request->name, // 🌟 อัปเดตชื่อ
            'email' => $request->email, // 🌟 อัปเดตอีเมล
            'role' => $request->role,
            'status' => $request->status,
            'department' => $request->department,
            'phone' => $request->phone, // 🌟 อัปเดตเบอร์โทร
        ];

        if ($request->filled('new_password')) {
            $dataToUpdate['password'] = Hash::make($request->new_password);
        }

        $user->update($dataToUpdate);

        return redirect()->back();
    }

    public function destroy(User $user)
    {
        if (auth()->id() === $user->id) {
            return back()->withErrors(['error' => 'ไม่สามารถลบบัญชีของตัวเองได้']);
        }

        $user->delete();
        return redirect()->back();
    }
}