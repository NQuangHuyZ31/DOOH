<?php

namespace Modules\Delivery\Services;

use Illuminate\Support\Facades\Redis;
use Modules\Core\Support\PlaylistCacheHelper;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;
use Modules\Report\Services\ReportService;
use Throwable;

class ImpressionSyncService
{
	public function __construct(
		protected ReportService $reportService,
		protected LineItemRepositoryInterface $lineItemRepo
	) {}

	public function syncAll(): array
	{
		$totals = $this->reportService->sumTotalsByLineItem();
		if (empty($totals)) {
			return ['synced' => 0, 'capped' => 0];
		}

		$snapshots = $this->lineItemRepo
			->findMinimalByIds(array_map('intval', array_keys($totals)), ['id', 'target_impressions', 'total_delivered_impressions', 'total_delivered_completes', 'deleted_at'])
			->keyBy('id');
		$synced = 0;
		$newlyCappedIds = [];
		$redisSyncMap = [];

		foreach ($totals as $lineItemId => $counts) {
			$id = (int) $lineItemId;
			$item = $snapshots->get($id);
			if (!$item || $item->deleted_at !== null) {
				continue;
			}

			$newImp = (int) ($counts['impressions'] ?? 0);
			$newComp = (int) ($counts['completes'] ?? 0);
			$prevImp = (int) ($item->total_delivered_impressions ?? 0);
			$prevComp = (int) ($item->total_delivered_completes ?? 0);

			if ($newImp !== $prevImp || $newComp !== $prevComp) {
				$this->lineItemRepo->updateDeliveredCounters($id, $newImp, $newComp);
				$synced++;
			}

			if ($newImp > 0) {
				$redisSyncMap[$id] = $newImp;
			}

			$target = (int) ($item->target_impressions ?? 0);
			if ($target > 0 && $newImp >= $target && $prevImp < $target) {
				$newlyCappedIds[] = $id;
			}
		}

		$this->reconcileLifetimeRedisCaps($redisSyncMap);

		if (!empty($newlyCappedIds)) {
			PlaylistCacheHelper::evictTargets($this->lineItemRepo->getScreenIdsByLineItemIds($newlyCappedIds));
		}

		return ['synced' => $synced, 'capped' => count($newlyCappedIds)];
	}

	protected function reconcileLifetimeRedisCaps(array $impressionsByLineItem): void
	{
		if (empty($impressionsByLineItem)) {
			return;
		}
		try {
			$ids = array_keys($impressionsByLineItem);
			$keys = array_map(fn (int $id) => "cap:lifetime:{$id}", $ids);
			$values = Redis::mget($keys);

			foreach ($ids as $idx => $id) {
				$mongoImp = $impressionsByLineItem[$id];
				$redisVal = (int) ($values[$idx] ?? 0);
				// Only raise Redis counter if MongoDB is ahead (e.g. after a Redis restart/flush)
				if ($mongoImp > $redisVal) {
					Redis::set($keys[$idx], (string) $mongoImp);
				}
			}
		} catch (Throwable) {
			// Skip silently if Redis is temporarily unavailable
		}
	}
}
