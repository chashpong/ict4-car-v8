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
        Schema::create('vehicles', function (Blueprint $table) {
            $table->id();
            $table->string('license_plate')->unique(); // ทะเบียนรถ
            $table->string('brand'); // ยี่ห้อ
            $table->string('model'); // รุ่น
            $table->integer('year'); // ปีจดทะเบียน
            $table->string('type')->default('รถกระบะ'); // ประเภทรถ
            $table->string('status')->default('available'); // available, in-use, maintenance
            $table->integer('last_mileage')->default(0); // เลขไมล์ล่าสุด
            $table->string('image_url')->nullable(); // รูปรถ
            $table->timestamps();
        });
    }
    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('vehicles');
    }
};
