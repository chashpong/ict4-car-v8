<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Driver;
use App\Models\Vehicle;
use App\Models\Logbook;
use App\Models\Maintenance;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Storage;

class LogbookController extends Controller
{
    public function index()
    {
        $user = auth()->user();
        $driver = Driver::where('user_id', $user->id)->first();

        if (!$driver) {
            return Inertia::render('Logbook/Index', [
                'bookings' => [],
                'error' => 'บัญชีของคุณยังไม่ได้ผูกกับประวัติพนักงานขับรถ'
            ]);
        }

        // ดึง 'drivers' (หรือตารางอื่นๆ ถ้าต้องใช้ข้อมูลของเขา เช่น ผู้มีอำนาจ/แอดมิน)
        $bookings = Booking::with(['vehicles', 'drivers', 'logbooks' => function($query) {
                $query->orderBy('log_date', 'asc');
            }])
            ->where('driver_id', $driver->id)
            ->whereIn('status', ['approved', 'started', 'in_progress']) // 🌟 เพิ่ม 'in_progress' เพื่อให้งานยังแสดงอยู่ตอนกำลังเดินทาง
            ->orderBy('start_date', 'asc')
            ->get();

        return Inertia::render('Logbook/Index', [
            'bookings' => $bookings
        ]);
    }

    private function saveBase64Image($base64String, $folder)
    {
        if (!$base64String || !preg_match('/^data:image\/(\w+);base64,/', $base64String, $type)) {
            return $base64String;
        }

        $base64String = substr($base64String, strpos($base64String, ',') + 1);
        $type = strtolower($type[1]);

        if (!in_array($type, ['jpg', 'jpeg', 'gif', 'png', 'webp'])) return null;

        $image = base64_decode($base64String);
        $fileName = uniqid() . '.' . $type;
        $path = 'public/' . $folder . '/' . $fileName;

        Storage::put($path, $image);

        return '/storage/' . $folder . '/' . $fileName;
    }

    public function update(Request $request, Booking $booking)
    {
        // 🌟 1. เพิ่ม interrupted ลงใน validation rules เพื่อให้หน้าบ้านแจ้งรถเสียได้ 🌟
        $request->validate([
            'status' => 'required|in:approved,started,completed,in_progress,interrupted',
        ]);

        // 🌟 2. ดักจับการกดปุ่ม "เริ่มเดินทาง" จากหน้า Logbook 🌟
        if ($request->action === 'start_trip') {
            $booking->status = 'in_progress';
            $booking->save();

            // อัปเดตสถานะของคนขับรถให้เป็น 'in_progress' 
            if ($booking->driver_id) {
                Driver::where('id', $booking->driver_id)->update(['status' => 'in_progress']);
            }

            return redirect()->back();
        }

        // ✅ แปลง JSON String ให้กลับเป็น Array (เนื่องจากส่งผ่าน FormData จาก React)
        $days = is_string($request->days) ? json_decode($request->days, true) : $request->days;

        $finalEndMileage = 0;
        
        $hasBreakdown = false;
        $breakdownDate = null;
        $breakdownNote = null;
        $breakdownImgPath = null;

        if ($days) {
            foreach ($days as $dayData) {
                $status = $dayData['status'] ?? 'normal';
                
                if ($status === 'breakdown') {
                    $hasBreakdown = true;
                    $breakdownDate = $dayData['date'];
                    $breakdownNote = $dayData['note'] ?? 'แจ้งรถเสียจากสมุดบันทึกการใช้รถ';
                    
                    $img = $this->saveBase64Image($dayData['breakdown_image'] ?? null, 'maintenances');
                    if ($img) {
                        $breakdownImgPath = $img;
                    }
                }

                $startMileage = intval($dayData['start_mileage'] ?? 0);
                $endMileage = intval($dayData['end_mileage'] ?? 0);

                $startImgPath = $this->saveBase64Image($dayData['mileage_start_image'] ?? null, 'logbooks');
                $endImgPath = $this->saveBase64Image($dayData['mileage_end_image'] ?? null, 'logbooks');
                $receiptImgPath = $this->saveBase64Image($dayData['receipt_image'] ?? null, 'receipts');

                Logbook::updateOrCreate(
                    ['booking_id' => $booking->id, 'log_date' => $dayData['date']],
                    [
                        'start_mileage' => $startMileage,
                        'end_mileage' => $status === 'breakdown' ? null : $endMileage,
                        'distance' => ($endMileage > 0 && $startMileage > 0) ? ($endMileage - $startMileage) : null,
                        'status' => $status,
                        'note' => $dayData['note'] ?? null,
                        'fuel_liter' => $dayData['fuel_liter'] ?? null,
                        'fuel_cost' => $dayData['fuel_cost'] ?? null,
                        'mileage_start_image' => $startImgPath,
                        'mileage_end_image' => $endImgPath,
                        'receipt_image' => $receiptImgPath,
                    ]
                );

                if ($endMileage > $finalEndMileage) {
                    $finalEndMileage = $endMileage;
                }
            }
        }

        if ($hasBreakdown) {
            $vehicle = Vehicle::find($booking->vehicle_id);
            
            if ($vehicle) {
                $wasInMaintenance = ($vehicle->status === 'maintenance');
                
                if (!$wasInMaintenance) {
                    $vehicle->update(['status' => 'maintenance']);
                }

                if ($wasInMaintenance) {
                    $existingMaintenance = Maintenance::where('vehicle_id', $booking->vehicle_id)
                        ->where('type', 'แจ้งรถเสีย')
                        ->latest('id')
                        ->first();

                    if ($existingMaintenance) {
                        $existingMaintenance->update([
                            'description' => $breakdownNote,
                            'date' => $breakdownDate,
                            'image' => $breakdownImgPath ? $breakdownImgPath : $existingMaintenance->image
                        ]);
                    }
                } else {
                    Maintenance::create([
                        'vehicle_id' => $booking->vehicle_id,
                        'vehicle_plate' => $vehicle->license_plate ?? '-',
                        'type' => 'แจ้งรถเสีย',
                        'date' => $breakdownDate,
                        'cost' => 0,
                        'description' => $breakdownNote,
                        'image' => $breakdownImgPath
                    ]);
                }
            }
        }

        // จัดการสถานะคำขอ
        $newBookingStatus = ($hasBreakdown && $request->status !== 'completed') ? 'interrupted' : $request->status;
        $booking->status = $newBookingStatus;

        // การจัดการไฟล์ PDF ที่สร้างจาก React
        if ($request->status === 'completed' && $request->hasFile('document_file')) {
            $file = $request->file('document_file');
            
            // 1. สร้างโฟลเดอร์แบ่งตามเดือน เช่น documents/2026-08
            $folderMonth = date('Y-m'); 
            
            // 2. ตั้งชื่อไฟล์โดยใช้ วันเดือนปี และเวลา เพื่อไม่ให้ซ้ำ เช่น REQ-0012_13082026_163000.pdf
            $dateString = date('dmY_His');
            $fileName = 'REQ-' . str_pad($booking->id, 4, '0', STR_PAD_LEFT) . '_' . $dateString . '.pdf';
            
            // 3. เซฟไฟล์ลงใน storage/app/public/documents/2026-08/
            $path = $file->storeAs('public/documents/' . $folderMonth, $fileName);
            
            // 4. แปลงคำว่า public/ ออก เพื่อเก็บบันทึกลงตาราง ให้ใช้ /storage/ แทนได้ง่ายๆ
            $booking->document_file = str_replace('public/', '/storage/', $path);
        }

        $booking->save(); // บันทึกข้อมูลและพาร์ท PDF ลงตาราง bookings

        // 🌟 เพิ่มเงื่อนไข: หากงานเสร็จสิ้น (completed) หรือ "เกิดเหตุขัดข้อง (interrupted)" ให้คืนสถานะคนขับ 🌟
        if (in_array($request->status, ['completed', 'interrupted']) && $booking->vehicle_id) {
            $vehicle = Vehicle::find($booking->vehicle_id);
            if ($vehicle) {
                $vehicle->update([
                    'last_mileage' => $finalEndMileage > $vehicle->last_mileage ? $finalEndMileage : $vehicle->last_mileage,
                    'status' => $hasBreakdown ? 'maintenance' : 'available'
                ]);
            }
            
            // คืนสถานะคนขับกลับเป็น available 
            Driver::where('id', $booking->driver_id)->update(['status' => 'available']);
        }

        return redirect()->back();
    }
}