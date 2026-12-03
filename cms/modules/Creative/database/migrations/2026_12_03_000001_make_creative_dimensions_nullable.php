<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
	public function up(): void
	{
		Schema::table('creatives', function (Blueprint $table) {
			$table->unsignedInteger('width')->nullable()->default(null)->change();
			$table->unsignedInteger('height')->nullable()->default(null)->change();
			$table->string('aspect_ratio', 32)->nullable()->default(null)->change();
		});
	}

	public function down(): void
	{
		DB::table('creatives')->whereNull('width')->update(['width' => 1920]);
		DB::table('creatives')->whereNull('height')->update(['height' => 1080]);
		DB::table('creatives')->whereNull('aspect_ratio')->update(['aspect_ratio' => '16:9']);

		Schema::table('creatives', function (Blueprint $table) {
			$table->unsignedInteger('width')->nullable(false)->default(1920)->change();
			$table->unsignedInteger('height')->nullable(false)->default(1080)->change();
			$table->string('aspect_ratio', 32)->nullable(false)->default('16:9')->change();
		});
	}
};
