<?php

namespace Modules\Core\Repositories;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Pagination\LengthAwarePaginator;
use Modules\Core\Repositories\Interfaces\BaseRepositoryInterface;

abstract class BaseRepository implements BaseRepositoryInterface
{
    protected Model $model;

    protected array $with = [];

    protected array $withCount = [];

    public function __construct(Model $model)
    {
        $this->model = $model;
    }

    public function all(array $columns = ['*'], array $filters = []): Collection
    {
        $query = $this->newQuery();

        if (!empty($filters) && method_exists($this->model, 'scopeFilter')) {
            $query->filter($filters);
        }

        return $query->get($columns);
    }

    public function paginate(int $perPage = 15, array $filters = [], array $columns = ['*']): LengthAwarePaginator
    {
        $query = $this->newQuery();

        if (!empty($filters) && method_exists($this->model, 'scopeFilter')) {
            $query->filter($filters);
        }

        return $query->orderByDesc($this->model->getKeyName())->paginate($perPage, $columns);
    }

    public function find(int|string $id, array $columns = ['*']): ?Model
    {
        return $this->newQuery()->find($id, $columns);
    }

    public function findByIds(array $ids, array $columns = ['*']): Collection
    {
        $ids = array_values(array_unique(array_filter($ids)));
        if (empty($ids)) {
            return $this->model->newCollection();
        }

        return $this->newQuery()->whereIn($this->model->getKeyName(), $ids)->get($columns);
    }

    public function findMinimalByIds(array $ids, array $columns = ['*'], bool $withTrashed = true): Collection
    {
        $ids = array_values(array_unique(array_filter($ids)));
        if (empty($ids)) {
            return $this->model->newCollection();
        }

        $query = $this->model->newQuery();
        if ($withTrashed && method_exists($this->model, 'bootSoftDeletes')) {
            $query->withTrashed();
        }

        return $query->whereIn($this->model->getKeyName(), $ids)->get($columns);
    }

    public function create(array $data): Model
    {
        return $this->model->create($data);
    }

    public function update(int|string $id, array $data): bool
    {
        $record = $this->newScopedQuery()->find($id);
        return $record ? $record->update($data) : false;
    }

    public function delete(int|string $id): bool
    {
        $record = $this->newScopedQuery()->find($id);
        return $record ? (bool) $record->delete() : false;
    }

    public function getCodesByPrefix(string $prefix, string $column = 'code'): array
    {
        $query = $this->model->newQuery();
        if (method_exists($this->model, 'bootSoftDeletes')) {
            $query->withTrashed();
        }

        return $query->where($column, 'like', $prefix . '%')->pluck($column)->all();
    }

    protected function newScopedQuery(): Builder
    {
        $query = $this->model->newQuery();

        if (method_exists($this->model, 'scopeForOwner')) {
            $query->forOwner();
        }

        return $query;
    }

    protected function newQuery(): Builder
    {
        $query = $this->newScopedQuery();

        if (!empty($this->with)) {
            $query->with($this->with);
        }

        if (!empty($this->withCount)) {
            $query->withCount($this->withCount);
        }

        return $query;
    }
}
