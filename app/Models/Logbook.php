<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Logbook extends Model
{
    use HasFactory;

    // อนุญาตให้บันทึกข้อมูลได้ทุกคอลัมน์
    protected $guarded = [];

    // สร้างความสัมพันธ์กลับไปยังตาราง Booking
    public function booking()
    {
        return $this->belongsTo(Booking::class, 'booking_id');
    }
}