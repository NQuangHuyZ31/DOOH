<?php

namespace Tests\Feature\Venue;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Core\Support\HmacKeyUtil;
use Modules\Venue\Models\Screen;
use Modules\Venue\Models\Venue;
use Tests\TestCase;

class ScreenApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('migrate');
    }

    public function test_list_screens_returns_paginated_json(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create([
            'code' => 'SGN-LM81',
            'name' => 'Landmark 81',
            'status' => 'active',
        ]);

        Screen::create([
            'venue_id' => $venue->id,
            'code' => 'SCR-SGN-LM81-01',
            'name' => 'LED Facade East',
            'resolution_width' => 1920,
            'resolution_height' => 1080,
            'orientation' => 'landscape',
            'status' => 'active',
        ]);

        $response = $this->getJson('/admin/api/venue/screen');

        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonCount(1, 'data')
                 ->assertJsonPath('data.0.code', 'SCR-SGN-LM81-01');
    }

    public function test_create_screen_success(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create([
            'code' => 'HAN-NOIBAI',
            'name' => 'Noi Bai Airport',
            'status' => 'active',
        ]);

        $payload = [
            'venue_id' => $venue->id,
            'name' => 'Gate 15 Totem Display',
            'screen_type' => 'indoor_led',
            'resolution_width' => 1080,
            'resolution_height' => 1920,
            'status' => 'active',
        ];

        $response = $this->postJson('/admin/api/venue/screen', $payload);

        $response->assertStatus(201)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonPath('data.orientation', 'portrait')
                 ->assertJsonPath('data.aspect_ratio', '9:16');

        $this->assertDatabaseHas('screens', [
            'venue_id' => $venue->id,
            'name' => 'Gate 15 Totem Display',
            'orientation' => 'portrait',
        ]);

        // Code was auto-generated
        $code = $response->json('data.code');
        $this->assertNotEmpty($code);
        $this->assertStringStartsWith('SCR-HAN-NOIBAI', $code);

        // Secret key was auto-generated via HMAC-SHA256
        $secretKey = $response->json('data.secret_key');
        $this->assertNotEmpty($secretKey);
        $this->assertSame(64, strlen($secretKey));
        $this->assertTrue(ctype_xdigit($secretKey));
        $this->assertTrue(HmacKeyUtil::verifyScopedKey($secretKey, 'screen', $code, config('venue.screen_master_secret')));
    }

    public function test_show_screen_success(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create([
            'code' => 'SGN-VCDK',
            'name' => 'Vincom Dong Khoi',
            'status' => 'active',
        ]);

        $screen = Screen::create([
            'venue_id' => $venue->id,
            'code' => 'SCR-SGN-VCDK-01',
            'name' => 'Main Door Hanging LED',
            'resolution_width' => 1920,
            'resolution_height' => 1080,
            'status' => 'active',
        ]);

        $response = $this->getJson("/admin/api/venue/screen/{$screen->id}");

        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonPath('data.code', 'SCR-SGN-VCDK-01');
    }

    public function test_update_screen_success(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create([
            'code' => 'HAN-LOTTE',
            'name' => 'Lotte Center',
            'status' => 'active',
        ]);

        $screen = Screen::create([
            'venue_id' => $venue->id,
            'code' => 'SCR-HAN-LT-01',
            'name' => 'Observation Deck LCD',
            'resolution_width' => 1920,
            'resolution_height' => 1080,
            'status' => 'active',
        ]);

        $response = $this->putJson("/admin/api/venue/screen/{$screen->id}", [
            'name' => 'Sky Deck Premium 4K LED',
            'resolution_width' => 3840,
            'resolution_height' => 2160,
        ]);

        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success');

        $this->assertDatabaseHas('screens', [
            'id' => $screen->id,
            'name' => 'Sky Deck Premium 4K LED',
            'resolution_width' => 3840,
            'resolution_height' => 2160,
        ]);
    }

    public function test_update_screen_single_dimension_preserves_existing_dimension(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create([
            'code' => 'HAN-PORTRAIT',
            'name' => 'Portrait Venue',
            'status' => 'active',
        ]);

        $screen = Screen::create([
            'venue_id' => $venue->id,
            'code' => 'SCR-HAN-PORT-01',
            'name' => 'Portrait Screen',
            'resolution_width' => 1080,
            'resolution_height' => 1920,
            'orientation' => 'portrait',
            'aspect_ratio' => '9:16',
            'status' => 'active',
        ]);

        $response = $this->putJson("/admin/api/venue/screen/{$screen->id}", [
            'resolution_width' => 1200,
        ]);

        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success');

        $this->assertDatabaseHas('screens', [
            'id' => $screen->id,
            'resolution_width' => 1200,
            'resolution_height' => 1920,
            'orientation' => 'portrait',
        ]);
    }

    public function test_delete_screen_soft_deletes(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create([
            'code' => 'SGN-TEST',
            'name' => 'Test Venue',
            'status' => 'active',
        ]);

        $screen = Screen::create([
            'venue_id' => $venue->id,
            'code' => 'SCR-DEL-01',
            'name' => 'Screen to Delete',
            'resolution_width' => 1920,
            'resolution_height' => 1080,
            'status' => 'active',
        ]);

        $response = $this->deleteJson("/admin/api/venue/screen/{$screen->id}");

        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success');

        $this->assertSoftDeleted('screens', ['id' => $screen->id]);
    }

    public function test_regenerate_secret_key(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create([
            'code' => 'SGN-SEC',
            'name' => 'Security Test Venue',
            'status' => 'active',
        ]);

        $screen = Screen::create([
            'venue_id' => $venue->id,
            'code' => 'SCR-SEC-01',
            'name' => 'Security Screen',
            'secret_key' => 'old_secret_key_123',
            'status' => 'active',
        ]);

        $response = $this->postJson("/admin/api/venue/screen/{$screen->id}/regenerate-key");

        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success');

        $newKey = $response->json('data.secret_key');
        $this->assertNotEmpty($newKey);
        $this->assertSame(64, strlen($newKey));
        $this->assertTrue(ctype_xdigit($newKey));
        $this->assertNotEquals('old_secret_key_123', $newKey);
        $this->assertTrue(HmacKeyUtil::verifyScopedKey($newKey, 'screen', $screen->code, config('venue.screen_master_secret')));
    }

    public function test_create_screen_square_orientation_success(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create(['code' => 'SGN-SQR', 'name' => 'Square Venue', 'status' => 'active']);
        $payload = [
            'venue_id' => $venue->id,
            'name' => 'Atrium Square Pillar',
            'screen_type' => 'indoor_led',
            'resolution_width' => 1080,
            'resolution_height' => 1080,
            'status' => 'active',
        ];

        $response = $this->postJson('/admin/api/venue/screen', $payload);
        $response->assertStatus(201)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonPath('data.orientation', 'square')
                 ->assertJsonPath('data.aspect_ratio', '1:1');

        $this->assertDatabaseHas('screens', [
            'venue_id' => $venue->id,
            'name' => 'Atrium Square Pillar',
            'orientation' => 'square',
        ]);
    }

    public function test_create_screen_ribbon_orientation_success(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create(['code' => 'SGN-RBN', 'name' => 'Ribbon Venue', 'status' => 'active']);
        $payload = [
            'venue_id' => $venue->id,
            'name' => 'Storefront Header Ribbon',
            'screen_type' => 'outdoor_led',
            'resolution_width' => 3840,
            'resolution_height' => 600,
            'status' => 'active',
        ];

        $response = $this->postJson('/admin/api/venue/screen', $payload);
        $response->assertStatus(201)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonPath('data.orientation', 'ribbon');

        $this->assertDatabaseHas('screens', [
            'venue_id' => $venue->id,
            'name' => 'Storefront Header Ribbon',
            'orientation' => 'ribbon',
        ]);
    }

    public function test_create_screen_after_soft_delete_avoids_duplicate_code_collision(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create(['code' => 'SGN-SOFTDEL', 'name' => 'Soft Delete Venue', 'status' => 'active']);
        $first = Screen::create(['venue_id' => $venue->id, 'code' => 'SCR-SGN-SOFTDEL-01', 'name' => 'Old Screen', 'status' => 'active']);
        $first->delete();

        $response = $this->postJson('/admin/api/venue/screen', [
            'venue_id' => $venue->id,
            'name' => 'Replacement Screen',
            'resolution_width' => 1920,
            'resolution_height' => 1080,
            'status' => 'active',
        ]);

        $response->assertStatus(201)->assertJsonPath('data.code', 'SCR-SGN-SOFTDEL-02');
    }

    public function test_create_venue_and_screen_with_very_long_name_stay_within_64_chars(): void
    {
        $this->authenticateAsSuperAdmin();

        $venueRes = $this->postJson('/admin/api/venue', [
            'name' => 'Trung Tam Thuong Mai Vincom Mega Mall Grand Park Quan 9 Thanh Pho Thu Duc Ho Chi Minh',
            'city_province' => 'Ho Chi Minh',
            'status' => 'active',
        ]);

        $venueRes->assertStatus(201);
        $venueCode = $venueRes->json('data.code');
        $venueId = $venueRes->json('data.id');
        $this->assertLessThanOrEqual(52, strlen($venueCode));

        $screenRes = $this->postJson('/admin/api/venue/screen', [
            'venue_id' => $venueId,
            'name' => 'Main Facade LED',
            'resolution_width' => 1920,
            'resolution_height' => 1080,
            'status' => 'active',
        ]);

        $screenRes->assertStatus(201);
        $this->assertLessThanOrEqual(64, strlen($screenRes->json('data.code')));
    }

	public function test_create_screen_rejects_slot_duration_exceeding_loop_duration(): void
	{
		$this->authenticateAsSuperAdmin();
		$venue = Venue::create(['code' => 'VN-LOOP-VAL', 'name' => 'Loop Test Venue', 'status' => 'active']);

		$this->postJson('/admin/api/venue/screen', [
			'venue_id' => $venue->id,
			'name' => 'Bad Slot Screen',
			'resolution_width' => 1920,
			'resolution_height' => 1080,
			'loop_duration_seconds' => 30,
			'default_slot_seconds' => 60,
		])->assertStatus(422)->assertJsonValidationErrors(['default_slot_seconds']);
	}

	public function test_delete_screen_blocked_when_targeted_by_active_line_item_and_allowed_when_paused(): void
	{
		$this->authenticateAsSuperAdmin();

		$venue = Venue::create(['code' => 'VN-SCR-GUARD', 'name' => 'Screen Guard Venue', 'status' => 'active']);
		$screen = Screen::create(['venue_id' => $venue->id, 'code' => 'SCR-LI-GUARD', 'name' => 'Protected Screen', 'resolution_width' => 1920, 'resolution_height' => 1080, 'orientation' => 'landscape', 'status' => 'active']);
		$campaign = \Modules\Delivery\Models\Campaign::create(['code' => 'CMP-SCR-GUARD', 'name' => 'Guard Campaign', 'start_date' => '2026-01-01', 'end_date' => '2026-12-31', 'status' => 'active']);
		$lineItem = \Modules\Delivery\Models\LineItem::create(['campaign_id' => $campaign->id, 'code' => 'LI-SCR-GUARD', 'name' => 'Guard LI', 'start_date' => '2026-01-01', 'end_date' => '2026-12-31', 'status' => 'active']);
		$lineItem->screens()->attach($screen->id);

		$this->getJson('/admin/api/venue/screen?search=SCR-LI-GUARD')
			->assertStatus(200)
			->assertJsonPath('data.0.active_line_items_count', 1);

		$this->deleteJson("/admin/api/venue/screen/{$screen->id}")
			->assertStatus(422)
			->assertJsonPath('status', 'error');

		$lineItem->update(['status' => 'paused']);

		$this->deleteJson("/admin/api/venue/screen/{$screen->id}")
			->assertStatus(200)
			->assertJsonPath('status', 'success');
	}

	public function test_dynamic_route_blocks_internal_controllers(): void
	{
		$this->authenticateAsSuperAdmin();

		$this->getJson('/admin/api/venue/internal-screen/list-by-vendor')
			->assertStatus(404)
			->assertJsonPath('status', 'error');
	}

	public function test_regenerate_key_rejects_get_and_requires_venue_edit_and_hides_secret_for_viewer(): void
	{
		$this->authenticateAsSuperAdmin();

		$venue = Venue::create(['code' => 'VN-RBAC-KEY', 'name' => 'Key RBAC Venue', 'status' => 'active']);
		$screen = Screen::create(['venue_id' => $venue->id, 'code' => 'SCR-RBAC-KEY-01', 'name' => 'Key RBAC Screen', 'secret_key' => str_repeat('a', 64), 'status' => 'active']);

		$this->getJson("/admin/api/venue/screen/{$screen->id}/regenerate-key")->assertStatus(405);

		$role = \Modules\User\Models\Role::firstOrCreate(['name' => 'venue_viewer'], ['display_name' => 'Venue Viewer']);
		$viewPerm = \Modules\User\Models\Permission::firstOrCreate(['name' => 'venue.view'], ['display_name' => 'View Venues', 'module' => 'venue', 'action' => 'view']);
		$role->permissions()->sync([$viewPerm->id]);

		$viewer = \Modules\User\Models\User::create([
			'name' => 'Viewer User',
			'email' => 'venue.viewer@dooh.media',
			'password' => \Illuminate\Support\Facades\Hash::make('password123'),
			'role_id' => $role->id,
			'permission_type' => \Modules\User\Models\User::PERMISSION_TYPE_ROLE,
		]);
		\Laravel\Sanctum\Sanctum::actingAs($viewer);

		$this->postJson("/admin/api/venue/screen/{$screen->id}/regenerate-key")->assertStatus(403);
		$this->getJson('/admin/api/venue/screen')->assertStatus(200)->assertJsonMissingPath('data.0.secret_key');
	}

	public function test_media_owner_cannot_create_or_reassign_screen_into_another_owners_venue(): void
	{
		$role = \Modules\User\Models\Role::firstOrCreate(['name' => 'media_owner'], ['display_name' => 'Media Owner']);
		$perms = collect(['venue.view', 'venue.create', 'venue.edit'])->map(fn ($name) => \Modules\User\Models\Permission::firstOrCreate(['name' => $name], ['display_name' => $name, 'module' => 'venue', 'action' => explode('.', $name)[1]])->id)->all();
		$role->permissions()->syncWithoutDetaching($perms);

		$ownerA = \Modules\User\Models\User::create(['name' => 'Owner A', 'email' => 'scr.owner.a@dooh.media', 'password' => \Illuminate\Support\Facades\Hash::make('password123'), 'role_id' => $role->id, 'permission_type' => \Modules\User\Models\User::PERMISSION_TYPE_ROLE]);
		$ownerB = \Modules\User\Models\User::create(['name' => 'Owner B', 'email' => 'scr.owner.b@dooh.media', 'password' => \Illuminate\Support\Facades\Hash::make('password123'), 'role_id' => $role->id, 'permission_type' => \Modules\User\Models\User::PERMISSION_TYPE_ROLE]);

		$venueA = Venue::create(['code' => 'VN-OWN-A', 'name' => 'Venue A', 'media_owner_id' => $ownerA->id, 'status' => 'active']);
		$venueB = Venue::create(['code' => 'VN-OWN-B', 'name' => 'Venue B', 'media_owner_id' => $ownerB->id, 'status' => 'active']);
		$screenA = Screen::create(['venue_id' => $venueA->id, 'code' => 'SCR-OWN-A-01', 'name' => 'Screen A', 'status' => 'active']);

		\Laravel\Sanctum\Sanctum::actingAs($ownerA);

		$this->postJson('/admin/api/venue/screen', ['venue_id' => $venueB->id, 'name' => 'Hijacked Screen', 'resolution_width' => 1920, 'resolution_height' => 1080])
			->assertStatus(422)
			->assertJsonValidationErrors(['venue_id']);

		$this->putJson("/admin/api/venue/screen/{$screenA->id}", ['venue_id' => $venueB->id])
			->assertStatus(422)
			->assertJsonValidationErrors(['venue_id']);
	}
}
