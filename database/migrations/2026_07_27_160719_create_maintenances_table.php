<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('maintenances', function (Blueprint $table) {
            $table->id();
            // เชื่อมความสัมพันธ์กับตาราง vehicles
            $table->foreignId('vehicle_id')->constrained('vehicles')->cascadeOnDelete();
            $table->string('vehicle_plate'); // ทะเบียนรถ
            $table->string('type'); // ประเภทการซ่อม
            $table->date('date'); // วันที่ซ่อม
            $table->decimal('cost', 10, 2)->nullable()->default(0); // ค่าใช้จ่าย
            $table->date('next_due')->nullable(); // กำหนดครั้งถัดไป
            $table->text('description')->nullable(); // รายละเอียด
            
            // ✅ เพิ่มบรรทัดนี้สำหรับเก็บ Path รูปภาพ
            $table->string('image')->nullable(); 

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('maintenances');
    }
};