<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Vehicle;
use App\Models\Driver;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ApproverController extends Controller
{
    public function index()
    {
        // ดึงข้อมูลคำขอจองรถ รถยนต์ และคนขับ
        $bookings = Booking::with('vehicles')->orderBy('created_at', 'desc')->get();
        $vehicles = Vehicle::all();
        $drivers = Driver::all();

        return Inertia::render('Approvals/Index', [
            'initialBookings' => $bookings ?? [],
            'initialVehicles' => $vehicles ?? [],
            'initialDrivers' => $drivers ?? [],
        ]);
    }

    public function process(Request $request, Booking $booking)
    {
        // 🌟 เพิ่ม Validation ให้รับค่าชื่อและตำแหน่งด้วย
        $request->validate([
            'action' => 'required|in:approve,reject',
            'reject_reason' => 'required_if:action,reject|nullable|string',
            'approver_signature' => 'nullable|string', 
            'approver_name' => 'nullable|string',
            'approver_position' => 'nullable|string',
        ]);

        if ($request->action === 'approve') {
            $booking->update([
                'status' => 'approved',
                'approved_at' => now(),
                'approver_signature' => $request->approver_signature, 
                
                // 🌟 สิ่งที่เพิ่มเข้ามา: บันทึกชื่อและตำแหน่งลงฐานข้อมูล 🌟
                'approver_name' => $request->approver_name,
                'approver_position' => $request->approver_position,
            ]);

            // ✅ เพิ่มโค้ดส่วนนี้ เพื่อเปลี่ยนสถานะรถยนต์และคนขับเป็น "ไม่ว่าง" (busy) ทันทีที่อนุมัติ
            if ($booking->vehicle_id) {
                Vehicle::where('id', $booking->vehicle_id)->update(['status' => 'busy']);
            }
            
            if ($booking->driver_id) {
                Driver::where('id', $booking->driver_id)->update(['status' => 'busy']);
            }

        } else {
            $booking->update([
                'status' => 'rejected',
                'reject_reason' => $request->reject_reason,
                'approver_signature' => $request->approver_signature, 
                
                // 🌟 บันทึกชื่อคนตีกลับไว้ด้วย 🌟
                'approver_name' => $request->approver_name,
                'approver_position' => $request->approver_position,
            ]);
        }

        return redirect()->back();
    }
}