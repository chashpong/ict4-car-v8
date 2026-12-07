<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\Vehicle;
use App\Models\Logbook;
use App\Models\FuelLog;

class ReportController extends Controller
{
    public function index()
    {
        // 1. ดึงข้อมูลรถยนต์
        $vehicles = Vehicle::orderBy('license_plate', 'asc')->get();
        
        // 2. ดึงข้อมูลสมุดบันทึก พร้อมทำการ Join กับตาราง bookings เพื่อดึง vehicle_id ออกมาให้ React ใช้
        $logbooks = Logbook::leftJoin('bookings', 'logbooks.booking_id', '=', 'bookings.id')
            ->select('logbooks.*', 'bookings.vehicle_id') // ดึง vehicle_id พ่วงมาด้วย
            ->orderBy('logbooks.log_date', 'asc')
            ->get();

        // 🌟 3. ดึงรายการน้ำมันทั้งหมดจากตาราง fuel_logs (booking_id มีอยู่ในตารางนี้แล้วโดยตรง) 🌟
        $fuelLogs = FuelLog::orderBy('log_date', 'asc')->get();

        return Inertia::render('Reports/Index', [
            'initialVehicles' => $vehicles,
            'initialLogbooks' => $logbooks,
            'initialFuelLogs' => $fuelLogs,
        ]);
    }
}