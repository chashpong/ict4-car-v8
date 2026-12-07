<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Driver extends Model
{
    use HasFactory;

    // ใส่ชื่อคอลัมน์ให้ครบทุกตัวที่อนุญาตให้ฟอร์มบันทึกได้
    protected $fillable = [
        'name',
        'phone',
        'license_number',
        'license_type',
        'license_expiry', // วันหมดอายุ
        'status',         // สถานะการทำงาน
        'user_id'         // ผูกบัญชีผู้ใช้
    ];
}