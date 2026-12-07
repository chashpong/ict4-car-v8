<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Vehicle;
use App\Models\Driver;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ReviewerController extends Controller
{
    public function index()
    {
        $bookings = Booking::with('vehicles')->orderBy('created_at', 'desc')->get();
        $vehicles = Vehicle::all();
        $drivers = Driver::all();

        return Inertia::render('Reviewer/Index', [
            'initialBookings' => $bookings ?? [],
            'initialVehicles' => $vehicles ?? [],
            'initialDrivers' => $drivers ?? [],
        ]);
    }

    public function process(Request $request, Booking $booking)
    {
        $request->validate([
            'action' => 'required|in:forward,reject',
            'reject_reason' => 'required_if:action,reject|nullable|string',
            'admin_signature' => 'nullable|string',
            'admin_name' => 'nullable|string',
            'admin_position' => 'nullable|string',
        ]);

        if ($request->action === 'forward') {
            $booking->update([
                'status' => 'pending_approval',
                // &#3588;&#3591;&#3588;&#3656;&#3634; vehicle_id &#3649;&#3621;&#3632; driver_id &#3648;&#3604;&#3636;&#3617;&#3607;&#3637;&#3656;&#3612;&#3641;&#3657;&#3586;&#3629;&#3648;&#3621;&#3639;&#3629;&#3585;&#3617;&#3634;&#3652;&#3623;&#3657; &#3652;&#3617;&#3656;&#3648;&#3586;&#3637;&#3618;&#3609;&#3607;&#3633;&#3610;&#3648;&#3611;&#3655;&#3609;&#3588;&#3656;&#3634;&#3623;&#3656;&#3634;&#3591;
                'admin_signature' => $request->admin_signature,
                'admin_name' => $request->admin_name,
                'admin_position' => $request->admin_position,
            ]);
        } else {
            $booking->update([
                'status' => 'rejected',
                'reject_reason' => $request->reject_reason,
                'rejected_stage' => 'reviewer',
                'admin_signature' => $request->admin_signature,
                'admin_name' => $request->admin_name,
                'admin_position' => $request->admin_position,
            ]);
        }

        return redirect()->back();
    }
}