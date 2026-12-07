<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Maintenance extends Model
{
    use HasFactory;

    // ✅ เพิ่มบรรทัดนี้เข้าไป เพื่ออนุญาตให้ระบบยัดข้อมูลลงคอลัมน์เหล่านี้ได้
    protected $fillable = [
        'vehicle_id',
        'vehicle_plate',
        'type',
        'date',
        'cost',
        'next_due',
        'description',
        'image' // ✅ เพิ่มบรรทัดนี้เพื่ออนุญาตให้ยัด Path รูปภาพลงคอลัมน์ image ได้
    ];
    
    // (หรือถ้าไม่อยากกำหนดทีละชื่อ สามารถใช้ protected $guarded = []; แทนได้ครับ แปลว่าอนุญาตทั้งหมด)
}