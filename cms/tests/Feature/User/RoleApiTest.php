<?php

namespace Tests\Feature\User;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\User\Models\Permission;
use Modules\User\Models\Role;
use Modules\User\Models\User;
use Tests\TestCase;

class RoleApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->artisan('migrate');
    }

    public function test_unauthenticated_request_is_rejected(): void
    {
        $response = $this->getJson('/admin/api/user/role');
        $response->assertStatus(401);
    }

    public function test_list_all_roles_without_pagination(): void
    {
        $this->authenticateAsSuperAdmin();

        Role::create(['name' => 'manager', 'display_name' => 'Manager']);

        $response = $this->getJson('/admin/api/user/role');
        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonStructure([
                'status',
                'message',
                'data' => [
                    '*' => ['id', 'name', 'display_name', 'description'],
                ],
            ]);
    }

    public function test_list_roles_with_pagination_and_search(): void
    {
        $this->authenticateAsSuperAdmin();

        Role::create(['name' => 'editor', 'display_name' => 'Editor']);
        Role::create(['name' => 'reviewer', 'display_name' => 'Content Reviewer']);

        $response = $this->getJson('/admin/api/user/role?paginate=true&search=Reviewer');
        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('pagination.total', 1)
            ->assertJsonPath('data.0.name', 'reviewer');
    }

    public function test_create_role_with_permissions(): void
    {
        $this->authenticateAsSuperAdmin();

        $perm = Permission::create([
            'name' => 'venue.view',
            'module' => 'venue',
            'display_name' => 'View Venues',
        ]);

        $payload = [
            'name' => 'venue_manager',
            'display_name' => 'Venue Manager',
            'description' => 'Can manage venues',
            'permissions' => [$perm->id],
        ];

        $response = $this->postJson('/admin/api/user/role', $payload);
        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.name', 'venue_manager')
            ->assertJsonPath('data.permissions.0.id', $perm->id);

        $this->assertDatabaseHas('roles', ['name' => 'venue_manager']);
    }

    public function test_update_role(): void
    {
        $this->authenticateAsSuperAdmin();

        $role = Role::create([
            'name' => 'analyst',
            'display_name' => 'Analyst',
        ]);

        $response = $this->putJson("/admin/api/user/role/{$role->id}", [
            'display_name' => 'Senior Analyst',
            'description' => 'Updated description',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.display_name', 'Senior Analyst');

        $this->assertDatabaseHas('roles', [
            'id' => $role->id,
            'display_name' => 'Senior Analyst',
        ]);
    }

    public function test_delete_role_prevents_super_admin_deletion(): void
    {
        $this->authenticateAsSuperAdmin();

        $superAdmin = Role::where('name', 'super_admin')->first();
        if ($superAdmin) {
            $response = $this->deleteJson("/admin/api/user/role/{$superAdmin->id}");
            $response->assertStatus(400);
        }

        $normalRole = Role::create([
            'name' => 'temporary',
            'display_name' => 'Temporary Role',
        ]);

        $deleteResponse = $this->deleteJson("/admin/api/user/role/{$normalRole->id}");
        $deleteResponse->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $this->assertDatabaseMissing('roles', ['id' => $normalRole->id]);
    }

    public function test_non_super_admin_without_user_roles_permission_cannot_mutate_roles(): void
    {
        $adminRole = Role::create(['name' => 'admin', 'display_name' => 'Admin']);
        $viewPerm = Permission::create(['name' => 'user.view', 'module' => 'user', 'display_name' => 'View Users']);
        $adminRole->permissions()->sync([$viewPerm->id]);

        $admin = User::create(['name' => 'Admin', 'email' => 'admin.role@example.com', 'password' => 'Password123!', 'role_id' => $adminRole->id, 'permission_type' => User::PERMISSION_TYPE_ROLE]);
        $this->actingAs($admin, 'sanctum');

        $this->getJson('/admin/api/user/role')->assertStatus(200);
        $this->postJson('/admin/api/user/role', ['name' => 'blocked_role', 'display_name' => 'Blocked'])->assertStatus(403);
        $this->putJson("/admin/api/user/role/{$adminRole->id}", ['display_name' => 'Hacked'])->assertStatus(403);
        $this->deleteJson("/admin/api/user/role/{$adminRole->id}")->assertStatus(403);
    }

    public function test_delete_role_with_assigned_users_returns_422(): void
    {
        $this->authenticateAsSuperAdmin();

        $role = Role::create(['name' => 'in_use_role', 'display_name' => 'In Use Role']);
        User::create(['name' => 'Assigned User', 'email' => 'assigned@example.com', 'password' => 'Password123!', 'role_id' => $role->id, 'permission_type' => User::PERMISSION_TYPE_ROLE]);

        $this->deleteJson("/admin/api/user/role/{$role->id}")->assertStatus(422)->assertJsonValidationErrors(['role']);
        $this->assertDatabaseHas('roles', ['id' => $role->id]);
    }
}
