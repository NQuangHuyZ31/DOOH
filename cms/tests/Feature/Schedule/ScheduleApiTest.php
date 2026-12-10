<?php

namespace Tests\Feature\Schedule;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Modules\Delivery\Models\Campaign;
use Modules\Delivery\Models\LineItem;
use Modules\User\Models\Permission;
use Modules\User\Models\Role;
use Modules\User\Models\User;
use Modules\Venue\Models\Screen;
use Modules\Venue\Models\Venue;
use Tests\TestCase;

class ScheduleApiTest extends TestCase
{
	use RefreshDatabase;

	protected function setUp(): void
	{
		parent::setUp();
		$this->artisan('migrate');
	}

	public function test_unauthenticated_request_is_rejected_with_401(): void
	{
		$this->getJson('/admin/api/schedule')->assertStatus(401);
	}

	public function test_invalid_month_returns_422(): void
	{
		$this->authenticateAsSuperAdmin();
		$this->getJson('/admin/api/schedule?month=2026-13')->assertStatus(422)->assertJsonValidationErrors(['month']);
	}

	public function test_get_monthly_schedule_returns_overlapping_active_line_items_per_screen(): void
	{
		$this->authenticateAsSuperAdmin();

		$venue = Venue::create(['code' => 'SGN-SCH', 'name' => 'Schedule Mall', 'opening_time' => '08:00:00', 'closing_time' => '22:00:00', 'status' => 'active']);
		$screen = Screen::create(['venue_id' => $venue->id, 'code' => 'SCR-SCH-01', 'name' => 'Lobby LED', 'status' => 'active']);

		$campaign = Campaign::create(['code' => 'CMP-SCH', 'name' => 'Dec Brand', 'start_date' => '2026-12-01', 'end_date' => '2026-12-31', 'status' => 'active']);
		$activeInMonth = LineItem::create(['campaign_id' => $campaign->id, 'code' => 'LI-IN', 'name' => 'In Month', 'start_date' => '2026-12-05', 'end_date' => '2026-12-20', 'status' => 'active']);
		$pausedItem = LineItem::create(['campaign_id' => $campaign->id, 'code' => 'LI-PAUSED', 'name' => 'Paused', 'start_date' => '2026-12-01', 'end_date' => '2026-12-31', 'status' => 'paused']);
		$otherMonth = LineItem::create(['campaign_id' => $campaign->id, 'code' => 'LI-JAN', 'name' => 'Next Month', 'start_date' => '2027-01-01', 'end_date' => '2027-01-15', 'status' => 'active']);

		$activeInMonth->screens()->attach($screen->id);
		$pausedItem->screens()->attach($screen->id);
		$otherMonth->screens()->attach($screen->id);

		$this->getJson('/admin/api/schedule?month=2026-12')
			->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.month', '2026-12')
			->assertJsonPath('data.days_in_month', 31)
			->assertJsonCount(1, 'data.screens')
			->assertJsonPath('data.screens.0.code', 'SCR-SCH-01')
			->assertJsonPath('data.screens.0.operating_hours', '08:00 - 22:00')
			->assertJsonCount(1, 'data.screens.0.items')
			->assertJsonPath('data.screens.0.items.0.code', 'LI-IN');
	}

	public function test_media_owner_only_sees_their_own_screens_in_schedule(): void
	{
		$role = Role::firstOrCreate(['name' => 'media_owner'], ['display_name' => 'Media Owner']);
		$perm = Permission::firstOrCreate(['name' => 'delivery.view'], ['display_name' => 'View Delivery', 'module' => 'delivery', 'action' => 'view']);
		$role->permissions()->syncWithoutDetaching([$perm->id]);

		$ownerA = User::create(['name' => 'Owner A', 'email' => 'sch.a@dooh.media', 'password' => Hash::make('password123'), 'role_id' => $role->id, 'permission_type' => User::PERMISSION_TYPE_ROLE]);
		$ownerB = User::create(['name' => 'Owner B', 'email' => 'sch.b@dooh.media', 'password' => Hash::make('password123'), 'role_id' => $role->id, 'permission_type' => User::PERMISSION_TYPE_ROLE]);

		$venueA = Venue::create(['code' => 'VN-SCH-A', 'name' => 'Venue A', 'media_owner_id' => $ownerA->id, 'status' => 'active']);
		$venueB = Venue::create(['code' => 'VN-SCH-B', 'name' => 'Venue B', 'media_owner_id' => $ownerB->id, 'status' => 'active']);

		Screen::create(['venue_id' => $venueA->id, 'code' => 'SCR-SCH-A', 'name' => 'Screen A', 'status' => 'active']);
		Screen::create(['venue_id' => $venueB->id, 'code' => 'SCR-SCH-B', 'name' => 'Screen B', 'status' => 'active']);

		Sanctum::actingAs($ownerA);

		$this->getJson('/admin/api/schedule?month=2026-12')
			->assertStatus(200)
			->assertJsonCount(1, 'data.screens')
			->assertJsonPath('data.screens.0.code', 'SCR-SCH-A');
	}
}
