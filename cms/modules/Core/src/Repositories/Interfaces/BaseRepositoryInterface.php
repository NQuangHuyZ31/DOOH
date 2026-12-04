<?php

namespace Modules\Core\Repositories\Interfaces;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Pagination\LengthAwarePaginator;

interface BaseRepositoryInterface
{
    public function all(array $columns = ['*'], array $filters = []): Collection;

    public function paginate(int $perPage = 15, array $filters = [], array $columns = ['*']): LengthAwarePaginator;

    public function find(int|string $id, array $columns = ['*']): ?Model;

    public function findByIds(array $ids, array $columns = ['*']): Collection;

    public function findMinimalByIds(array $ids, array $columns = ['*'], bool $withTrashed = true): Collection;

    public function create(array $data): Model;

    public function update(int|string $id, array $data): bool;

    public function delete(int|string $id): bool;

    public function getCodesByPrefix(string $prefix, string $column = 'code'): array;
}
