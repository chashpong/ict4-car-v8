<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete(); // ผู้จอง
            $table->string('user_name'); // ชื่อผู้ขอใช้รถ
            $table->string('position')->nullable(); // ตำแหน่ง
            $table->string('department')->nullable(); // สังกัด/หน่วยงาน

            $table->date('start_date'); // วันที่เริ่ม
            $table->time('start_time'); // เวลาเริ่ม
            $table->date('end_date'); // วันที่สิ้นสุด
            $table->time('end_time'); // เวลาสิ้นสุด

            $table->string('origin')->default('หน่วยงานต้นสังกัด'); // ต้นทาง
            $table->string('destination'); // ปลายทาง
            $table->string('purpose'); // วัตถุประสงค์
            $table->text('duty_details')->nullable(); // รายละเอียดภารกิจ
            $table->integer('passengers')->default(1); // จำนวนคน
            $table->string('vehicle_type_preference')->nullable(); // ประเภทร้องขอ
            $table->string('contact_phone', 10); // เบอร์ติดต่อ

            // สถานะและการพิจารณา
            $table->string('status')->default('pending_review'); // สถานะคำขอ
            $table->foreignId('vehicle_id')->nullable()->constrained('vehicles')->nullOnDelete(); // รถที่จัดสรร
            $table->foreignId('driver_id')->nullable()->constrained('drivers')->nullOnDelete(); // คนขับที่จัดสรร
            $table->text('reject_reason')->nullable(); // เหตุผลตีกลับ
            $table->longText('approver_signature')->nullable(); // ลายเซ็นผู้อนุมัติ (Base64)
            $table->timestamp('approved_at')->nullable(); // เวลาที่อนุมัติ

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};
