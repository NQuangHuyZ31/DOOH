<?php

namespace Tests\Feature\User;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\User\Models\Permission;
use Modules\User\Models\Role;
use Modules\User\Models\User;
use Tests\TestCase;

class PermissionApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('migrate');
    }

    public function test_unauthenticated_request_is_rejected(): void
    {
        $response = $this->getJson('/admin/api/user/permission');
        $response->assertStatus(401);
    }

    public function test_list_permissions_without_pagination(): void
    {
        $this->authenticateAsSuperAdmin();

        Permission::create([
            'name' => 'venue.view',
            'module' => 'venue',
            'display_name' => 'View Venues',
        ]);

        $response = $this->getJson('/admin/api/user/permission');
        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure([
                'status',
                'message',
                'data' => [
                    '*' => ['id', 'name', 'module', 'display_name', 'description'],
                ],
            ]);
    }

    public function test_list_permissions_with_pagination_and_filters(): void
    {
        $this->authenticateAsSuperAdmin();

        Permission::create([
            'name' => 'venue.create',
            'module' => 'venue',
            'display_name' => 'Create Venues',
        ]);
        Permission::create([
            'name' => 'creative.upload',
            'module' => 'creative',
            'display_name' => 'Upload Creatives',
        ]);

        $response = $this->getJson('/admin/api/user/permission?paginate=true&module=creative');
        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('pagination.total', 1)
            ->assertJsonPath('data.0.name', 'creative.upload');

        $searchResponse = $this->getJson('/admin/api/user/permission?paginate=true&search=venues');
        $searchResponse->assertStatus(200)
            ->assertJsonPath('pagination.total', 1)
            ->assertJsonPath('data.0.name', 'venue.create');
    }

    public function test_list_permissions_grouped_by_module(): void
    {
        $this->authenticateAsSuperAdmin();

        Permission::create([
            'name' => 'report.view',
            'module' => 'report',
            'display_name' => 'View Reports',
        ]);

        $response = $this->getJson('/admin/api/user/permission?grouped=true');
        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure([
                'data' => [
                    'report' => [
                        '*' => ['id', 'name', 'module', 'display_name'],
                    ],
                ],
            ]);
    }

    public function test_create_permission(): void
    {
        $this->authenticateAsSuperAdmin();

        $payload = [
            'name' => 'report.download',
            'module' => 'report',
            'display_name' => 'Download Reports',
            'description' => 'Allow downloading analytical reports',
        ];

        $response = $this->postJson('/admin/api/user/permission', $payload);
        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.name', 'report.download')
            ->assertJsonPath('data.module', 'report');

        $this->assertDatabaseHas('permissions', ['name' => 'report.download']);
    }

    public function test_update_permission(): void
    {
        $this->authenticateAsSuperAdmin();

        $perm = Permission::create([
            'name' => 'simulator.test',
            'module' => 'simulator',
            'display_name' => 'Test Simulator',
        ]);

        $response = $this->putJson("/admin/api/user/permission/{$perm->id}", [
            'display_name' => 'Updated Simulator Test',
            'description' => 'Updated description',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.display_name', 'Updated Simulator Test');

        $this->assertDatabaseHas('permissions', [
            'id' => $perm->id,
            'display_name' => 'Updated Simulator Test',
        ]);
    }

    public function test_delete_permission(): void
    {
        $this->authenticateAsSuperAdmin();

        $perm = Permission::create([
            'name' => 'temp.action',
            'module' => 'temp',
            'display_name' => 'Temporary Action',
        ]);

        $response = $this->deleteJson("/admin/api/user/permission/{$perm->id}");
        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $this->assertDatabaseMissing('permissions', ['id' => $perm->id]);
    }

    public function test_non_super_admin_without_user_permissions_cannot_mutate_permissions(): void
    {
        $adminRole = Role::create(['name' => 'admin', 'display_name' => 'Admin']);
        $viewPerm = Permission::create(['name' => 'user.view', 'module' => 'user', 'display_name' => 'View Users']);
        $rolesPerm = Permission::create(['name' => 'user.roles', 'module' => 'user', 'display_name' => 'Manage Roles']);
        $managePerm = Permission::create(['name' => 'user.permissions', 'module' => 'user', 'display_name' => 'Manage Permissions']);
        $adminRole->permissions()->sync([$viewPerm->id, $rolesPerm->id]);

        $admin = User::create(['name' => 'Admin', 'email' => 'admin.perm@example.com', 'password' => 'Password123!', 'role_id' => $adminRole->id, 'permission_type' => User::PERMISSION_TYPE_ROLE]);
        $this->actingAs($admin, 'sanctum');

        $this->getJson('/admin/api/user/permission')->assertStatus(200);
        $this->postJson('/admin/api/user/permission', ['name' => 'blocked.perm', 'module' => 'user', 'display_name' => 'Blocked'])->assertStatus(403);
        $this->putJson("/admin/api/user/permission/{$viewPerm->id}", ['display_name' => 'Hacked'])->assertStatus(403);
        $this->deleteJson("/admin/api/user/permission/{$viewPerm->id}")->assertStatus(403);

        $adminRole->permissions()->sync([$viewPerm->id, $managePerm->id]);
        $this->postJson('/admin/api/user/permission', ['name' => 'allowed.perm', 'module' => 'user', 'display_name' => 'Allowed'])->assertStatus(201);
    }

    public function test_delete_permission_assigned_to_role_returns_422(): void
    {
        $this->authenticateAsSuperAdmin();

        $perm = Permission::create(['name' => 'in_use.perm', 'module' => 'user', 'display_name' => 'In Use Perm']);
        $role = Role::create(['name' => 'holder', 'display_name' => 'Holder']);
        $role->permissions()->sync([$perm->id]);

        $this->deleteJson("/admin/api/user/permission/{$perm->id}")->assertStatus(422)->assertJsonValidationErrors(['permission']);
        $this->assertDatabaseHas('permissions', ['id' => $perm->id]);
    }
}
