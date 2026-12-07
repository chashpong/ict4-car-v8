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
        Schema::table('users', function (Blueprint $table) {
            // เช็คก่อนว่ามีคอลัมน์ role หรือยัง ถ้ายังให้สร้างเพิ่ม
            if (!Schema::hasColumn('users', 'role')) {
                $table->string('role')->default('user')->after('password');
            }
            
            // เช็คก่อนว่ามีคอลัมน์ status หรือยัง ถ้ายังให้สร้างเพิ่ม
            if (!Schema::hasColumn('users', 'status')) {
                $table->string('status')->default('active')->after('role');
            }
            
            // เช็คก่อนว่ามีคอลัมน์ department หรือยัง ถ้ายังให้สร้างเพิ่ม
            if (!Schema::hasColumn('users', 'department')) {
                $table->string('department')->nullable()->after('status');
            }
        });
    }
    

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // กรณีต้องการย้อนกลับ (Rollback) จะทำการลบคอลัมน์ทิ้ง
            $table->dropColumn(['role', 'status', 'department']);
        });
    }
};