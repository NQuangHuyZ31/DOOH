<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
	public function up(): void
	{
		Schema::table('line_items', function (Blueprint $table) {
			$table->unsignedBigInteger('total_delivered_impressions')->default(0)->after('daily_impression_cap');
			$table->unsignedBigInteger('total_delivered_completes')->default(0)->after('total_delivered_impressions');
		});
	}

	public function down(): void
	{
		Schema::table('line_items', function (Blueprint $table) {
			$table->dropColumn(['total_delivered_impressions', 'total_delivered_completes']);
		});
	}
};
