<?php

namespace Modules\Venue\Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Venue\Models\Screen;
use Modules\Venue\Models\Venue;
use Tests\TestCase;

class MarkOfflineScreensTest extends TestCase
{
	use RefreshDatabase;

	protected function setUp(): void
	{
		parent::setUp();
		$this->artisan('migrate');
	}

	public function test_command_marks_stale_online_screens_offline_and_keeps_fresh_screens_online(): void
	{
		$venue = Venue::create(['code' => 'SGN-HB-01', 'name' => 'Heartbeat Mall', 'venue_type' => 'shopping_mall', 'city_province' => 'Ho Chi Minh', 'status' => 'active']);

		$stale = Screen::create([
			'venue_id' => $venue->id,
			'code' => 'SCR-STALE-01',
			'name' => 'Stale LED',
			'screen_type' => 'indoor_led',
			'resolution_width' => 1920,
			'resolution_height' => 1080,
			'orientation' => 'landscape',
			'connectivity_status' => 'online',
			'last_heartbeat_at' => now()->subMinutes(10),
			'status' => 'active',
		]);

		$fresh = Screen::create([
			'venue_id' => $venue->id,
			'code' => 'SCR-FRESH-01',
			'name' => 'Fresh LED',
			'screen_type' => 'indoor_led',
			'resolution_width' => 1920,
			'resolution_height' => 1080,
			'orientation' => 'landscape',
			'connectivity_status' => 'online',
			'last_heartbeat_at' => now()->subMinute(),
			'status' => 'active',
		]);

		$this->artisan('venue:mark-offline-screens', ['--minutes' => 5])->assertSuccessful();

		$this->assertSame('offline', $stale->fresh()->connectivity_status);
		$this->assertSame('online', $fresh->fresh()->connectivity_status);
	}
}
