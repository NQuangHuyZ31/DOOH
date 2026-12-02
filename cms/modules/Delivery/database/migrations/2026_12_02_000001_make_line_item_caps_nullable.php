<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
	public function up(): void
	{
		Schema::table('line_items', function (Blueprint $table) {
			$table->unsignedBigInteger('target_impressions')->nullable()->default(null)->change();
			$table->unsignedInteger('daily_impression_cap')->nullable()->default(null)->change();
		});
	}

	public function down(): void
	{
		DB::table('line_items')->whereNull('target_impressions')->update(['target_impressions' => 10000]);
		DB::table('line_items')->whereNull('daily_impression_cap')->update(['daily_impression_cap' => 1000]);

		Schema::table('line_items', function (Blueprint $table) {
			$table->unsignedBigInteger('target_impressions')->nullable(false)->default(10000)->change();
			$table->unsignedInteger('daily_impression_cap')->nullable(false)->default(1000)->change();
		});
	}
};
