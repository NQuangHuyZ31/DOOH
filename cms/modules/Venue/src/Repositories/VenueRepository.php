<?php

namespace Modules\Venue\Repositories;

use Modules\Core\Repositories\BaseRepository;
use Modules\Venue\Models\Venue;
use Modules\Venue\Repositories\Interfaces\VenueRepositoryInterface;

class VenueRepository extends BaseRepository implements VenueRepositoryInterface
{
	protected array $with = ['mediaOwner'];

	protected array $withCount = ['screens'];

	public function __construct(Venue $model)
	{
		parent::__construct($model);
	}

	public function findByOwnerAndLocation(int $ownerId, string $name, string $city): ?Venue
	{
		return $this->model->newQuery()
			->where('media_owner_id', $ownerId)
			->whereRaw('LOWER(name) = ?', [mb_strtolower(trim($name))])
			->whereRaw('LOWER(city_province) = ?', [mb_strtolower(trim($city))])
			->first();
	}

	public function countByOwnerIds(array $ownerIds): array
	{
		$ids = array_values(array_unique(array_filter(array_map('intval', $ownerIds))));
		if (empty($ids)) {
			return [];
		}

		return $this->model->newQuery()
			->whereIn('media_owner_id', $ids)
			->selectRaw('media_owner_id, COUNT(*) as cnt')
			->groupBy('media_owner_id')
			->pluck('cnt', 'media_owner_id')
			->map(fn ($c) => (int) $c)
			->all();
	}
}
