<?php

namespace Modules\Delivery\Repositories\Interfaces;

use Modules\Core\Repositories\Interfaces\BaseRepositoryInterface;

interface LineItemRepositoryInterface extends BaseRepositoryInterface
{
	public function syncScreens(int $lineItemId, array $screenIds): void;

	public function syncCreatives(int $lineItemId, array $creativeData): void;

	public function getActiveLineItemsForScreen(int $screenId, ?string $date = null): array;

	public function getAffectedScreenIdsByCreativeIds(array $creativeIds): array;

	public function getScreenIdsByCampaignId(int $campaignId): array;

	public function countActiveLineItemsByCreativeIds(array $creativeIds): array;

	public function countActiveLineItemsByScreenIds(array $screenIds): array;

	public function countActiveLineItemsByCampaignId(int $campaignId): int;

	public function updateDeliveredCounters(int $lineItemId, int $impressions, int $completes): void;

	public function getScreenIdsByLineItemIds(array $lineItemIds): array;

	public function getScheduledForRange(string $dateFrom, string $dateTo, array $screenIds = []): array;
}
