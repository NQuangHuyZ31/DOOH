<?php

namespace Tests\Feature\User;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\User\Models\Permission;
use Modules\User\Models\Role;
use Modules\User\Models\User;
use Tests\TestCase;

class UserApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('migrate');
    }

    public function test_unauthenticated_request_is_rejected(): void
    {
        $response = $this->getJson('/admin/api/user');
        $response->assertStatus(401);
    }

    public function test_list_users_returns_paginated_resource_structure(): void
    {
        $this->authenticateAsSuperAdmin();

        $role = Role::create([
            'name' => 'operator',
            'display_name' => 'Operator',
        ]);

        User::create([
            'name' => 'John Operator',
            'email' => 'operator@example.com',
            'password' => 'secret123',
            'role_id' => $role->id,
            'permission_type' => User::PERMISSION_TYPE_ROLE,
        ]);

        $response = $this->getJson('/admin/api/user?search=operator');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure([
                'status',
                'message',
                'data' => [
                    '*' => [
                        'id',
                        'name',
                        'email',
                        'role_id',
                        'permission_type',
                        'role',
                        'direct_permissions',
                        'created_at',
                    ],
                ],
                'pagination' => [
                    'current_page',
                    'last_page',
                    'per_page',
                    'total',
                ],
            ]);
    }

    public function test_create_user_with_role_mode(): void
    {
        $this->authenticateAsSuperAdmin();

        $role = Role::create([
            'name' => 'manager',
            'display_name' => 'Manager',
        ]);

        $payload = [
            'name' => 'Alice Manager',
            'email' => 'alice@example.com',
            'password' => 'Password123!',
            'role_id' => $role->id,
            'permission_type' => 'role',
        ];

        $response = $this->postJson('/admin/api/user', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.name', 'Alice Manager')
            ->assertJsonPath('data.permission_type', 'role')
            ->assertJsonPath('data.role.name', 'manager');

        $this->assertDatabaseHas('users', [
            'email' => 'alice@example.com',
            'role_id' => $role->id,
        ]);
    }

    public function test_create_user_with_direct_permission_mode(): void
    {
        $this->authenticateAsSuperAdmin();

        Permission::create([
            'name' => 'venue.view',
            'module' => 'venue',
            'display_name' => 'View Venues',
        ]);
        Permission::create([
            'name' => 'venue.create',
            'module' => 'venue',
            'display_name' => 'Create Venues',
        ]);

        $payload = [
            'name' => 'Direct User',
            'email' => 'direct@example.com',
            'password' => 'Password123!',
            'permission_type' => 'direct',
            'direct_permissions' => ['venue.view', 'venue.create'],
        ];

        $response = $this->postJson('/admin/api/user', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.permission_type', 'direct')
            ->assertJsonPath('data.role_id', null)
            ->assertJsonPath('data.direct_permissions.0', 'venue.view')
            ->assertJsonPath('data.direct_permissions.1', 'venue.create');
    }

    public function test_update_user_switches_to_direct_permissions(): void
    {
        $this->authenticateAsSuperAdmin();

        $role = Role::create(['name' => 'staff', 'display_name' => 'Staff']);
        Permission::create(['name' => 'creative.upload', 'module' => 'creative', 'display_name' => 'Upload Creative']);

        $user = User::create([
            'name' => 'Switch User',
            'email' => 'switch@example.com',
            'password' => 'secret123',
            'role_id' => $role->id,
            'permission_type' => User::PERMISSION_TYPE_ROLE,
        ]);

        $response = $this->putJson("/admin/api/user/{$user->id}", [
            'permission_type' => 'direct',
            'direct_permissions' => ['creative.upload'],
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.permission_type', 'direct')
            ->assertJsonPath('data.direct_permissions', ['creative.upload']);
    }

    public function test_update_user_name_preserves_existing_direct_permissions(): void
    {
        $this->authenticateAsSuperAdmin();

        $perm = Permission::create(['name' => 'venue.view', 'module' => 'venue', 'display_name' => 'View Venue']);

        $user = User::create([
            'name' => 'Direct User',
            'email' => 'direct.user@example.com',
            'password' => 'secret123',
            'permission_type' => User::PERMISSION_TYPE_DIRECT,
        ]);
        $user->directPermissions()->sync([$perm->id]);

        $response = $this->putJson("/admin/api/user/{$user->id}", [
            'name' => 'Renamed Direct User',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.name', 'Renamed Direct User')
            ->assertJsonPath('data.permission_type', 'direct')
            ->assertJsonPath('data.direct_permissions.0', 'venue.view');

        $this->assertDatabaseHas('user_permissions', [
            'user_id' => $user->id,
            'permission_id' => $perm->id,
        ]);
    }

    public function test_roles_and_permissions_endpoints(): void
    {
        $this->authenticateAsSuperAdmin();

        Permission::create(['name' => 'core.view', 'module' => 'core', 'display_name' => 'View Core']);

        $roleResponse = $this->getJson('/admin/api/user/role');
        $roleResponse->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $permResponse = $this->getJson('/admin/api/user/permission');
        $permResponse->assertStatus(200)
            ->assertJsonPath('status', 'success');
    }

    public function test_delete_user_soft_deletes(): void
    {
        $this->authenticateAsSuperAdmin();

        $user = User::create([
            'name' => 'To Delete',
            'email' => 'todelete@example.com',
            'password' => 'secret123',
            'permission_type' => User::PERMISSION_TYPE_ROLE,
        ]);

        $response = $this->deleteJson("/admin/api/user/{$user->id}");

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $this->assertSoftDeleted('users', [
            'id' => $user->id,
        ]);
    }

    public function test_create_user_with_vendor_link_and_sync(): void
    {
        $this->authenticateAsSuperAdmin();

        $vendor = \Modules\Vendor\Models\Vendor::create([
            'code' => 'VND-LINK1',
            'name' => 'Linkable Vendor',
            'contact_name' => 'Initial Name',
            'status' => 'active',
        ]);

        $role = Role::firstOrCreate(['name' => 'media_owner'], ['display_name' => 'Media Owner']);

        $payload = [
            'name' => 'New Media Owner Contact',
            'email' => 'mediaowner.contact@example.com',
            'password' => 'secret123',
            'permission_type' => User::PERMISSION_TYPE_ROLE,
            'role_id' => $role->id,
            'vendor_id' => $vendor->id,
        ];

        $response = $this->postJson('/admin/api/user', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success');

        $userId = $response->json('data.id');
        $freshVendor = $vendor->fresh();
        $this->assertSame($userId, $freshVendor->user_id);

        // Test update sync
        $this->putJson("/admin/api/user/{$userId}", [
            'name' => 'Updated Contact Name',
        ]);

        $this->assertSame('Updated Contact Name', $vendor->fresh()->contact_name);
    }

    public function test_non_super_admin_cannot_escalate_privileges_or_self_delete(): void
    {
        $superRole = Role::create(['name' => 'super_admin', 'display_name' => 'Super Admin']);
        $adminRole = Role::create(['name' => 'admin', 'display_name' => 'Admin']);
        $userPerms = collect(['user.view', 'user.create', 'user.edit', 'user.delete'])->map(
            fn (string $name) => Permission::create(['name' => $name, 'module' => 'user', 'display_name' => $name])->id
        )->all();
        Permission::create(['name' => 'report.view', 'module' => 'report', 'display_name' => 'View Reports']);
        $adminRole->permissions()->sync($userPerms);

        $superAdmin = User::create(['name' => 'Root', 'email' => 'root@example.com', 'password' => 'Password123!', 'role_id' => $superRole->id, 'permission_type' => User::PERMISSION_TYPE_ROLE]);
        $admin = User::create(['name' => 'Admin', 'email' => 'admin@example.com', 'password' => 'Password123!', 'role_id' => $adminRole->id, 'permission_type' => User::PERMISSION_TYPE_ROLE]);

        $this->actingAs($admin, 'sanctum');

        $this->postJson('/admin/api/user', [
            'name' => 'Fake Super', 'email' => 'fake@example.com', 'password' => 'Password123!', 'permission_type' => 'role', 'role_id' => $superRole->id,
        ])->assertStatus(422)->assertJsonValidationErrors(['role_id']);

        $this->putJson("/admin/api/user/{$superAdmin->id}", ['name' => 'Hacked Root'])->assertStatus(422)->assertJsonValidationErrors(['user']);
        $this->deleteJson("/admin/api/user/{$superAdmin->id}")->assertStatus(422)->assertJsonValidationErrors(['user']);
        $this->deleteJson("/admin/api/user/{$admin->id}")->assertStatus(422)->assertJsonValidationErrors(['user']);

        $this->postJson('/admin/api/user', [
            'name' => 'Escalated', 'email' => 'esc@example.com', 'password' => 'Password123!', 'permission_type' => 'direct', 'direct_permissions' => ['report.view'],
        ])->assertStatus(422)->assertJsonValidationErrors(['direct_permissions']);
    }

    public function test_update_user_duplicate_email_returns_422_and_password_change_revokes_tokens(): void
    {
        $this->authenticateAsSuperAdmin();

        $userA = User::create(['name' => 'User A', 'email' => 'a@example.com', 'password' => 'Password123!', 'permission_type' => User::PERMISSION_TYPE_ROLE]);
        $userB = User::create(['name' => 'User B', 'email' => 'b@example.com', 'password' => 'Password123!', 'permission_type' => User::PERMISSION_TYPE_ROLE]);
        $userB->createToken('active_session');

        $this->putJson("/admin/api/user/{$userB->id}", ['email' => 'a@example.com'])->assertStatus(422)->assertJsonValidationErrors(['email']);

        $this->putJson("/admin/api/user/{$userB->id}", ['password' => 'NewPassword123!'])->assertStatus(200);
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $userB->id, 'name' => 'active_session']);
    }
}
