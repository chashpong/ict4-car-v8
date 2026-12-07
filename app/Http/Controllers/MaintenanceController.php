<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\Vehicle;
use App\Models\Maintenance;
use App\Models\Logbook; // ✅ เพิ่มบรรทัดนี้
use App\Models\Booking; // ✅ เพิ่มบรรทัดนี้

class MaintenanceController extends Controller
{
    /**
     * ดึงข้อมูลและแสดงหน้าจอซ่อมบำรุง
     */
    public function index()
    {
        // ดึงข้อมูลประวัติซ่อมบำรุง และดึงรูปจาก Logbook มาชดเชยถ้าไม่มีรูป
        $records = Maintenance::orderBy('date', 'desc')->get()->map(function ($record) {
            
            // ✅ ทริคดึงรูปข้ามหน้า: ถ้ารายการนี้เป็นแจ้งรถเสีย แต่ไม่มีรูปในตาราง Maintenance
            if ($record->type === 'แจ้งรถเสีย' && empty($record->image)) {
                
                // หา Booking ของรถคันนี้
                $bookingIds = Booking::where('vehicle_id', $record->vehicle_id)->pluck('id');
                
                // ไปดึงรูปจาก Logbook ในวันเดียวกันมาใช้แทน
                $logbook = Logbook::whereIn('booking_id', $bookingIds)
                                  ->where('log_date', $record->date)
                                  ->first();

                if ($logbook) {
                    // รองรับทั้งชื่อตัวแปรใหม่และเก่า
                    $record->image = $logbook->breakdown_image ?? $logbook->mileage_start_image;
                }
            }
            return $record;
        });
        
        // ดึงข้อมูลรถทั้งหมด เพื่อนำไปแสดงใน Dropdown
        $vehicles = Vehicle::orderBy('license_plate', 'asc')->get();

        return Inertia::render('Maintenance/Index', [
            'initialRecords' => $records,
            'initialVehicles' => $vehicles,
        ]);
    }

    /**
     * บันทึกรายการซ่อมบำรุงใหม่ และเปลี่ยนสถานะรถเป็น "ซ่อมบำรุง"
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'vehicle_id' => 'required|exists:vehicles,id',
            'vehicle_plate' => 'required|string',
            'type' => 'required|string',
            'date' => 'required|date',
            'cost' => 'nullable|numeric',
            'next_due' => 'nullable|date',
            'description' => 'nullable|string',
        ]);

        // บันทึกประวัติการซ่อมบำรุง
        Maintenance::create($validated);

        // เปลี่ยนสถานะรถคันนั้นให้เป็น maintenance (ซ่อมบำรุง)
        Vehicle::where('id', $validated['vehicle_id'])->update(['status' => 'maintenance']);

        return redirect()->back();
    }

    /**
     * อัปเดตข้อมูลรายการซ่อมบำรุงเดิม (เช่น มาใส่ค่าใช้จ่ายทีหลัง)
     */
    public function update(Request $request, Maintenance $maintenance)
    {
        $validated = $request->validate([
            'type' => 'required|string',
            'date' => 'required|date',
            'cost' => 'nullable|numeric',
            'next_due' => 'nullable|date',
            'description' => 'nullable|string',
        ]);

        $maintenance->update($validated);

        return redirect()->back();
    }
}