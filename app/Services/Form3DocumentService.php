<?php

namespace App\Services;

use App\Models\Booking;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpWord\TemplateProcessor;

class Form3DocumentService
{
    public function generate(Booking $booking)
    {
        $template = storage_path('app/templates/form3_template.docx');

        if (!file_exists($template)) {
            $template = storage_path('app/templates/form3.docx');
        }

        if (!file_exists($template)) {
            throw new \Exception('ไม่พบไฟล์ Template: form3_template.docx หรือ form3.docx');
        }

        $processor = new TemplateProcessor($template);

        /*
        |--------------------------------------------------------------------------
        | วันที่ออกเอกสาร
        |--------------------------------------------------------------------------
        */
        $documentDate = Carbon::parse($booking->created_at ?? now());

        $processor->setValue('day', $this->arabicToThai($documentDate->format('d')));
        $processor->setValue('month', $this->thaiMonth($documentDate->month));
        $processor->setValue('year', $this->arabicToThai($documentDate->year + 543));

        /*
        |--------------------------------------------------------------------------
        | ข้อมูลผู้ขอ
        |--------------------------------------------------------------------------
        */
        $processor->setValue('user_name', $booking->user_name ?? '-');
        $processor->setValue('position', $booking->position ?? '-');
        $processor->setValue('department', $booking->department ?? '-');

        /*
        |--------------------------------------------------------------------------
        | รายละเอียดการเดินทาง
        |--------------------------------------------------------------------------
        */
        $processor->setValue('destination', $booking->destination ?? '-');
        $processor->setValue('purpose', $booking->purpose ?? '-');
        $processor->setValue('passengers', $this->arabicToThai($booking->passengers ?? '1'));

        /*
        |--------------------------------------------------------------------------
        | วันที่และเวลาเดินทาง
        |--------------------------------------------------------------------------
        */
        $startDate = $booking->start_date ? Carbon::parse($booking->start_date) : null;
        $endDate = $booking->end_date ? Carbon::parse($booking->end_date) : null;

        $processor->setValue('start_day', $startDate ? $this->arabicToThai($startDate->format('d')) : '-');
        $processor->setValue('start_month', $startDate ? $this->thaiMonth($startDate->month) : '-');
        $processor->setValue('start_year', $startDate ? $this->arabicToThai($startDate->year + 543) : '-');
        $processor->setValue('start_time', $booking->start_time ? $this->arabicToThai(Carbon::parse($booking->start_time)->format('H:i')) : '-');

        $processor->setValue('end_day', $endDate ? $this->arabicToThai($endDate->format('d')) : '-');
        $processor->setValue('end_month', $endDate ? $this->thaiMonth($endDate->month) : '-');
        $processor->setValue('end_year', $endDate ? $this->arabicToThai($endDate->year + 543) : '-');
        $processor->setValue('end_time', $booking->end_time ? $this->arabicToThai(Carbon::parse($booking->end_time)->format('H:i')) : '-');

        /*
        |--------------------------------------------------------------------------
        | รถ และ พนักงานขับรถ
        |--------------------------------------------------------------------------
        */
        $vehicle = $booking->vehicles;
        $driver = $booking->drivers;

        $processor->setValue('vehicle_plate', $vehicle ? $this->arabicToThai($vehicle->license_plate) : '-');
        $processor->setValue('driver_name', $driver ? $driver->name : '-');

        /*
        |--------------------------------------------------------------------------
        | เลขไมล์
        |--------------------------------------------------------------------------
        */
        $startMileage = '-';
        $endMileage = '-';
        if ($booking->logbooks && $booking->logbooks->count() > 0) {
            $startMileage = $booking->logbooks->first()->start_mileage ?? '-';
            $endMileage = $booking->logbooks->last()->end_mileage ?? '-';
        } elseif ($vehicle) {
            $startMileage = $vehicle->last_mileage ?? '-';
        }

        $processor->setValue('start_mileage', $this->arabicToThai($startMileage));
        $processor->setValue('end_mileage', $this->arabicToThai($endMileage));

        /*
        |--------------------------------------------------------------------------
        | ผู้ตรวจสอบ / ผู้อนุมัติ (ข้อความ)
        |--------------------------------------------------------------------------
        */
        $adminName = !empty($booking->admin_name) ? $booking->admin_name : '.........................................';
        $adminPosition = !empty($booking->admin_position) ? $booking->admin_position : '.........................................';
        $approverName = !empty($booking->approver_name) ? $booking->approver_name : '.........................................';
        $approverPosition = !empty($booking->approver_position) ? $booking->approver_position : '.........................................';

        $processor->setValue('admin_name', $adminName);
        $processor->setValue('admin_position', $adminPosition);
        $processor->setValue('approver_name', $approverName);
        $processor->setValue('approver_position', $approverPosition);

        /*
        |--------------------------------------------------------------------------
        | สถานะอนุมัติ (Checkboxes)
        |--------------------------------------------------------------------------
        */
        $this->setApprovalStatus($processor, $booking->status);

        /*
        |--------------------------------------------------------------------------
        | ลายเซ็นทั้งหมด (ผู้ขอ / ผู้ตรวจสอบ / ผู้อนุมัติ)
        |--------------------------------------------------------------------------
        */
        $this->insertSignature($processor, 'user_signature', $booking->user_signature, $booking->user_name ?? '');
        $this->insertSignature($processor, 'admin_signature', $booking->admin_signature, $adminName);
        $this->insertSignature($processor, 'approver_signature', $booking->approver_signature, $approverName);

        /*
        |--------------------------------------------------------------------------
        | สร้างไฟล์และบันทึก
        |--------------------------------------------------------------------------
        */
        $generatedDir = storage_path('app/generated/form3');
        if (!file_exists($generatedDir)) {
            mkdir($generatedDir, 0775, true);
        }

        $filename = 'form3_booking_' . $booking->id . '_' . uniqid() . '.docx';
        $output = $generatedDir . '/' . $filename;

        $processor->saveAs($output);

        return $output;
    }

    /**
     * แปลงเลขอารบิกเป็นเลขไทย
     */
    private function arabicToThai($text)
    {
        if ($text === null || $text === '') {
            return '-';
        }
        $arabic = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
        $thai   = [
            "\u{0E50}", "\u{0E51}", "\u{0E52}", "\u{0E53}", "\u{0E54}", 
            "\u{0E55}", "\u{0E56}", "\u{0E57}", "\u{0E58}", "\u{0E59}"
        ];
        return str_replace($arabic, $thai, (string)$text);
    }

    /**
     * แปลงเดือนเป็นภาษาไทย
     */
    private function thaiMonth($month)
    {
        $months = [
            1  => 'มกราคม', 2  => 'กุมภาพันธ์', 3  => 'มีนาคม', 4  => 'เมษายน',
            5  => 'พฤษภาคม', 6  => 'มิถุนายน', 7  => 'กรกฎาคม', 8  => 'สิงหาคม',
            9  => 'กันยายน', 10 => 'ตุลาคม', 11 => 'พฤศจิกายน', 12 => 'ธันวาคม',
        ];
        return $months[$month] ?? '-';
    }

    /**
     * กำหนดเครื่องหมายอนุญาต / ไม่อนุญาต
     */
    private function setApprovalStatus(TemplateProcessor $processor, $status)
    {
        $isApproved = in_array($status, ['approved', 'in_progress', 'completed']);
        $isRejected = ($status === 'rejected');

        $processor->setValue('allow_check', $isApproved ? '&#9745;' : '&#9744;');
        $processor->setValue('deny_check', $isRejected ? '&#9745;' : '&#9744;');
        $processor->setValue('check_approve', $isApproved ? '&#9745;' : '&#9744;');
        $processor->setValue('check_reject', $isRejected ? '&#9745;' : '&#9744;');
    }

    /**
     * แทรกรูปลายเซ็น หรือใส่ชื่อตัวอักษรแทนหากไม่มีรูป
     */
    private function insertSignature(TemplateProcessor $processor, string $variable, ?string $signature, string $fallbackName = '')
    {
        if (empty($signature) || $signature === 'null' || $signature === 'undefined') {
            $processor->setValue($variable, $fallbackName);
            return;
        }

        $sigDir = storage_path('app/generated/signatures');
        if (!file_exists($sigDir)) {
            mkdir($sigDir, 0775, true);
        }

        // กรณีเป็น Base64
        if (str_contains($signature, 'base64,')) {
            $parts = explode('base64,', $signature);
            $rawBase64 = end($parts);
            $imageData = base64_decode($rawBase64);

            if ($imageData !== false && strlen($imageData) > 0) {
                $ext = 'png';
                if (preg_match('/^data:image\/(\w+);/', $signature, $type)) {
                    $ext = strtolower($type[1]);
                    if ($ext === 'jpeg') $ext = 'jpg';
                }

                $filename = 'sig_' . uniqid() . '.' . $ext;
                $path = $sigDir . '/' . $filename;

                file_put_contents($path, $imageData);

                if (file_exists($path)) {
                    try {
                        $processor->setImageValue($variable, [
                            'path' => $path,
                            'width' => 120,
                            'height' => 45,
                            'ratio' => false
                        ]);
                        return;
                    } catch (\Exception $e) {
                        Log::error("TemplateProcessor error for {$variable}: " . $e->getMessage());
                    }
                }
            }
        }

        // กรณีเป็น Path ของไฟล์ในเครื่อง
        $actualPath = (str_starts_with($signature, 'http')) ? $signature : public_path($signature);
        if (file_exists($actualPath) || str_starts_with($signature, 'http')) {
            try {
                $processor->setImageValue($variable, [
                    'path' => $actualPath,
                    'width' => 120,
                    'height' => 45,
                    'ratio' => false
                ]);
                return;
            } catch (\Exception $e) {
                Log::error("TemplateProcessor file path error for {$variable}: " . $e->getMessage());
            }
        }

        $processor->setValue($variable, $fallbackName);
    }
}