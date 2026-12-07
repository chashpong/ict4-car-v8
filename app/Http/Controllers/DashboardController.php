<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use App\Models\Booking;
use App\Models\Vehicle;
use App\Models\User;
use App\Models\Logbook;

class DashboardController extends Controller
{
    public function index()
    {
        // ดึงข้อมูลทั้งหมดที่จำเป็นสำหรับ Dashboard
        $bookings = Booking::orderBy('created_at', 'desc')->get();
        $vehicles = Vehicle::all();
        
        // สมมติว่าตารางคนขับคุณใช้ User model ที่มี role='driver' หรือจะเปลี่ยนเป็น Driver::all() ก็ได้ตามโครงสร้างของคุณ
        $drivers = User::where('role', 'driver')->get(); 
        
        $logbooks = Logbook::all();

        return Inertia::render('Dashboard/Index', [
            'initialBookings' => $bookings,
            'initialVehicles' => $vehicles,
            'initialDrivers'  => $drivers,
            'initialLogbooks' => $logbooks,
        ]);
    }
}