<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        // 1. สร้างตัวแปรเก็บจำนวนแจ้งเตือนเริ่มต้นเป็น 0 ให้ตรงกับที่ React เรียกใช้
        $notificationCounts = [
            'reviewer' => 0,
            'approver' => 0,
            'driver' => 0,
        ];

        // 2. ถ้าผู้ใช้ล็อกอินแล้ว ให้นับจำนวนรายการจากฐานข้อมูล
        if ($user) {
            // ดึงจำนวนคำขอที่รอการ "ตรวจสอบ"
            $notificationCounts['reviewer'] = \App\Models\Booking::where('status', 'pending_review')->count();

            // ดึงจำนวนคำขอที่รอการ "อนุมัติ"
            $notificationCounts['approver'] = \App\Models\Booking::where('status', 'pending_approval')->count();

           if ($user->role === 'driver') {
            // 1. ค้นหาข้อมูล "คนขับ" ที่ถูกผูกกับ "ผู้ใช้" ปัจจุบัน
            $driverRecord = \App\Models\Driver::where('user_id', $user->id)->first();

            if ($driverRecord) {
                // 🌟 2. แก้ไขตรงนี้: เพิ่มการนับสถานะ in_progress และ started เข้าไปด้วย 🌟
                $notificationCounts['driver'] = \App\Models\Booking::where('driver_id', $driverRecord->id)
                    ->whereIn('status', ['approved', 'started', 'in_progress']) 
                    ->count();
            } else {
                $notificationCounts['driver'] = 0;
            }
        } else {
            $notificationCounts['driver'] = 0;
        }
        }

        return array_merge(parent::share($request), [
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    // 🌟 เพิ่ม 2 บรรทัดนี้ เพื่อให้ React มองเห็นข้อมูลแผนกและสถานะบัญชีครับ 🌟
                    'department' => $user->department,
                    'status' => $user->status,
                ] : null,
            ],
            // 3. ส่งตัวแปรแจ้งเตือนออกไปให้หน้าบ้าน
            'notificationCounts' => $notificationCounts,
        ]);
    }

}

