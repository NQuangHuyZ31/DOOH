<?php

namespace Tests\Feature\Delivery;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Creative\Models\Creative;
use Modules\Delivery\Models\Campaign;
use Modules\Delivery\Models\LineItem;
use Modules\User\Models\Permission;
use Modules\User\Models\Role;
use Modules\User\Models\User;
use Modules\Venue\Models\Screen;
use Modules\Venue\Models\Venue;
use Tests\TestCase;

class DeliveryApiTest extends TestCase
{
	use RefreshDatabase;

	protected function setUp(): void
	{
		parent::setUp();
		$this->artisan('migrate');
	}

	public function test_unauthenticated_request_is_rejected_with_401(): void
	{
		$response = $this->getJson('/admin/api/delivery/campaign');
		$response->assertStatus(401)
				 ->assertJsonPath('status', 'error')
				 ->assertJsonPath('message', 'Unauthenticated.');
	}

	public function test_list_campaigns_returns_paginated_json(): void
	{
		$this->authenticateAsSuperAdmin();

		Campaign::create([
			'code' => 'CMP-TEST1',
			'name' => 'Summer Promo Campaign',
			'start_date' => '2026-06-01',
			'end_date' => '2026-06-30',
			'status' => 'active',
		]);

		$response = $this->getJson('/admin/api/delivery/campaign');
		$response->assertStatus(200)
				 ->assertJsonPath('status', 'success')
				 ->assertJsonCount(1, 'data')
				 ->assertJsonPath('data.0.code', 'CMP-TEST1');
	}

	public function test_create_campaign_success(): void
	{
		$this->authenticateAsSuperAdmin();

		$response = $this->postJson('/admin/api/delivery/campaign', [
			'name' => 'Autumn Awareness Campaign',
			'start_date' => '2026-09-01',
			'end_date' => '2026-09-30',
			'total_budget' => 50000000.00,
		]);

		$response->assertStatus(201)
				 ->assertJsonPath('status', 'success')
				 ->assertJsonPath('data.name', 'Autumn Awareness Campaign');

		$this->assertDatabaseHas('campaigns', ['name' => 'Autumn Awareness Campaign']);
	}

	public function test_create_campaign_validation_failure(): void
	{
		$this->authenticateAsSuperAdmin();

		$response = $this->postJson('/admin/api/delivery/campaign', [
			'name' => 'Invalid Dates Campaign',
			'start_date' => '2026-09-30',
			'end_date' => '2026-09-01',
		]);

		$response->assertStatus(422)
				 ->assertJsonValidationErrors(['end_date']);
	}

	public function test_get_campaign_by_id(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create([
			'code' => 'CMP-GET1',
			'name' => 'Get Single Campaign',
			'start_date' => '2026-01-01',
			'end_date' => '2026-01-31',
			'status' => 'active',
		]);

		$response = $this->getJson("/admin/api/delivery/campaign/{$campaign->id}");
		$response->assertStatus(200)
				 ->assertJsonPath('data.code', 'CMP-GET1');
	}

	public function test_update_campaign_success(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create([
			'code' => 'CMP-UP1',
			'name' => 'Original Campaign Name',
			'start_date' => '2026-01-01',
			'end_date' => '2026-01-31',
			'status' => 'active',
		]);

		$response = $this->putJson("/admin/api/delivery/campaign/{$campaign->id}", [
			'name' => 'Updated Campaign Name',
		]);

		$response->assertStatus(200)
				 ->assertJsonPath('data.name', 'Updated Campaign Name');

		$this->assertSame('Updated Campaign Name', $campaign->fresh()->name);
	}

	public function test_delete_campaign_success(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create([
			'code' => 'CMP-DEL1',
			'name' => 'Campaign To Delete',
			'start_date' => '2026-01-01',
			'end_date' => '2026-01-31',
			'status' => 'active',
		]);

		$response = $this->deleteJson("/admin/api/delivery/campaign/{$campaign->id}");
		$response->assertStatus(200);

		$this->assertSoftDeleted('campaigns', ['id' => $campaign->id]);
	}

	public function test_list_line_items_returns_paginated_json(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create([
			'code' => 'CMP-LI-TEST',
			'name' => 'Parent Campaign',
			'start_date' => '2026-01-01',
			'end_date' => '2026-12-31',
			'status' => 'active',
		]);

		LineItem::create([
			'campaign_id' => $campaign->id,
			'code' => 'LI-TEST1',
			'name' => 'Prime Time Slot',
			'priority' => 5,
			'pacing_mode' => 'evenly',
			'start_date' => '2026-01-01',
			'end_date' => '2026-01-31',
			'target_impressions' => 10000,
			'daily_impression_cap' => 1000,
			'status' => 'active',
		]);

		$response = $this->getJson('/admin/api/delivery/line-item');
		$response->assertStatus(200)
				 ->assertJsonPath('status', 'success')
				 ->assertJsonCount(1, 'data')
				 ->assertJsonPath('data.0.code', 'LI-TEST1');
	}

	public function test_create_line_item_with_screens_success(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create([
			'code' => 'CMP-LI-CREATE',
			'name' => 'Parent Campaign For LI',
			'start_date' => '2026-01-01',
			'end_date' => '2026-12-31',
			'status' => 'active',
		]);

		$venue = Venue::create([
			'code' => 'VN-DELIV-01',
			'name' => 'Keangnam Landmark LED',
			'status' => 'active',
		]);

		$screen = Screen::create([
			'venue_id' => $venue->id,
			'code' => 'SCR-DELIV-01',
			'name' => 'Keangnam Main LED',
			'resolution_width' => 1920,
			'resolution_height' => 1080,
			'orientation' => 'landscape',
			'status' => 'active',
		]);

		$response = $this->postJson('/admin/api/delivery/line-item', [
			'campaign_id' => $campaign->id,
			'name' => 'Evening Prime Banner',
			'priority' => 8,
			'pacing_mode' => 'asap',
			'start_date' => '2026-02-01',
			'end_date' => '2026-02-28',
			'target_impressions' => 20000,
			'daily_impression_cap' => 2000,
			'screen_ids' => [$screen->id],
		]);

		$response->assertStatus(201)
				 ->assertJsonPath('status', 'success')
				 ->assertJsonPath('data.name', 'Evening Prime Banner')
				 ->assertJsonPath('data.priority', 8)
				 ->assertJsonCount(1, 'data.screens');

		$lineItem = LineItem::where('name', 'Evening Prime Banner')->first();
		$this->assertNotNull($lineItem);
		$this->assertTrue($lineItem->screens->contains($screen->id));
	}

	public function test_playlist_preview_generation(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create([
			'code' => 'CMP-PL-1',
			'name' => 'Playlist Campaign',
			'start_date' => now()->subDay()->toDateString(),
			'end_date' => now()->addDays(10)->toDateString(),
			'status' => 'active',
		]);

		$venue = Venue::create([
			'code' => 'VN-PREVIEW-01',
			'name' => 'Lotte Center Screen',
			'status' => 'active',
			'width' => 1920,
			'height' => 1080,
		]);

		$screen = Screen::create([
			'venue_id' => $venue->id,
			'code' => 'SCR-PREVIEW-01',
			'name' => 'Lotte Center Screen 01',
			'resolution_width' => 1920,
			'resolution_height' => 1080,
			'orientation' => 'landscape',
			'status' => 'active',
		]);

		$creative = Creative::create([
			'code' => 'CR-PREVIEW-01',
			'name' => 'Brand TVC 15s',
			'type' => 'video',
			'media_url' => 'https://cdn.example.com/tvc.mp4',
			'duration_seconds' => 15,
			'status' => 'approved',
		]);

		$lineItem = LineItem::create([
			'campaign_id' => $campaign->id,
			'code' => 'LI-PL-01',
			'name' => 'Lotte Slot 1',
			'priority' => 5,
			'pacing_mode' => 'evenly',
			'start_date' => now()->subDay()->toDateString(),
			'end_date' => now()->addDays(10)->toDateString(),
			'target_impressions' => 5000,
			'daily_impression_cap' => 500,
			'status' => 'active',
		]);
		$lineItem->creatives()->attach($creative->id, ['weight' => 1, 'status' => 'active']);
		$lineItem->screens()->attach($screen->id);

		$response = $this->getJson("/admin/api/delivery/playlist/preview?screen_id={$screen->id}");
		$response->assertStatus(200)
				 ->assertJsonPath('status', 'success')
				 ->assertJsonPath('data.screen_id', $screen->id)
				 ->assertJsonPath('data.venue_id', $venue->id)
				 ->assertJsonPath('data.slots_count', 1)
				 ->assertJsonPath('data.playlist.0.line_item_id', $lineItem->id)
				 ->assertJsonPath('data.playlist.0.duration', 15)
				 ->assertJsonPath('data.playlist.0.media_url', 'https://cdn.example.com/tvc.mp4');
	}

	public function test_create_line_item_with_multiple_creatives_success(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create([
			'code' => 'CMP-MULTI-CR',
			'name' => 'Multi Creative Campaign',
			'start_date' => '2026-01-01',
			'end_date' => '2026-01-31',
			'status' => 'active',
		]);

		$c1 = Creative::create([
			'code' => 'CR-M-1',
			'name' => 'Can 1',
			'type' => 'video',
			'media_url' => 'https://cdn.example.com/c1.mp4',
			'status' => 'approved',
		]);
		$c2 = Creative::create([
			'code' => 'CR-M-2',
			'name' => 'Can 2',
			'type' => 'image',
			'media_url' => 'https://cdn.example.com/c2.png',
			'status' => 'approved',
		]);

		$response = $this->postJson('/admin/api/delivery/line-item', [
			'campaign_id' => $campaign->id,
			'name' => 'GAM Multi Creative Item',
			'start_date' => '2026-01-01',
			'end_date' => '2026-01-31',
			'creatives' => [
				['id' => $c1->id, 'weight' => 2],
				['id' => $c2->id, 'weight' => 1],
			],
		]);

		$response->assertStatus(201)
				 ->assertJsonPath('status', 'success')
				 ->assertJsonCount(2, 'data.creatives');

		$lineItem = LineItem::where('name', 'GAM Multi Creative Item')->first();
		$this->assertNotNull($lineItem);
		$this->assertCount(2, $lineItem->creatives);
	}

	public function test_batch_create_line_items_success(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create([
			'code' => 'CMP-BATCH-01',
			'name' => 'Batch Campaign',
			'start_date' => '2026-01-01',
			'end_date' => '2026-01-31',
			'status' => 'active',
		]);

		$response = $this->postJson('/admin/api/delivery/line-item/batch', [
			'items' => [
				[
					'campaign_id' => $campaign->id,
					'name' => 'Batch Item 1',
					'start_date' => '2026-01-01',
					'end_date' => '2026-01-31',
				],
				[
					'campaign_id' => $campaign->id,
					'name' => 'Batch Item 2',
					'start_date' => '2026-01-01',
					'end_date' => '2026-01-31',
				],
			],
		]);

		$response->assertStatus(201)
				 ->assertJsonPath('status', 'success')
				 ->assertJsonCount(2, 'data');

		$this->assertDatabaseHas('line_items', ['name' => 'Batch Item 1']);
		$this->assertDatabaseHas('line_items', ['name' => 'Batch Item 2']);
	}

	public function test_playlist_preview_for_screen_with_orientation_matching(): void
	{
		$this->authenticateAsSuperAdmin();

		$venue = Venue::create(['code' => 'VN-SCR-01', 'name' => 'Center Screen Mall', 'status' => 'active']);
		$screen = Screen::create([
			'venue_id' => $venue->id,
			'code' => 'SCR-LM-01',
			'name' => 'Main LED Landscape',
			'resolution_width' => 1920,
			'resolution_height' => 1080,
			'orientation' => 'landscape',
			'status' => 'active',
		]);

		$campaign = Campaign::create([
			'code' => 'CMP-SCR-01',
			'name' => 'Screen Test Campaign',
			'start_date' => now()->subDay()->toDateString(),
			'end_date' => now()->addDays(5)->toDateString(),
			'status' => 'active',
		]);

		$landscapeCr = Creative::create([
			'code' => 'CR-LAND-01',
			'name' => 'Horizontal 16:9',
			'type' => 'video',
			'media_url' => 'https://cdn.example.com/land.mp4',
			'width' => 1920,
			'height' => 1080,
			'duration_seconds' => 15,
			'status' => 'approved',
		]);

		$portraitCr = Creative::create([
			'code' => 'CR-PORT-01',
			'name' => 'Vertical 9:16',
			'type' => 'video',
			'media_url' => 'https://cdn.example.com/port.mp4',
			'width' => 1080,
			'height' => 1920,
			'duration_seconds' => 15,
			'status' => 'approved',
		]);

		$lineItem = LineItem::create([
			'campaign_id' => $campaign->id,
			'code' => 'LI-SCR-01',
			'name' => 'Multi Ratio Line Item',
			'orientation' => 'landscape',
			'start_date' => now()->subDay()->toDateString(),
			'end_date' => now()->addDays(5)->toDateString(),
			'status' => 'active',
		]);
		$lineItem->screens()->attach($screen->id);
		$lineItem->creatives()->attach([
			$landscapeCr->id => ['weight' => 1, 'status' => 'active'],
			$portraitCr->id => ['weight' => 1, 'status' => 'active'],
		]);

		$response = $this->getJson("/admin/api/delivery/playlist/preview?screen_id={$screen->id}");
		$response->assertStatus(200)
				 ->assertJsonPath('status', 'success')
				 ->assertJsonPath('data.screen_id', $screen->id)
				 ->assertJsonPath('data.slots_count', 1)
				 ->assertJsonPath('data.playlist.0.creative_id', $landscapeCr->id);
	}

	public function test_create_line_item_fails_when_creative_orientation_mismatched(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create([
			'code' => 'CMP-MISMATCH',
			'name' => 'Mismatch Campaign',
			'start_date' => '2026-01-01',
			'end_date' => '2026-01-31',
			'status' => 'active',
		]);

		$portraitCr = Creative::create([
			'code' => 'CR-VERT-FAIL',
			'name' => 'Vertical 9:16 Fail',
			'type' => 'video',
			'media_url' => 'https://cdn.example.com/v.mp4',
			'width' => 1080,
			'height' => 1920,
			'status' => 'approved',
		]);

		$response = $this->postJson('/admin/api/delivery/line-item', [
			'campaign_id' => $campaign->id,
			'name' => 'Mismatched Line Item',
			'orientation' => 'landscape',
			'start_date' => '2026-01-01',
			'end_date' => '2026-01-31',
			'creative_ids' => [$portraitCr->id],
		]);

		$response->assertStatus(422)
				 ->assertJsonValidationErrors(['creatives']);
	}

	public function test_line_item_caps_remain_null_when_omitted_or_cleared(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create([
			'code' => 'CMP-UNLIMITED',
			'name' => 'Unlimited Caps Campaign',
			'start_date' => '2026-01-01',
			'end_date' => '2026-12-31',
			'status' => 'active',
		]);

		$createRes = $this->postJson('/admin/api/delivery/line-item', [
			'campaign_id' => $campaign->id,
			'name' => 'Unlimited Line Item',
			'start_date' => '2026-02-01',
			'end_date' => '2026-02-28',
		]);

		$createRes->assertStatus(201)
			->assertJsonPath('data.target_impressions', null)
			->assertJsonPath('data.daily_impression_cap', null);

		$lineItemId = $createRes->json('data.id');
		$this->assertDatabaseHas('line_items', ['id' => $lineItemId, 'target_impressions' => null, 'daily_impression_cap' => null]);

		$this->putJson("/admin/api/delivery/line-item/{$lineItemId}", [
			'campaign_id' => $campaign->id,
			'name' => 'Unlimited Line Item',
			'start_date' => '2026-02-01',
			'end_date' => '2026-02-28',
			'target_impressions' => 5000,
			'daily_impression_cap' => 500,
		])->assertStatus(200);

		$clearRes = $this->putJson("/admin/api/delivery/line-item/{$lineItemId}", [
			'campaign_id' => $campaign->id,
			'name' => 'Unlimited Line Item',
			'start_date' => '2026-02-01',
			'end_date' => '2026-02-28',
			'target_impressions' => null,
			'daily_impression_cap' => null,
		]);

		$clearRes->assertStatus(200)
			->assertJsonPath('data.target_impressions', null)
			->assertJsonPath('data.daily_impression_cap', null);

		$this->assertDatabaseHas('line_items', ['id' => $lineItemId, 'target_impressions' => null, 'daily_impression_cap' => null]);
	}

	public function test_create_line_item_rejects_dates_outside_campaign_and_invalid_caps(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create([
			'code' => 'CMP-BOUNDS',
			'name' => 'Bounded Campaign',
			'start_date' => '2026-03-01',
			'end_date' => '2026-03-31',
			'status' => 'active',
		]);

		$this->postJson('/admin/api/delivery/line-item', [
			'campaign_id' => $campaign->id,
			'name' => 'Out Of Range Line Item',
			'start_date' => '2026-02-20',
			'end_date' => '2026-04-05',
			'daily_impression_cap' => 5000,
			'target_impressions' => 1000,
		])->assertStatus(422)
			->assertJsonValidationErrors(['start_date', 'end_date', 'daily_impression_cap']);
	}

	public function test_playlist_preview_excludes_expired_campaign_even_if_active(): void
	{
		$this->authenticateAsSuperAdmin();

		$expiredCampaign = Campaign::create([
			'code' => 'CMP-EXPIRED',
			'name' => 'Expired Campaign',
			'start_date' => now()->subDays(20)->toDateString(),
			'end_date' => now()->subDays(2)->toDateString(),
			'status' => 'active',
		]);

		$venue = Venue::create(['code' => 'VN-EXP-01', 'name' => 'Expired Test Venue', 'status' => 'active']);
		$screen = Screen::create(['venue_id' => $venue->id, 'code' => 'SCR-EXP-01', 'name' => 'Expired Screen', 'resolution_width' => 1920, 'resolution_height' => 1080, 'orientation' => 'landscape', 'status' => 'active']);
		$creative = Creative::create(['code' => 'CR-EXP-01', 'name' => 'Approved Clip', 'type' => 'video', 'media_url' => 'https://cdn.example.com/exp.mp4', 'duration_seconds' => 15, 'status' => 'approved']);

		$lineItem = LineItem::create([
			'campaign_id' => $expiredCampaign->id,
			'code' => 'LI-EXP-01',
			'name' => 'Should Not Play',
			'start_date' => now()->subDays(5)->toDateString(),
			'end_date' => now()->addDays(5)->toDateString(),
			'status' => 'active',
		]);
		$lineItem->creatives()->attach($creative->id, ['weight' => 1, 'status' => 'active']);
		$lineItem->screens()->attach($screen->id);

		$this->getJson("/admin/api/delivery/playlist/preview?screen_id={$screen->id}")
			->assertStatus(200)
			->assertJsonPath('data.slots_count', 0);
	}

	public function test_create_line_item_supports_square_and_ribbon_orientations(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create(['code' => 'CMP-ORIENT', 'name' => 'Multi Orient Campaign', 'start_date' => '2026-01-01', 'end_date' => '2026-12-31', 'status' => 'active']);
		$venue = Venue::create(['code' => 'VN-ORIENT', 'name' => 'Orient Venue', 'status' => 'active']);
		$squareScreen = Screen::create(['venue_id' => $venue->id, 'code' => 'SCR-SQ-01', 'name' => 'Square Kiosk', 'resolution_width' => 1080, 'resolution_height' => 1080, 'orientation' => 'square', 'status' => 'active']);
		$ribbonScreen = Screen::create(['venue_id' => $venue->id, 'code' => 'SCR-RB-01', 'name' => 'Ribbon Banner', 'resolution_width' => 3840, 'resolution_height' => 600, 'orientation' => 'ribbon', 'status' => 'active']);
		$squareCr = Creative::create(['code' => 'CR-SQ-01', 'name' => 'Square Ad', 'type' => 'image', 'media_url' => 'https://cdn.example.com/sq.jpg', 'width' => 1080, 'height' => 1080, 'status' => 'approved']);
		$ribbonCr = Creative::create(['code' => 'CR-RB-01', 'name' => 'Ribbon Ad', 'type' => 'image', 'media_url' => 'https://cdn.example.com/rb.jpg', 'width' => 3840, 'height' => 600, 'status' => 'approved']);

		$this->postJson('/admin/api/delivery/line-item', [
			'campaign_id' => $campaign->id,
			'name' => 'Square Line Item',
			'orientation' => 'square',
			'start_date' => '2026-02-01',
			'end_date' => '2026-02-28',
			'screen_ids' => [$squareScreen->id],
			'creative_ids' => [$squareCr->id],
		])->assertStatus(201)->assertJsonPath('data.orientation', 'square');

		$this->postJson('/admin/api/delivery/line-item', [
			'campaign_id' => $campaign->id,
			'name' => 'Ribbon Line Item',
			'orientation' => 'ribbon',
			'start_date' => '2026-02-01',
			'end_date' => '2026-02-28',
			'screen_ids' => [$ribbonScreen->id],
			'creative_ids' => [$ribbonCr->id],
		])->assertStatus(201)->assertJsonPath('data.orientation', 'ribbon');
	}

	public function test_non_admin_cannot_access_or_attach_other_users_line_items_and_campaigns(): void
	{
		$role = Role::create(['name' => 'advertiser_test', 'display_name' => 'Advertiser Test', 'level' => 10]);
		$perms = collect(['delivery.view', 'delivery.create', 'delivery.edit', 'delivery.delete'])->map(
			fn ($name) => Permission::firstOrCreate(['name' => $name], ['module' => 'delivery', 'display_name' => $name]),
		);
		$role->permissions()->sync($perms->pluck('id')->all());

		$ownerA = User::create(['name' => 'Owner A', 'email' => 'ownera@test.local', 'password' => bcrypt('secret'), 'role_id' => $role->id, 'permission_type' => User::PERMISSION_TYPE_ROLE, 'status' => 'active']);
		$ownerB = User::create(['name' => 'Owner B', 'email' => 'ownerb@test.local', 'password' => bcrypt('secret'), 'role_id' => $role->id, 'permission_type' => User::PERMISSION_TYPE_ROLE, 'status' => 'active']);

		$campA = Campaign::create(['user_id' => $ownerA->id, 'code' => 'CMP-OWN-A', 'name' => 'Camp A', 'start_date' => '2026-01-01', 'end_date' => '2026-12-31', 'status' => 'active']);
		$liA = LineItem::create(['campaign_id' => $campA->id, 'code' => 'LI-OWN-A', 'name' => 'Item A', 'start_date' => '2026-02-01', 'end_date' => '2026-02-28', 'status' => 'active']);

		$this->actingAs($ownerB, 'web');

		$this->getJson('/admin/api/delivery/line-item')->assertStatus(200)->assertJsonCount(0, 'data');
		$this->getJson("/admin/api/delivery/line-item/{$liA->id}")->assertStatus(404);
		$this->putJson("/admin/api/delivery/line-item/{$liA->id}", ['name' => 'Hijacked'])->assertStatus(404);
		$this->deleteJson("/admin/api/delivery/line-item/{$liA->id}")->assertStatus(404);

		$this->postJson('/admin/api/delivery/line-item', [
			'campaign_id' => $campA->id,
			'name' => 'Foreign Campaign Item',
			'start_date' => '2026-02-01',
			'end_date' => '2026-02-28',
		])->assertStatus(422)->assertJsonValidationErrors(['campaign_id']);
	}

	public function test_rejects_soft_deleted_references_and_rejected_creatives_on_line_item(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create(['code' => 'CMP-DEL-REF', 'name' => 'Active Camp', 'start_date' => '2026-01-01', 'end_date' => '2026-12-31', 'status' => 'active']);
		$deletedCamp = Campaign::create(['code' => 'CMP-SOFT', 'name' => 'Deleted Camp', 'start_date' => '2026-01-01', 'end_date' => '2026-12-31', 'status' => 'draft']);
		$deletedCamp->delete();

		$rejectedCr = Creative::create(['code' => 'CR-REJ-1', 'name' => 'Rejected Ad', 'type' => 'image', 'media_url' => 'https://cdn.example.com/r.jpg', 'width' => 1920, 'height' => 1080, 'status' => 'rejected']);

		$this->postJson('/admin/api/delivery/line-item', [
			'campaign_id' => $deletedCamp->id,
			'name' => 'Deleted Camp Item',
			'start_date' => '2026-02-01',
			'end_date' => '2026-02-28',
		])->assertStatus(422)->assertJsonValidationErrors(['campaign_id']);

		$this->postJson('/admin/api/delivery/line-item', [
			'campaign_id' => $campaign->id,
			'name' => 'Rejected Cr Item',
			'orientation' => 'landscape',
			'start_date' => '2026-02-01',
			'end_date' => '2026-02-28',
			'creative_ids' => [$rejectedCr->id],
		])->assertStatus(422)->assertJsonValidationErrors(['creatives']);
	}

	public function test_batch_create_line_items_validates_constraints_atomically(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create(['code' => 'CMP-BVAL', 'name' => 'Batch Val Camp', 'start_date' => '2026-03-01', 'end_date' => '2026-03-31', 'status' => 'active']);

		$this->postJson('/admin/api/delivery/line-item/batch', [
			'items' => [
				['campaign_id' => $campaign->id, 'name' => 'Valid Batch Item', 'start_date' => '2026-03-01', 'end_date' => '2026-03-15'],
				['campaign_id' => $campaign->id, 'name' => 'Out Of Bounds Item', 'start_date' => '2026-03-01', 'end_date' => '2026-04-05'],
			],
		])->assertStatus(422)->assertJsonValidationErrors(['items.1.end_date']);

		$this->assertDatabaseMissing('line_items', ['name' => 'Valid Batch Item']);
	}

	public function test_delete_campaign_blocks_active_line_items_and_cascades_paused_ones(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create(['code' => 'CMP-GUARD', 'name' => 'Guarded Camp', 'start_date' => '2026-01-01', 'end_date' => '2026-12-31', 'status' => 'active']);
		$lineItem = LineItem::create(['campaign_id' => $campaign->id, 'code' => 'LI-GUARD', 'name' => 'Active LI', 'start_date' => '2026-02-01', 'end_date' => '2026-02-28', 'status' => 'active']);

		$this->deleteJson("/admin/api/delivery/campaign/{$campaign->id}")
			->assertStatus(422)
			->assertJsonValidationErrors(['campaign']);

		$lineItem->update(['status' => 'paused']);
		$this->deleteJson("/admin/api/delivery/campaign/{$campaign->id}")->assertStatus(200);
		$this->assertSoftDeleted('campaigns', ['id' => $campaign->id]);
		$this->assertSoftDeleted('line_items', ['id' => $lineItem->id]);
	}

	public function test_partial_date_updates_enforce_order_and_campaign_bounds(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create(['code' => 'CMP-PART', 'name' => 'Partial Camp', 'start_date' => '2026-05-01', 'end_date' => '2026-05-31', 'status' => 'active']);
		$lineItem = LineItem::create(['campaign_id' => $campaign->id, 'code' => 'LI-PART', 'name' => 'Partial LI', 'start_date' => '2026-05-10', 'end_date' => '2026-05-20', 'status' => 'active']);

		$this->putJson("/admin/api/delivery/campaign/{$campaign->id}", ['end_date' => '2026-04-15'])
			->assertStatus(422)
			->assertJsonValidationErrors(['end_date']);

		$this->putJson("/admin/api/delivery/campaign/{$campaign->id}", ['end_date' => '2026-05-15'])
			->assertStatus(422)
			->assertJsonValidationErrors(['end_date']);

		$this->putJson("/admin/api/delivery/line-item/{$lineItem->id}", ['end_date' => '2026-05-05'])
			->assertStatus(422)
			->assertJsonValidationErrors(['end_date']);
	}

	public function test_playlist_preview_returns_404_for_missing_screen_and_empty_for_inactive_screen(): void
	{
		$this->authenticateAsSuperAdmin();

		$this->getJson('/admin/api/delivery/playlist/preview?screen_id=999999')->assertStatus(404);

		$venue = Venue::create(['code' => 'VN-INACT', 'name' => 'Inactive Screen Venue', 'status' => 'active']);
		$screen = Screen::create(['venue_id' => $venue->id, 'code' => 'SCR-INACT', 'name' => 'Maintenance Screen', 'resolution_width' => 1920, 'resolution_height' => 1080, 'orientation' => 'landscape', 'status' => 'inactive']);
		$campaign = Campaign::create(['code' => 'CMP-INACT', 'name' => 'Active Camp', 'start_date' => now()->subDay()->toDateString(), 'end_date' => now()->addDays(5)->toDateString(), 'status' => 'active']);
		$cr = Creative::create(['code' => 'CR-INACT', 'name' => 'Ad', 'type' => 'image', 'media_url' => 'https://cdn.example.com/ad.jpg', 'width' => 1920, 'height' => 1080, 'status' => 'approved']);
		$li = LineItem::create(['campaign_id' => $campaign->id, 'code' => 'LI-INACT', 'name' => 'LI', 'orientation' => 'landscape', 'start_date' => now()->subDay()->toDateString(), 'end_date' => now()->addDays(5)->toDateString(), 'status' => 'active']);
		$li->screens()->sync([$screen->id]);
		$li->creatives()->sync([$cr->id => ['weight' => 1, 'status' => 'active']]);

		$this->getJson("/admin/api/delivery/playlist/preview?screen_id={$screen->id}")
			->assertStatus(200)
			->assertJsonPath('data.slots_count', 0);
	}
}
