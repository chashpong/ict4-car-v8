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
        Schema::table('bookings', function (Blueprint $table) {
            if (!Schema::hasColumn('bookings', 'admin_signature')) {
                $table->longText('admin_signature')->nullable();
            }
            if (!Schema::hasColumn('bookings', 'admin_name')) {
                $table->string('admin_name')->nullable();
            }
            if (!Schema::hasColumn('bookings', 'admin_position')) {
                $table->string('admin_position')->nullable();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn(['admin_signature', 'admin_name', 'admin_position']);
        });
    }
};