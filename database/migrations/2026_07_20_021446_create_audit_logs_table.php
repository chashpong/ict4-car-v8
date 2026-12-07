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
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('user_name');
            $table->string('action'); // CREATE, UPDATE, DELETE, APPROVE, REJECT
            $table->string('entity_type'); // bookings, vehicles, drivers
            $table->string('entity_id');
            $table->json('old_data')->nullable(); // ข้อมูลเก่าก่อนแก้
            $table->json('new_data')->nullable(); // ข้อมูลใหม่
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
};
