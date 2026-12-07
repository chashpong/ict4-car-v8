<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Vehicle extends Model
{
    // เพิ่มบรรทัดนี้เข้าไปครับ
    protected $fillable = [
        'license_plate',
        'brand',
        'model',
        'year',
        'type',
        'status',
        'last_mileage',
        'image_url', // อย่าลืมเผื่อไว้ถ้ามีการบันทึกรูปภาพครับ
    ];
}