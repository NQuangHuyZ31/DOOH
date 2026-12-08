<?php

namespace Tests\Feature\Core;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\User\Models\Role;
use Modules\User\Models\User;
use Tests\TestCase;

class RateLimitApiTest extends TestCase
{
	use RefreshDatabase;

	protected function setUp(): void
	{
		parent::setUp();
		$this->artisan('migrate');
	}

	public function test_heavy_endpoint_returns_429_with_standard_json_after_limit(): void
	{
		config(['modules.rate_limit.heavy_per_minute' => 2]);
		$this->authenticateAsSuperAdmin();

		$this->postJson('/admin/api/user/999999/reset-password')->assertStatus(404);
		$this->postJson('/admin/api/user/999999/reset-password')->assertStatus(404);

		$this->postJson('/admin/api/user/999999/reset-password')
			->assertStatus(429)
			->assertHeader('Retry-After')
			->assertJsonPath('status', 'error');
	}

	public function test_guest_requests_are_rate_limited_by_ip(): void
	{
		config(['modules.rate_limit.guest_per_minute' => 2]);

		$this->getJson('/admin/api/user')->assertStatus(401);
		$this->getJson('/admin/api/user')->assertStatus(401);
		$this->getJson('/admin/api/user')->assertStatus(429)->assertJsonPath('status', 'error');
	}

	public function test_authenticated_requests_use_separate_buckets_per_user(): void
	{
		config(['modules.rate_limit.auth_per_minute' => 2]);

		$role = Role::create(['name' => 'super_admin', 'display_name' => 'Super Admin']);
		$userA = User::create(['name' => 'User A', 'email' => 'a@example.com', 'password' => 'Password123!', 'role_id' => $role->id, 'permission_type' => User::PERMISSION_TYPE_ROLE]);
		$userB = User::create(['name' => 'User B', 'email' => 'b@example.com', 'password' => 'Password123!', 'role_id' => $role->id, 'permission_type' => User::PERMISSION_TYPE_ROLE]);

		$this->actingAs($userA, 'sanctum');
		$this->getJson('/admin/api/core/metadata')->assertStatus(200);
		$this->getJson('/admin/api/core/metadata')->assertStatus(200);
		$this->getJson('/admin/api/core/metadata')->assertStatus(429);

		$this->actingAs($userB, 'sanctum');
		$this->getJson('/admin/api/core/metadata')->assertStatus(200);
	}
}
