<?php

namespace Modules\Delivery\Repositories;

use Modules\Core\Repositories\BaseRepository;
use Modules\Delivery\Models\LineItem;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;

class LineItemRepository extends BaseRepository implements LineItemRepositoryInterface
{
	protected array $with = ['campaign', 'creative', 'creatives', 'venues', 'screens'];

	public function __construct(LineItem $model)
	{
		parent::__construct($model);
	}

	public function findByCode(string $code): ?LineItem
	{
		return $this->newQuery()->where('code', $code)->first();
	}

	public function syncVenues(int $lineItemId, array $venueIds): void
	{
		$item = $this->find($lineItemId);
		$item?->venues()->sync($venueIds);
	}

	public function syncScreens(int $lineItemId, array $screenIds): void
	{
		$item = $this->find($lineItemId);
		$item?->screens()->sync($screenIds);
	}

	public function syncCreatives(int $lineItemId, array $creativeData): void
	{
		$item = $this->find($lineItemId);
		if (!$item) return;

		$sync = [];
		foreach ($creativeData as $key => $val) {
			if (is_array($val) && isset($val['id'])) {
				$sync[$val['id']] = ['weight' => $val['weight'] ?? 1, 'status' => $val['status'] ?? 'active'];
			} elseif (is_numeric($val)) {
				$sync[(int) $val] = ['weight' => 1, 'status' => 'active'];
			} elseif (is_numeric($key) && is_array($val)) {
				$sync[$key] = ['weight' => $val['weight'] ?? 1, 'status' => $val['status'] ?? 'active'];
			}
		}
		$item->creatives()->sync($sync);
	}

	public function getActiveLineItemsForScreen(int $screenId, ?string $date = null): array
	{
		$targetDate = $date ?? now()->toDateString();

		return $this->newQuery()
			->where('status', 'active')
			->where('start_date', '<=', $targetDate)
			->where('end_date', '>=', $targetDate)
			->whereHas('screens', fn ($q) => $q->where('screens.id', $screenId))
			->whereHas('campaign', function ($q) use ($targetDate) {
				$q->where('status', 'active')
					->where(fn ($sq) => $sq->whereNull('start_date')->orWhere('start_date', '<=', $targetDate))
					->where(fn ($eq) => $eq->whereNull('end_date')->orWhere('end_date', '>=', $targetDate));
			})
			->with(['creative', 'creatives', 'screens'])
			->orderByDesc('priority')
			->get()
			->all();
	}

	public function getAffectedScreenIdsByCreativeIds(array $creativeIds): array
	{
		$ids = array_values(array_unique(array_filter(array_map('intval', $creativeIds))));
		if (empty($ids)) {
			return [];
		}

		$items = $this->newQuery()
			->where(function ($query) use ($ids) {
				$query->whereIn('creative_id', $ids)
					->orWhereHas('creatives', fn ($q) => $q->whereIn('creatives.id', $ids));
			})
			->with(['screens:id'])
			->get(['id']);

		return $items->flatMap(fn ($li) => $li->screens->pluck('id'))->unique()->values()->all();
	}
}
