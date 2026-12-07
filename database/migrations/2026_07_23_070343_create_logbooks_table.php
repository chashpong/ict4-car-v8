<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('logbooks', function (Blueprint $table) {
            $table->id();
            // เชื่อมกับตาราง bookings (ลบการจองปุ๊บ ลบ logbook ทิ้งด้วย)
            $table->foreignId('booking_id')->constrained('bookings')->cascadeOnDelete();
            
            $table->date('log_date')->nullable(); // วันที่เดินทาง
            $table->integer('start_mileage')->nullable(); // ไมล์เริ่ม
            $table->integer('end_mileage')->nullable(); // ไมล์จบ
            $table->integer('distance')->nullable(); // ระยะทาง (คำนวณจาก ไมล์จบ - ไมล์เริ่ม)
            
            // คอลัมน์สำหรับเก็บข้อมูลการเติมน้ำมัน (เผื่ออัปเกรดในอนาคต)
            $table->decimal('fuel_liter', 8, 2)->nullable();
            $table->decimal('fuel_cost', 10, 2)->nullable();
            
            $table->string('status')->default('normal'); // สถานะรถ: normal (ปกติ), breakdown (รถเสีย)
            $table->text('note')->nullable(); // หมายเหตุ (เช่น ระบุอาการรถเสีย)
            
            // คอลัมน์เก็บชื่อไฟล์รูปภาพ
            $table->string('mileage_start_image')->nullable();
            $table->string('mileage_end_image')->nullable();
            $table->string('receipt_image')->nullable();
            
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('logbooks');
    }
};