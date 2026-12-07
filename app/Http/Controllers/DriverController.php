<?php

namespace App\Http\Controllers;

use App\Models\Driver;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DriverController extends Controller
{
    public function index()
    {
        // ดึงข้อมูลคนขับรถทั้งหมด
        $drivers = Driver::orderBy('created_at', 'desc')->get();
        
        // 🌟 แก้ไข: เพิ่ม 'department' เข้าไปใน select เพื่อส่งข้อมูลแผนก/ฝ่าย ให้ฝั่ง React
        $users = User::select('id', 'name', 'email', 'department')->get(); 

        return Inertia::render('Drivers/Index', [
            'initialDrivers' => $drivers,
            'users' => $users
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'phone' => 'nullable|string|max:20',
            'license_number' => 'nullable|string|max:50',
            'license_type' => 'nullable|string|max:100',
            'license_expiry' => 'nullable|date',
            'status' => 'required|string|in:available,busy,inactive',
            'user_id' => 'nullable|exists:users,id',
        ]);

        Driver::create($data);

        return redirect()->back();
    }

    public function update(Request $request, Driver $driver)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'phone' => 'nullable|string|max:20',
            'license_number' => 'nullable|string|max:50',
            'license_type' => 'nullable|string|max:100',
            'license_expiry' => 'nullable|date',
            'status' => 'required|string|in:available,busy,inactive',
            'user_id' => 'nullable|exists:users,id',
        ]);

        $driver->update($data);

        return redirect()->back();
    }

    public function destroy(Driver $driver)
    {
        $driver->delete();
        return redirect()->back();
    }
}