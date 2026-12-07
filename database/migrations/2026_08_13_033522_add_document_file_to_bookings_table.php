<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
{
    Schema::table('bookings', function (Blueprint $table) {
        // เพิ่มบรรทัดนี้เข้าไป
        $table->string('document_file')->nullable()->after('status')->comment('เก็บพาร์ทไฟล์ PDF');
    });
}

public function down()
{
    Schema::table('bookings', function (Blueprint $table) {
        // เพิ่มบรรทัดนี้เพื่อลบเวลาเรา rollback
        $table->dropColumn('document_file');
    });
}
};
