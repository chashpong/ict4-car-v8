<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    use HasFactory;
    
    protected $fillable = [
        'user_id', 'user_name', 'position', 'department', 
        'start_date', 'end_date', 'start_time', 'end_time', 
        'origin', 'destination', 'purpose', 'duty_details', 
        'passengers', 'vehicle_type_preference', 'contact_phone', 
        'status', 'vehicle_id', 'driver_id', 'reject_reason' ,'approver_signature',
        
        // 🌟 แนะนำให้เพิ่ม 2 ตัวนี้ด้วยครับ สำหรับผู้อนุมัติ 🌟
        'approver_name',
        'approver_position',
        
        'admin_signature',
        'admin_name',
        'admin_position',
        'document_file'
    ];
    
    public function vehicles()
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id');
    }

    public function drivers()
    {
        return $this->belongsTo(Driver::class, 'driver_id');
    }

    public function logbooks()
    {
        return $this->hasMany(Logbook::class, 'booking_id');
    }

    // 🌟 สิ่งที่ต้องเพิ่ม: ให้ Booking รู้จักกับตารางค่าน้ำมัน 🌟
    public function fuelLogs()
    {
        // หมายเหตุ: ถ้า Model ของคุณตั้งชื่อว่าแบบอื่น (เช่น Fuel หรือ FuelRecord) 
        // ให้เปลี่ยนตรง FuelLog::class เป็นชื่อ Model ของคุณนะครับ
        return $this->hasMany(FuelLog::class, 'booking_id');
    }
}