<?php

namespace Modules\Delivery\Repositories;

use Illuminate\Support\Facades\DB;
use Modules\Core\Repositories\BaseRepository;
use Modules\Delivery\Models\LineItem;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;

class LineItemRepository extends BaseRepository implements LineItemRepositoryInterface
{
	protected array $with = ['campaign', 'creatives', 'screens'];

	public function __construct(LineItem $model)
	{
		parent::__construct($model);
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
				$sync[(int) $val['id']] = ['weight' => (int) ($val['weight'] ?? 1), 'status' => $val['status'] ?? 'active'];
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
		$targetDate = $date ?? now(config('app.timezone'))->toDateString();

		return $this->model->newQuery()
			->where('status', 'active')
			->where('start_date', '<=', $targetDate)
			->where('end_date', '>=', $targetDate)
			->whereHas('screens', fn ($q) => $q->where('screens.id', $screenId))
			->whereHas('campaign', function ($q) use ($targetDate) {
				$q->where('status', 'active')
					->where(fn ($sq) => $sq->whereNull('start_date')->orWhere('start_date', '<=', $targetDate))
					->where(fn ($eq) => $eq->whereNull('end_date')->orWhere('end_date', '>=', $targetDate));
			})
			->with(['creatives', 'screens'])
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

		return DB::table('line_item_creatives')
			->join('line_item_screens', 'line_item_screens.line_item_id', '=', 'line_item_creatives.line_item_id')
			->join('line_items', 'line_items.id', '=', 'line_item_creatives.line_item_id')
			->whereNull('line_items.deleted_at')
			->whereIn('line_item_creatives.creative_id', $ids)
			->distinct()
			->pluck('line_item_screens.screen_id')
			->map(fn ($id) => (int) $id)
			->all();
	}

	public function getScreenIdsByCampaignId(int $campaignId): array
	{
		return DB::table('line_item_screens')
			->join('line_items', 'line_items.id', '=', 'line_item_screens.line_item_id')
			->where('line_items.campaign_id', $campaignId)
			->whereNull('line_items.deleted_at')
			->distinct()
			->pluck('line_item_screens.screen_id')
			->map(fn ($id) => (int) $id)
			->all();
	}

	public function countActiveLineItemsByCreativeIds(array $creativeIds): array
	{
		return $this->countActiveLineItemsByPivot('line_item_creatives', 'creative_id', $creativeIds);
	}

	public function countActiveLineItemsByScreenIds(array $screenIds): array
	{
		return $this->countActiveLineItemsByPivot('line_item_screens', 'screen_id', $screenIds);
	}

	public function countActiveLineItemsByCampaignId(int $campaignId): int
	{
		return (int) DB::table('line_items')
			->where('campaign_id', $campaignId)
			->whereNull('deleted_at')
			->where('status', 'active')
			->count();
	}

	public function updateDeliveredCounters(int $lineItemId, int $impressions, int $completes): void
	{
		$this->model->newQuery()->whereKey($lineItemId)->update([
			'total_delivered_impressions' => $impressions,
			'total_delivered_completes' => $completes,
		]);
	}

	public function getScreenIdsByLineItemIds(array $lineItemIds): array
	{
		$ids = array_values(array_unique(array_filter(array_map('intval', $lineItemIds))));
		if (empty($ids)) return [];

		return DB::table('line_item_screens')->whereIn('line_item_id', $ids)->distinct()->pluck('screen_id')->map(fn ($id) => (int) $id)->all();
	}

	public function getScheduledForRange(string $dateFrom, string $dateTo, array $screenIds = []): array
	{
		$ids = array_values(array_unique(array_filter(array_map('intval', $screenIds))));
		if (empty($ids)) return [];

		return $this->model->newQuery()
			->where('status', 'active')
			->where('start_date', '<=', $dateTo)
			->where('end_date', '>=', $dateFrom)
			->whereHas('screens', fn ($q) => $q->whereIn('screens.id', $ids))
			->whereHas('campaign', function ($q) use ($dateFrom, $dateTo) {
				$q->where('status', 'active')
					->where(fn ($sq) => $sq->whereNull('start_date')->orWhere('start_date', '<=', $dateTo))
					->where(fn ($eq) => $eq->whereNull('end_date')->orWhere('end_date', '>=', $dateFrom));
			})
			->with(['campaign:id,name,start_date,end_date', 'screens:id'])
			->orderBy('start_date')
			->orderByDesc('priority')
			->get(['id', 'campaign_id', 'code', 'name', 'start_date', 'end_date', 'status'])
			->all();
	}

	protected function countActiveLineItemsByPivot(string $pivotTable, string $foreignKey, array $entityIds): array
	{
		$ids = array_values(array_unique(array_filter(array_map('intval', $entityIds))));
		if (empty($ids)) {
			return [];
		}

		return DB::table($pivotTable)
			->join('line_items', 'line_items.id', '=', "{$pivotTable}.line_item_id")
			->join('campaigns', 'campaigns.id', '=', 'line_items.campaign_id')
			->whereNull('line_items.deleted_at')
			->whereNull('campaigns.deleted_at')
			->where('line_items.status', 'active')
			->whereIn("{$pivotTable}.{$foreignKey}", $ids)
			->groupBy("{$pivotTable}.{$foreignKey}")
			->selectRaw("{$pivotTable}.{$foreignKey} as entity_id, COUNT(DISTINCT line_items.id) as total")
			->pluck('total', 'entity_id')
			->map(fn ($v) => (int) $v)
			->all();
	}
}
