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
        Schema::create('drivers', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // ชื่อ-นามสกุล
            $table->string('phone', 10)->nullable(); // เบอร์โทร
            $table->string('license_number', 17)->nullable(); // เลขใบขับขี่
            $table->string('license_type')->nullable(); // ประเภทใบขับขี่
            $table->date('license_expiry')->nullable(); // วันหมดอายุ
            $table->string('status')->default('available'); // available, busy, inactive
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete(); // ผูกกับบัญชีผู้ใช้
            $table->timestamps();
        });
    }
    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('drivers');
    }
};
