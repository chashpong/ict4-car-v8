<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use Illuminate\Http\Request;
use Inertia\Inertia;

class HistoryController extends Controller
{
    public function index()
    {
        // ดึงรายการที่ "เสร็จสิ้นแล้ว" (completed) หรือ "ถูกปฏิเสธ" (rejected) มาแสดง
        $histories = Booking::with(['vehicles', 'drivers', 'fuelLogs', 'logbooks'])
            ->whereIn('status', ['completed', 'rejected'])
            ->orderBy('updated_at', 'desc')
            ->get();

        return Inertia::render('History/Index', [
            'histories' => $histories
        ]);
    }
}