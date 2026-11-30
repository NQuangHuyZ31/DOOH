<?php

namespace Modules\Delivery\Services;

use Illuminate\Support\Facades\Redis;
use Modules\Core\Support\PlaylistCacheHelper;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;
use Modules\Report\Repositories\Interfaces\DailyReportRepositoryInterface;
use Throwable;

class ImpressionSyncService
{
	public function __construct(
		protected DailyReportRepositoryInterface $dailyReportRepo,
		protected LineItemRepositoryInterface $lineItemRepo
	) {}

	public function syncAll(): array
	{
		$totals = $this->dailyReportRepo->sumTotalsByLineItem();
		$synced = 0;
		$capped = 0;

		foreach ($totals as $lineItemId => $counts) {
			$item = $this->lineItemRepo->find((int) $lineItemId);
			if (!$item) {
				continue;
			}

			$newImp = (int) ($counts['impressions'] ?? 0);
			$newComp = (int) ($counts['completes'] ?? 0);
			$prevImp = (int) ($item->total_delivered_impressions ?? 0);
			$prevComp = (int) ($item->total_delivered_completes ?? 0);

			if ($newImp !== $prevImp || $newComp !== $prevComp) {
				$this->lineItemRepo->update($item->id, [
					'total_delivered_impressions' => $newImp,
					'total_delivered_completes' => $newComp,
				]);
				$synced++;
			}

			$this->reconcileLifetimeRedisCap((int) $item->id, $newImp);

			$target = (int) ($item->target_impressions ?? 0);
			if ($target > 0 && $newImp >= $target && $prevImp < $target) {
				$venueIds = $item->relationLoaded('venues') ? $item->venues->pluck('id')->all() : [];
				$screenIds = $item->relationLoaded('screens') ? $item->screens->pluck('id')->all() : [];
				PlaylistCacheHelper::evictTargets($venueIds, $screenIds);
				$capped++;
			}
		}

		return ['synced' => $synced, 'capped' => $capped];
	}

	protected function reconcileLifetimeRedisCap(int $lineItemId, int $mongoImpressions): void
	{
		if ($mongoImpressions <= 0) {
			return;
		}
		try {
			$key = "cap:lifetime:{$lineItemId}";
			$redisVal = (int) (Redis::get($key) ?? 0);
			// Only raise Redis counter if MongoDB is ahead (e.g. after a Redis restart/flush)
			if ($mongoImpressions > $redisVal) {
				Redis::set($key, (string) $mongoImpressions);
			}
		} catch (Throwable) {
			// Skip silently if Redis is temporarily unavailable
		}
	}
}
