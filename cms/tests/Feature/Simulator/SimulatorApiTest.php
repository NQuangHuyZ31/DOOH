<?php

namespace Tests\Feature\Simulator;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Simulator\Models\SimulatorScreen;
use Modules\User\Models\Permission;
use Modules\User\Models\Role;
use Modules\User\Models\User;
use Tests\TestCase;

class SimulatorApiTest extends TestCase
{
	use RefreshDatabase;

	protected function setUp(): void
	{
		parent::setUp();
		$this->authenticateAsSuperAdmin();
	}

	public function test_simulator_index_returns_module_info(): void
	{
		$this->getJson('/admin/api/simulator')
			->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.module', 'Simulator');
	}

	public function test_create_local_screen_and_save_synced_credentials(): void
	{
		$createRes = $this->postJson('/admin/api/simulator/screen', [
			'name' => 'Partner Lobby LED',
			'location_name' => 'Landmark 81',
			'city' => 'Ho Chi Minh',
			'screen_type' => 'outdoor_led',
			'resolution_width' => 1920,
			'resolution_height' => 1080,
			'opening_time' => '08:00:00',
			'closing_time' => '22:00:00',
			'is_24_7' => false,
			'hardware_device_uid' => 'HW-LM81-01',
		]);

		$createRes->assertStatus(201)
			->assertJsonPath('data.sync_status', 'unsynced')
			->assertJsonPath('data.location_name', 'Landmark 81')
			->assertJsonPath('data.city', 'Ho Chi Minh')
			->assertJsonPath('data.opening_time', '08:00:00')
			->assertJsonPath('data.closing_time', '22:00:00')
			->assertJsonPath('data.is_24_7', false)
			->assertJsonMissingPath('data.venue_id')
			->assertJsonMissingPath('data.cms_screen_id');

		$simScreenId = $createRes->json('data.id');

		$syncRes = $this->postJson("/admin/api/simulator/screen/{$simScreenId}/sync", [
			'code' => 'SCR-LM81-01',
			'secret_key' => 'dsk_live_secret_01',
		]);

		$syncRes->assertStatus(200)
			->assertJsonPath('data.sync_status', 'synced')
			->assertJsonPath('data.code', 'SCR-LM81-01')
			->assertJsonPath('data.secret_key', 'dsk_live_secret_01');
	}

	public function test_batch_sync_saves_multiple_screen_credentials(): void
	{
		$id1 = $this->postJson('/admin/api/simulator/screen', [
			'name' => 'Batch LED 01',
			'location_name' => 'Vincom',
			'city' => 'Hanoi',
			'resolution_width' => 1920,
			'resolution_height' => 1080,
		])->json('data.id');

		$id2 = $this->postJson('/admin/api/simulator/screen', [
			'name' => 'Batch LED 02',
			'location_name' => 'Vincom',
			'city' => 'Hanoi',
			'resolution_width' => 1080,
			'resolution_height' => 1920,
		])->json('data.id');

		$batchRes = $this->postJson('/admin/api/simulator/screen/batch-sync', [
			'items' => [
				['id' => $id1, 'code' => 'SCR-VC-01', 'secret_key' => 'dsk_batch_01'],
				['id' => $id2, 'code' => 'SCR-VC-02', 'secret_key' => 'dsk_batch_02'],
			],
		]);

		$batchRes->assertStatus(200)
			->assertJsonCount(2, 'data')
			->assertJsonPath('data.0.code', 'SCR-VC-01')
			->assertJsonPath('data.1.code', 'SCR-VC-02');
	}

	public function test_delete_local_simulator_screen(): void
	{
		$simId = $this->postJson('/admin/api/simulator/screen', [
			'name' => 'Temp Screen',
			'location_name' => 'Lotte',
			'city' => 'Hanoi',
			'resolution_width' => 1080,
			'resolution_height' => 1920,
		])->json('data.id');

		$this->deleteJson("/admin/api/simulator/screen/{$simId}")->assertStatus(200);
		$this->getJson('/admin/api/simulator/screen')->assertJsonCount(0, 'data');
	}

	public function test_parse_vast_validates_url_parameter(): void
	{
		$this->postJson('/admin/api/simulator/parse-vast', ['url' => 'not-a-valid-url'])->assertStatus(422);
	}

	public function test_operator_with_simulator_control_can_manage_screens_and_viewer_cannot_control_or_see_secret(): void
	{
		$viewPerm = Permission::firstOrCreate(['name' => 'simulator.view'], ['module' => 'simulator', 'display_name' => 'View Simulator']);
		$ctrlPerm = Permission::firstOrCreate(['name' => 'simulator.control'], ['module' => 'simulator', 'display_name' => 'Control Simulator']);

		$opRole = Role::create(['name' => 'sim_operator_test', 'display_name' => 'Sim Operator', 'level' => 20]);
		$opRole->permissions()->sync([$viewPerm->id, $ctrlPerm->id]);
		$operator = User::create(['name' => 'Op', 'email' => 'sim-op@test.local', 'password' => bcrypt('secret'), 'role_id' => $opRole->id, 'permission_type' => User::PERMISSION_TYPE_ROLE, 'status' => 'active']);

		$viewerRole = Role::create(['name' => 'sim_viewer_test', 'display_name' => 'Sim Viewer', 'level' => 10]);
		$viewerRole->permissions()->sync([$viewPerm->id]);
		$viewer = User::create(['name' => 'Viewer', 'email' => 'sim-viewer@test.local', 'password' => bcrypt('secret'), 'role_id' => $viewerRole->id, 'permission_type' => User::PERMISSION_TYPE_ROLE, 'status' => 'active']);

		$this->actingAs($operator, 'web');
		$created = $this->postJson('/admin/api/simulator/screen', [
			'name' => 'Operator Screen',
			'location_name' => 'Mall A',
			'city' => 'HCMC',
			'resolution_width' => 1920,
			'resolution_height' => 1080,
		])->assertStatus(201);
		$screenId = $created->json('data.id');

		$this->postJson("/admin/api/simulator/screen/{$screenId}/sync", ['code' => 'SCR-OP-1', 'secret_key' => 'dsk_op_secret'])
			->assertStatus(200)
			->assertJsonPath('data.secret_key', 'dsk_op_secret');

		// Viewer owns a synced screen but lacks simulator.control -> secret_key must be hidden & mutations 403
		SimulatorScreen::create([
			'user_id' => $viewer->id,
			'name' => 'Viewer Screen',
			'location_name' => 'Mall B',
			'city' => 'HCMC',
			'resolution_width' => 1920,
			'resolution_height' => 1080,
			'sync_status' => 'synced',
			'synced_code' => 'SCR-VW-1',
			'synced_secret_key' => 'dsk_viewer_hidden_secret',
		]);

		$this->actingAs($viewer, 'web');
		$this->getJson('/admin/api/simulator/screen')
			->assertStatus(200)
			->assertJsonCount(1, 'data')
			->assertJsonPath('data.0.secret_key', null);

		$this->postJson('/admin/api/simulator/screen', ['name' => 'Blocked', 'location_name' => 'X', 'city' => 'Y', 'resolution_width' => 1920, 'resolution_height' => 1080])
			->assertStatus(403);
		$this->deleteJson("/admin/api/simulator/screen/{$screenId}")->assertStatus(403);
	}

	public function test_non_admin_cannot_access_sync_or_delete_other_users_simulator_screens(): void
	{
		$viewPerm = Permission::firstOrCreate(['name' => 'simulator.view'], ['module' => 'simulator', 'display_name' => 'View Simulator']);
		$ctrlPerm = Permission::firstOrCreate(['name' => 'simulator.control'], ['module' => 'simulator', 'display_name' => 'Control Simulator']);
		$role = Role::create(['name' => 'sim_owner_test', 'display_name' => 'Sim Owner', 'level' => 20]);
		$role->permissions()->sync([$viewPerm->id, $ctrlPerm->id]);

		$userA = User::create(['name' => 'User A', 'email' => 'sima@test.local', 'password' => bcrypt('secret'), 'role_id' => $role->id, 'permission_type' => User::PERMISSION_TYPE_ROLE, 'status' => 'active']);
		$userB = User::create(['name' => 'User B', 'email' => 'simb@test.local', 'password' => bcrypt('secret'), 'role_id' => $role->id, 'permission_type' => User::PERMISSION_TYPE_ROLE, 'status' => 'active']);

		$screenA = SimulatorScreen::create(['user_id' => $userA->id, 'name' => 'User A Screen', 'location_name' => 'Mall', 'city' => 'HCMC', 'resolution_width' => 1920, 'resolution_height' => 1080]);

		$this->actingAs($userB, 'web');
		$this->getJson('/admin/api/simulator/screen')->assertStatus(200)->assertJsonCount(0, 'data');
		$this->postJson("/admin/api/simulator/screen/{$screenA->id}/sync", ['code' => 'SCR-HIJACK', 'secret_key' => 'secret'])->assertStatus(404);
		$this->deleteJson("/admin/api/simulator/screen/{$screenA->id}")->assertStatus(404);
	}

	public function test_parse_vast_blocks_non_https_and_ssrf_internal_targets_and_sanitizes_errors(): void
	{
		$this->postJson('/admin/api/simulator/parse-vast', ['url' => 'http://ads.example.com/vast.xml'])
			->assertStatus(422)
			->assertJsonValidationErrors(['url']);

		foreach (['https://127.0.0.1/vast.xml', 'https://169.254.169.254/latest/meta-data/', 'https://localhost/vast.xml'] as $ssrfUrl) {
			$this->postJson('/admin/api/simulator/parse-vast', ['url' => $ssrfUrl])
				->assertStatus(422)
				->assertJsonPath('message', 'Unable to fetch or parse VAST XML endpoint.');
		}
	}
}
