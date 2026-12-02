<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
	public function up(): void
	{
		Schema::table('venues', function (Blueprint $table) {
			$table->unsignedInteger('daily_traffic')->nullable()->default(null)->change();
		});
	}

	public function down(): void
	{
		DB::table('venues')->whereNull('daily_traffic')->update(['daily_traffic' => 0]);

		Schema::table('venues', function (Blueprint $table) {
			$table->unsignedInteger('daily_traffic')->nullable(false)->default(0)->change();
		});
	}
};
