<?php

namespace Modules\User\Services;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;
use Modules\User\Models\Permission;
use Modules\User\Repositories\Interfaces\PermissionRepositoryInterface;

class PermissionService
{
    public function __construct(
        protected PermissionRepositoryInterface $permissionRepository
    ) {}

    public function getAllPermissions(array $filters = []): Collection
    {
        return $this->permissionRepository->all([
            'id',
            'name',
            'module',
            'display_name',
            'description',
        ], $filters);
    }

    public function paginatePermissions(int $perPage = 15, array $filters = []): LengthAwarePaginator
    {
        return $this->permissionRepository->paginate($perPage, $filters);
    }

    public function getPermission(int $id): ?Permission
    {
        return $this->permissionRepository->find($id);
    }

    public function createPermission(array $data): Permission
    {
        return $this->permissionRepository->create($data);
    }

    public function updatePermission(int $id, array $data): ?Permission
    {
        $updated = $this->permissionRepository->update($id, $data);
        if (!$updated) {
            return null;
        }

        return $this->permissionRepository->find($id);
    }

    public function deletePermission(int $id): bool
    {
        $permission = $this->permissionRepository->find($id);
        if (!$permission) {
            return false;
        }

        $rolesCount = (int) ($permission->roles_count ?? $permission->roles()->count());
        if ($rolesCount > 0) {
            throw ValidationException::withMessages([
                'permission' => ["Cannot delete permission assigned to {$rolesCount} role(s). Remove it from roles first."],
            ]);
        }

        return $this->permissionRepository->delete($id);
    }

    public function getGroupedByModule(): array
    {
        return $this->permissionRepository->getGroupedByModule();
    }
}
