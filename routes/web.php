<?php

use App\Http\Controllers\ProfileController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\VehicleController;
use App\Http\Controllers\BookingController; 
use App\Http\Controllers\ReviewerController;
use App\Http\Controllers\ApproverController;
use App\Http\Controllers\DriverController;
use App\Http\Controllers\LogbookController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\MaintenanceController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\OtpResetController; // ✅ 1. นำเข้า OtpResetController สำหรับจัดการลืมรหัสผ่าน

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
*/

// สั่งให้เข้าเว็บปุ๊บ เด้งไปหน้าเข้าสู่ระบบ (Login) ทันที
Route::get('/', function () {
    return redirect()->route('login');
});

// แยกทางตาม Role ของ User
Route::get('/dashboard', function () {
    $user = auth()->user();
    
    // ถ้าเป็นแอดมิน ให้ส่งไปหน้า Dashboard แทนหน้าจัดการรถ
    if ($user->role === 'admin') {
        return redirect()->route('admin.dashboard');
    }
    // ถ้าเป็นพนักงานขับรถ ให้ไปหน้าสมุดบันทึก
    elseif ($user->role === 'driver') {
        return redirect('/logbook');
    }
    // ถ้าเป็นผู้ตรวจสอบ ให้ไปหน้าตรวจสอบคำขอ
    elseif ($user->role === 'reviewer') {
        return redirect()->route('reviewer.index');
    }
    // ถ้าเป็นผู้อนุมัติ ให้ไปหน้าอนุมัติคำขอ
    elseif ($user->role === 'approver') {
        return redirect()->route('approvals.index');
    }
    
    // ถ้าเป็น user ทั่วไป ให้ไปหน้าจองรถ
    return redirect()->route('bookings.index');

})->middleware(['auth', 'verified'])->name('dashboard');


Route::middleware('auth')->group(function () {
    
    // เส้นทาง Route สำหรับหน้า Dashboard (ดึงข้อมูลผ่าน DashboardController)
    Route::get('/admin-dashboard', [DashboardController::class, 'index'])->name('admin.dashboard');

    // Profile Routes
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
    
    // Booking Routes (ผู้ใช้ทั่วไปจองรถ)
    Route::get('/bookings', [BookingController::class, 'index'])->name('bookings.index');
    Route::post('/bookings', [BookingController::class, 'store'])->name('bookings.store');
    Route::put('/bookings/{booking}', [BookingController::class, 'update'])->name('bookings.update');
    Route::delete('/bookings/{booking}', [BookingController::class, 'destroy'])->name('bookings.destroy');
    // วางต่อท้าย route ของการจองรถ
Route::get('/bookings/{id}/export-word', [BookingController::class, 'exportWord'])->name('bookings.exportWord');
Route::get('/bookings/{id}/preview-word', [BookingController::class, 'previewWord'])->name('bookings.previewWord');
    

    // Vehicle Routes (หน้าแอดมินจัดการรถ)
    Route::get('/vehicles', [VehicleController::class, 'index'])->name('vehicles.index');
    Route::post('/vehicles', [VehicleController::class, 'store'])->name('vehicles.store');
    Route::put('/vehicles/{vehicle}', [VehicleController::class, 'update'])->name('vehicles.update');
    Route::delete('/vehicles/{vehicle}', [VehicleController::class, 'destroy'])->name('vehicles.destroy');
    Route::put('/vehicles/{vehicle}/resolve-breakdown', [VehicleController::class, 'resolveBreakdown'])->name('vehicles.resolveBreakdown');

    Route::get('/drivers', [DriverController::class, 'index'])->name('drivers.index');
    Route::post('/drivers', [DriverController::class, 'store'])->name('drivers.store');
    Route::put('/drivers/{driver}', [DriverController::class, 'update'])->name('drivers.update');
    Route::delete('/drivers/{driver}', [DriverController::class, 'destroy'])->name('drivers.destroy');

    // History Routes (หน้าประวัติสำหรับ Admin / ผู้ที่เกี่ยวข้อง)
    Route::get('/history', [\App\Http\Controllers\HistoryController::class, 'index'])->name('history.index');

    // Reviewer Routes (ผู้ตรวจสอบ)
    Route::get('/reviewer', [ReviewerController::class, 'index'])->name('reviewer.index');
    Route::put('/reviewer/{booking}/process', [ReviewerController::class, 'process'])->name('reviewer.process');

    // Approver Routes (ผู้อนุมัติ)
    Route::get('/approvals', [ApproverController::class, 'index'])->name('approvals.index');
    Route::put('/approvals/{booking}/process', [ApproverController::class, 'process'])->name('approvals.process');

    // Logbook Routes (พนักงานขับรถ)
    Route::get('/logbook', [LogbookController::class, 'index'])->name('logbook.index');
    Route::put('/logbook/{booking}', [LogbookController::class, 'update'])->name('logbook.update');

    // ปฏิทินแสดงข้อมูล
    Route::get('/calendar', function () {
        return Inertia::render('calendar/Index', [
            'initialBookings' => \App\Models\Booking::with('vehicles')->where('status', '!=', 'rejected')->get(),
            'initialVehicles' => \App\Models\Vehicle::all(),
        ]);
    })->name('calendar');

   // User Routes (หน้าจัดการสมาชิกของแอดมิน)
    Route::get('/users', [\App\Http\Controllers\UserController::class, 'index'])->name('users.index');
    Route::post('/users', [\App\Http\Controllers\UserController::class, 'store'])->name('users.store'); 
    Route::put('/users/{user}', [\App\Http\Controllers\UserController::class, 'update'])->name('users.update');
    Route::delete('/users/{user}', [\App\Http\Controllers\UserController::class, 'destroy'])->name('users.destroy');

    // Maintenance Routes (หน้าซ่อมบำรุง)
    Route::get('/maintenance', [\App\Http\Controllers\MaintenanceController::class, 'index'])->name('maintenance.index');
    Route::post('/maintenance', [\App\Http\Controllers\MaintenanceController::class, 'store'])->name('maintenance.store');
    Route::put('/maintenance/{maintenance}', [\App\Http\Controllers\MaintenanceController::class, 'update'])->name('maintenance.update');

    // Report Routes (หน้ารายงาน)
    Route::get('/reports', [ReportController::class, 'index'])->name('reports.index');

});

// ✅ 2. เพิ่มกลุ่ม Route สำหรับลืมรหัสผ่านแบบ OTP (ต้องอยู่นอก middleware 'auth' และใช้ 'guest')
Route::middleware('guest')->group(function () {
    Route::get('/forgot-password-otp', [OtpResetController::class, 'index'])->name('password.otp.request');
    Route::post('/forgot-password-otp/send', [OtpResetController::class, 'sendOtp'])->name('password.otp.send');
    Route::post('/forgot-password-otp/reset', [OtpResetController::class, 'resetPassword'])->name('password.otp.reset');
});
    
require __DIR__.'/auth.php';