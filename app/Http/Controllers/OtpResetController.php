<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;

class OtpResetController extends Controller
{
    // 1. แสดงหน้ากรอกอีเมลขอรีเซ็ต
    public function index()
    {
        return Inertia::render('Auth/ForgotPasswordOtp'); // ใช้ชื่อไฟล์เดิมได้เลย
    }

    // 2. ส่งอีเมลแจ้งเตือนหา Admin
    public function sendOtp(Request $request)
    {
        $request->validate([
            'email' => 'required|email|exists:users,email'
        ], [
            'email.exists' => 'ไม่พบอีเมลนี้ในระบบ'
        ]);

        $user = User::where('email', $request->email)->first();

        // ดึงอีเมลของ Admin ทั้งหมดในระบบมารับการแจ้งเตือน (หรือจะใส่อีเมลแอดมินตรงๆ ก็ได้ เช่น 'admin@admin.com')
        $admins = User::where('role', 'admin')->pluck('email')->toArray();

        if (count($admins) > 0) {
            // ส่งอีเมลหาแอดมิน
            Mail::raw("แจ้งเตือนจากระบบยานพาหนะ (ICT Car Booking):\n\nผู้ใช้งานชื่อ: {$user->name}\nอีเมล: {$user->email}\n\nได้ส่งคำขอ 'ลืมรหัสผ่าน' เข้ามาในระบบ\n\nกรุณาเข้าสู่ระบบจัดการผู้ใช้งาน (Users) เพื่อทำการรีเซ็ตรหัสผ่านเริ่มต้นให้ผู้ใช้งานท่านนี้", function ($message) use ($admins) {
                $message->to($admins)->subject('แจ้งเตือนด่วน: มีผู้ใช้ขอรีเซ็ตรหัสผ่าน');
            });
        }

        // ส่งข้อความกลับไปบอกผู้ใช้ว่าแจ้งแอดมินแล้ว
        return back()->with('success', 'ส่งคำขอไปยังผู้ดูแลระบบเรียบร้อยแล้ว! กรุณารอแอดมินดำเนินการและแจ้งรหัสผ่านใหม่ให้ท่านทราบ');
    }
}