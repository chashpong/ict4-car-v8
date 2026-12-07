<?php

namespace App\Http\Controllers;

use App\Models\Vehicle;
use Inertia\Inertia;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class VehicleController extends Controller
{
    // แสดงหน้าจอและดึงข้อมูลรถทั้งหมดรวมถึงคิวการจอง
    public function index()
    {
        $vehicles = Vehicle::orderBy('created_at', 'desc')->get();
        
        // ดึงข้อมูลการจองเฉพาะที่ยังถือว่า "ไม่ว่าง" จริงๆ (อนุมัติแล้วรอไป / กำลังเดินทางอยู่)
        // หมายเหตุ: ไม่ดึงสถานะ 'interrupted' มาด้วย เพราะเมื่อคนขับคืนรถ/ส่งรายงาน (แม้จะจบด้วยการแจ้งรถเสีย)
        // ถือว่าทริปนั้นจบแล้ว รถต้องกลับมาว่างทันทีโดยไม่ต้องให้แอดมินกดปิดเคสเพิ่ม
        $bookings = \App\Models\Booking::whereIn('status', ['approved', 'in_progress'])->get();

        return Inertia::render('Vehicles/Index', [
            'initialVehicles' => $vehicles,
            'bookings' => $bookings // ✅ ส่งตัวแปร bookings ไปให้หน้า React
        ]);
    }

    // รับข้อมูลจากหน้าเว็บเพื่อ "เพิ่มรถใหม่"
    public function store(Request $request)
    {
        $data = $request->except(['image', '_method']);

        // จัดการอัปโหลดไฟล์รูปภาพ (ถ้ามี)
        if ($request->hasFile('image')) {
            // เก็บรูปลงในโฟลเดอร์ storage/app/public/vehicle-images
            $path = $request->file('image')->store('vehicle-images', 'public');
            $data['image_url'] = '/storage/' . $path;
        }

        Vehicle::create($data);

        return redirect()->back(); // Inertia จะทำการรีเฟรชข้อมูลในหน้าเว็บให้อัตโนมัติ
    }

    // รับข้อมูลจากหน้าเว็บเพื่อ "แก้ไขข้อมูลรถ"
    public function update(Request $request, Vehicle $vehicle)
    {
        $data = $request->except(['image', '_method']);

        // ถ้ามีการอัปโหลดรูปใหม่ ให้ลบรูปเก่าทิ้งแล้วเซฟรูปใหม่
        if ($request->hasFile('image')) {
            if ($vehicle->image_url) {
                $oldPath = str_replace('/storage/', '', $vehicle->image_url);
                Storage::disk('public')->delete($oldPath);
            }
            $path = $request->file('image')->store('vehicle-images', 'public');
            $data['image_url'] = '/storage/' . $path;
        }

        $vehicle->update($data);

        return redirect()->back();
    }

    // ลบข้อมูลรถและลบรูปภาพออกจากเซิร์ฟเวอร์
    public function destroy(Vehicle $vehicle)
    {
        if ($vehicle->image_url) {
            $oldPath = str_replace('/storage/', '', $vehicle->image_url);
            Storage::disk('public')->delete($oldPath);
        }
        
        $vehicle->delete();

        return redirect()->back();
    }
}