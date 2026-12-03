<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
	public function up(): void
	{
		if (Schema::hasColumn('line_items', 'creative_id')) {
			// Backfill any legacy 1-N creative_id links into line_item_creatives before dropping column
			$rows = DB::table('line_items')->whereNotNull('creative_id')->get(['id', 'creative_id']);
			$now = now();
			foreach ($rows as $row) {
				DB::table('line_item_creatives')->insertOrIgnore([
					'line_item_id' => $row->id,
					'creative_id' => $row->creative_id,
					'weight' => 1,
					'status' => 'active',
					'created_at' => $now,
					'updated_at' => $now,
				]);
			}

			Schema::table('line_items', function (Blueprint $table) {
				$table->dropConstrainedForeignId('creative_id');
			});
		}

		Schema::dropIfExists('line_item_venues');
	}

	public function down(): void
	{
		if (!Schema::hasColumn('line_items', 'creative_id')) {
			Schema::table('line_items', function (Blueprint $table) {
				$table->foreignId('creative_id')->nullable()->after('campaign_id')->constrained('creatives')->nullOnDelete();
			});
		}

		if (!Schema::hasTable('line_item_venues')) {
			Schema::create('line_item_venues', function (Blueprint $table) {
				$table->id();
				$table->foreignId('line_item_id')->constrained('line_items')->cascadeOnDelete();
				$table->foreignId('venue_id')->constrained('venues')->cascadeOnDelete();
				$table->timestamps();
				$table->unique(['line_item_id', 'venue_id']);
			});
		}
	}
};
