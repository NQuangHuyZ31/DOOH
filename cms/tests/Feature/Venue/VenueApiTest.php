<?php

namespace Tests\Feature\Venue;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Venue\Models\Venue;
use Tests\TestCase;

class VenueApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('migrate');
    }

    public function test_unauthenticated_request_is_rejected_with_401(): void
    {
        $response = $this->getJson('/admin/api/venue');
        $response->assertStatus(401)
                 ->assertJsonPath('status', 'error')
                 ->assertJsonPath('message', 'Unauthenticated.');
    }

    public function test_list_venues_returns_paginated_json(): void
    {
        $this->authenticateAsSuperAdmin();

        Venue::create([
            'code' => 'SGN-LM81',
            'name' => 'Landmark 81',
            'venue_type' => 'shopping_mall',
            'city_province' => 'Ho Chi Minh City',
            'status' => 'active',
        ]);

        $response = $this->getJson('/admin/api/venue');

        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonCount(1, 'data')
                 ->assertJsonPath('data.0.code', 'SGN-LM81')
                 ->assertJsonStructure([
                     'status',
                     'message',
                     'data',
                     'pagination' => [
                         'current_page',
                         'last_page',
                         'per_page',
                         'total',
                     ],
                 ]);
    }

    public function test_create_venue_success(): void
    {
        $this->authenticateAsSuperAdmin();

        $payload = [
            'code' => 'HAN-NOIBAI-T2',
            'name' => 'Noi Bai Terminal 2',
            'venue_type' => 'airport',
            'city_province' => 'Hanoi',
            'district' => 'Soc Son',
            'daily_traffic' => 60000,
            'status' => 'active',
        ];

        $response = $this->postJson('/admin/api/venue', $payload);

        $response->assertStatus(201)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonPath('data.code', 'HAN-NOIBAI-T2')
                 ->assertJsonPath('data.name', 'Noi Bai Terminal 2');

        $this->assertDatabaseHas('venues', [
            'code' => 'HAN-NOIBAI-T2',
            'name' => 'Noi Bai Terminal 2',
        ]);
    }

    public function test_create_venue_with_auto_generated_code(): void
    {
        $this->authenticateAsSuperAdmin();

        $payload = [
            'name' => 'Vincom Mega Mall',
            'city_province' => 'Ho Chi Minh City',
            'venue_type' => 'shopping_mall',
        ];

        $response = $this->postJson('/admin/api/venue', $payload);

        $response->assertStatus(201);
        $code = $response->json('data.code');
        $this->assertNotEmpty($code);
        $this->assertStringStartsWith('SGN-', $code);
    }

    public function test_show_venue_success(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create([
            'code' => 'SGN-VCDK',
            'name' => 'Vincom Dong Khoi',
            'city_province' => 'Ho Chi Minh City',
            'status' => 'active',
        ]);

        $response = $this->getJson("/admin/api/venue/{$venue->id}");

        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonPath('data.code', 'SGN-VCDK');
    }

    public function test_update_venue_success(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create([
            'code' => 'HAN-KEANGNAM',
            'name' => 'Keangnam 72',
            'city_province' => 'Hanoi',
            'status' => 'active',
        ]);

        $response = $this->putJson("/admin/api/venue/{$venue->id}", [
            'code' => 'HAN-KEANGNAM',
            'name' => 'Keangnam Landmark 72 Tower',
            'daily_traffic' => 45000,
        ]);

        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success');

        $this->assertDatabaseHas('venues', [
            'id' => $venue->id,
            'code' => 'HAN-KEANGNAM',
            'name' => 'Keangnam Landmark 72 Tower',
            'daily_traffic' => 45000,
        ]);
    }

    public function test_update_venue_fails_when_code_belongs_to_another_venue(): void
    {
        $this->authenticateAsSuperAdmin();

        Venue::create([
            'code' => 'EXISTING-CODE',
            'name' => 'Other Venue',
            'status' => 'active',
        ]);

        $venue = Venue::create([
            'code' => 'HAN-MY-VENUE',
            'name' => 'My Venue',
            'status' => 'active',
        ]);

        $response = $this->putJson("/admin/api/venue/{$venue->id}", [
            'code' => 'EXISTING-CODE',
            'name' => 'Renamed Venue',
        ]);

        $response->assertStatus(422)
                 ->assertJsonValidationErrors(['code']);
    }

    public function test_delete_venue_soft_deletes(): void
    {
        $this->authenticateAsSuperAdmin();

        $venue = Venue::create([
            'code' => 'SGN-BITEXCO',
            'name' => 'Bitexco Financial Tower',
            'status' => 'active',
        ]);

        $response = $this->deleteJson("/admin/api/venue/{$venue->id}");

        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success');

        $this->assertSoftDeleted('venues', ['id' => $venue->id]);
    }

    public function test_generate_code_endpoint(): void
    {
        $this->authenticateAsSuperAdmin();

        $response = $this->getJson('/admin/api/venue/generate-code?city_province=Hanoi&name=Lotte+Center');

        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonPath('data.code', 'HAN-LOTTE-CENTER');
    }

    public function test_media_owner_can_only_see_their_own_venues(): void
    {
        $role = \Modules\User\Models\Role::firstOrCreate(
            ['name' => 'media_owner'],
            ['display_name' => 'Media Owner']
        );

        $perm = \Modules\User\Models\Permission::firstOrCreate(
            ['name' => 'venue.view'],
            ['display_name' => 'View Venues', 'module' => 'venue', 'action' => 'view']
        );
        $role->permissions()->syncWithoutDetaching([$perm->id]);

        $ownerA = \Modules\User\Models\User::create([
            'name' => 'Media Owner A',
            'email' => 'owner.a@dooh.media',
            'password' => \Illuminate\Support\Facades\Hash::make('password123'),
            'role_id' => $role->id,
            'permission_type' => \Modules\User\Models\User::PERMISSION_TYPE_ROLE,
        ]);

        $ownerB = \Modules\User\Models\User::create([
            'name' => 'Media Owner B',
            'email' => 'owner.b@dooh.media',
            'password' => \Illuminate\Support\Facades\Hash::make('password123'),
            'role_id' => $role->id,
            'permission_type' => \Modules\User\Models\User::PERMISSION_TYPE_ROLE,
        ]);

        Venue::create([
            'code' => 'SGN-OWNER-A',
            'name' => 'Venue Owner A',
            'media_owner_id' => $ownerA->id,
            'status' => 'active',
        ]);

        Venue::create([
            'code' => 'HAN-OWNER-B',
            'name' => 'Venue Owner B',
            'media_owner_id' => $ownerB->id,
            'status' => 'active',
        ]);

        \Laravel\Sanctum\Sanctum::actingAs($ownerA);

        $response = $this->getJson('/admin/api/venue');
        $response->assertStatus(200)
                 ->assertJsonPath('status', 'success')
                 ->assertJsonCount(1, 'data')
                 ->assertJsonPath('data.0.code', 'SGN-OWNER-A');
    }

	public function test_venue_daily_traffic_remains_null_when_omitted_or_cleared(): void
	{
		$this->authenticateAsSuperAdmin();

		$createRes = $this->postJson('/admin/api/venue', [
			'code' => 'SGN-NULL-TRAFFIC',
			'name' => 'No Traffic Data Venue',
			'status' => 'active',
		]);

		$createRes->assertStatus(201)->assertJsonPath('data.daily_traffic', null);
		$venueId = $createRes->json('data.id');
		$this->assertDatabaseHas('venues', ['id' => $venueId, 'daily_traffic' => null]);

		$this->putJson("/admin/api/venue/{$venueId}", ['code' => 'SGN-NULL-TRAFFIC', 'name' => 'No Traffic Data Venue', 'daily_traffic' => 50000])->assertStatus(200);

		$clearRes = $this->putJson("/admin/api/venue/{$venueId}", ['code' => 'SGN-NULL-TRAFFIC', 'name' => 'No Traffic Data Venue', 'daily_traffic' => null]);
		$clearRes->assertStatus(200)->assertJsonPath('data.daily_traffic', null);
		$this->assertDatabaseHas('venues', ['id' => $venueId, 'daily_traffic' => null]);
	}

	public function test_delete_venue_blocked_while_screens_exist(): void
	{
		$this->authenticateAsSuperAdmin();

		$venue = Venue::create(['code' => 'SGN-HAS-SCR', 'name' => 'Venue With Screen', 'status' => 'active']);
		$screen = \Modules\Venue\Models\Screen::create([
			'venue_id' => $venue->id,
			'code' => 'SCR-GUARD-01',
			'name' => 'Lobby LED',
			'resolution_width' => 1920,
			'resolution_height' => 1080,
			'orientation' => 'landscape',
			'status' => 'active',
		]);

		$this->deleteJson("/admin/api/venue/{$venue->id}")
			->assertStatus(422)
			->assertJsonPath('status', 'error');

		$screen->delete();

		$this->deleteJson("/admin/api/venue/{$venue->id}")
			->assertStatus(200)
			->assertJsonPath('status', 'success');
	}

	public function test_media_owner_cannot_forge_or_transfer_media_owner_id(): void
	{
		$role = \Modules\User\Models\Role::firstOrCreate(['name' => 'media_owner'], ['display_name' => 'Media Owner']);
		$perms = collect(['venue.view', 'venue.create', 'venue.edit'])->map(fn ($name) => \Modules\User\Models\Permission::firstOrCreate(['name' => $name], ['display_name' => $name, 'module' => 'venue', 'action' => explode('.', $name)[1]])->id)->all();
		$role->permissions()->syncWithoutDetaching($perms);

		$ownerA = \Modules\User\Models\User::create(['name' => 'Owner A', 'email' => 'vn.owner.a@dooh.media', 'password' => \Illuminate\Support\Facades\Hash::make('password123'), 'role_id' => $role->id, 'permission_type' => \Modules\User\Models\User::PERMISSION_TYPE_ROLE]);
		$ownerB = \Modules\User\Models\User::create(['name' => 'Owner B', 'email' => 'vn.owner.b@dooh.media', 'password' => \Illuminate\Support\Facades\Hash::make('password123'), 'role_id' => $role->id, 'permission_type' => \Modules\User\Models\User::PERMISSION_TYPE_ROLE]);

		\Laravel\Sanctum\Sanctum::actingAs($ownerA);

		$createRes = $this->postJson('/admin/api/venue', [
			'code' => 'VN-FORGE-01',
			'name' => 'Forged Owner Venue',
			'media_owner_id' => $ownerB->id,
			'status' => 'active',
		]);
		$createRes->assertStatus(201)->assertJsonPath('data.media_owner_id', $ownerA->id);

		$venueId = $createRes->json('data.id');
		$this->putJson("/admin/api/venue/{$venueId}", [
			'code' => 'VN-FORGE-01',
			'name' => 'Transferred Owner Venue',
			'media_owner_id' => $ownerB->id,
		])->assertStatus(200)->assertJsonPath('data.media_owner_id', $ownerA->id);
	}
}
