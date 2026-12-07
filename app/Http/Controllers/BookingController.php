<?php

namespace App\Http\Controllers;

use App\Models\Booking;
use App\Models\Vehicle;
use App\Models\Driver;
use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Services\Form3DocumentService;

class BookingController extends Controller
{
    public function index()
    {
        $allBookings = Booking::with('vehicles:id,license_plate,brand,model')
            ->latest()
            ->get();
        
        return Inertia::render('Bookings/Index', [
            'initialBookings' => $allBookings,
            'initialVehicles' => Vehicle::all(),
            'initialDrivers'  => Driver::all(),
            // &#127775; &#3651;&#3594;&#3657; optional() &#3648;&#3614;&#3639;&#3656;&#3629;&#3619;&#3629;&#3591;&#3619;&#3633;&#3610; PHP &#3607;&#3640;&#3585;&#3648;&#3623;&#3629;&#3619;&#3660;&#3594;&#3633;&#3609; (&#3649;&#3585;&#3657;&#3611;&#3633;&#3597;&#3627;&#3634; ParseError &#3610;&#3619;&#3619;&#3607;&#3633;&#3604; 25)
            'savedSignature'  => optional(auth()->user())->signature, 
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_name'     => 'required',
            'start_date'    => 'required|date',
            'end_date'      => 'required|date',
            'start_time'    => 'required',
            'end_time'      => 'required',
            'destination'   => 'required',
            'purpose'       => 'required',
            'contact_phone' => 'required|string|max:10',
            'passengers'    => 'required|integer',
        ]);

        $vehicle = Vehicle::find($request->vehicle_id);
        $pref = $vehicle ? ($vehicle->brand . ' ' . $vehicle->model) : '&#3619;&#3606;&#3618;&#3609;&#3605;&#3660;&#3626;&#3656;&#3623;&#3609;&#3585;&#3621;&#3634;&#3591;';

        // &#3648;&#3621;&#3639;&#3629;&#3585;&#3621;&#3634;&#3618;&#3648;&#3595;&#3655;&#3609;&#3592;&#3634;&#3585;&#3615;&#3629;&#3619;&#3660;&#3617; &#3606;&#3657;&#3634;&#3652;&#3617;&#3656;&#3617;&#3637;&#3651;&#3627;&#3657;&#3604;&#3638;&#3591;&#3621;&#3634;&#3618;&#3648;&#3595;&#3655;&#3609;&#3648;&#3604;&#3636;&#3617;&#3651;&#3609; Profile &#3586;&#3629;&#3591; User
        $currentSig = optional(auth()->user())->signature;
        $userSignature = $request->filled('user_signature') 
            ? $request->user_signature 
            : $currentSig;

        $request->merge([
            'user_id'                 => auth()->id(),
            'vehicle_type_preference' => $pref,
            'user_signature'          => $userSignature,
        ]);

        // &#3627;&#3634;&#3585;&#3617;&#3637;&#3585;&#3634;&#3619;&#3648;&#3611;&#3621;&#3637;&#3656;&#3618;&#3609;&#3627;&#3619;&#3639;&#3629;&#3626;&#3656;&#3591;&#3621;&#3634;&#3618;&#3648;&#3595;&#3655;&#3609;&#3651;&#3627;&#3617;&#3656;&#3617;&#3634; &#3651;&#3627;&#3657;&#3629;&#3633;&#3611;&#3648;&#3604;&#3605;&#3648;&#3585;&#3655;&#3610;&#3652;&#3623;&#3657;&#3651;&#3609;&#3605;&#3634;&#3619;&#3634;&#3591; users &#3607;&#3633;&#3609;&#3607;&#3637;
        if ($request->filled('user_signature') && auth()->check() && $request->user_signature !== $currentSig) {
            auth()->user()->update(['signature' => $request->user_signature]);
        }

        Booking::create($request->all());

        return redirect()->back()->with('success', '&#3610;&#3633;&#3609;&#3607;&#3638;&#3585;&#3586;&#3657;&#3629;&#3617;&#3641;&#3621;&#3585;&#3634;&#3619;&#3592;&#3629;&#3591;&#3648;&#3619;&#3637;&#3618;&#3610;&#3619;&#3657;&#3629;&#3618;');
    }

    public function update(Request $request, Booking $booking)
    {
        if ($request->filled('vehicle_id')) {
            $vehicle = Vehicle::find($request->vehicle_id);
            if ($vehicle) {
                $request->merge(['vehicle_type_preference' => $vehicle->brand . ' ' . $vehicle->model]);
            }
        }

        $currentSig = optional(auth()->user())->signature;
        if ($request->filled('user_signature') && auth()->check() && $request->user_signature !== $currentSig) {
            auth()->user()->update(['signature' => $request->user_signature]);
        }

        $booking->update($request->all());
        return redirect()->back()->with('success', '&#3649;&#3585;&#3657;&#3652;&#3586;&#3586;&#3657;&#3629;&#3617;&#3641;&#3621;&#3648;&#3619;&#3637;&#3618;&#3610;&#3619;&#3657;&#3629;&#3618;');
    }

    public function destroy(Booking $booking)
    {
        $booking->delete();
        return redirect()->back();
    }

    // &#3615;&#3633;&#3591;&#3585;&#3660;&#3594;&#3633;&#3609;&#3604;&#3634;&#3623;&#3609;&#3660;&#3650;&#3627;&#3621;&#3604;&#3652;&#3615;&#3621;&#3660; Word
    public function exportWord($id, Form3DocumentService $documentService)
    {
        $booking = Booking::with(['vehicles', 'drivers', 'logbooks'])->findOrFail($id);
        $savePath = $documentService->generate($booking);

        return response()->download($savePath)->deleteFileAfterSend(true);
    }

    // &#3615;&#3633;&#3591;&#3585;&#3660;&#3594;&#3633;&#3609;&#3614;&#3619;&#3637;&#3623;&#3636;&#3623; Word &#3649;&#3610;&#3610; Inline
    public function previewWord($id, Form3DocumentService $documentService)
    {
        $booking = Booking::with(['vehicles', 'drivers', 'logbooks'])->findOrFail($id);
        $savePath = $documentService->generate($booking);
        $fileName = 'Preview_Form3_' . $booking->id . '.docx';

        return response()->file($savePath, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'Content-Disposition' => 'inline; filename="' . $fileName . '"',
        ])->deleteFileAfterSend(true);
    }
}