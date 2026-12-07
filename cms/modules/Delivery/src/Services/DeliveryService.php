<?php

namespace Modules\Delivery\Services;

use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Modules\Core\Support\CodeGenerator;
use Modules\Core\Support\PlaylistCacheHelper;
use Modules\Delivery\Models\Campaign;
use Modules\Delivery\Models\LineItem;
use Modules\Delivery\Repositories\Interfaces\CampaignRepositoryInterface;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;

class DeliveryService
{
	public function __construct(
		protected CampaignRepositoryInterface $campaignRepo,
		protected LineItemRepositoryInterface $lineItemRepo
	) {}

	public function listCampaigns(array $filters = [], int $perPage = 15): LengthAwarePaginator
	{
		return $this->campaignRepo->paginate($perPage, $filters);
	}

	public function getCampaign(int|string $id): ?Campaign
	{
		return $this->campaignRepo->find($id);
	}

	public function createCampaign(array $data): Campaign
	{
		$data['code'] = $this->normalizeCode($data['code'] ?? null, 'CMP', $data['name'] ?? 'Campaign');

		return $this->campaignRepo->create($data);
	}

	public function updateCampaign(int|string $id, array $data): ?Campaign
	{
		if (!empty($data['code'])) {
			$data['code'] = strtoupper(trim($data['code']));
		}

		if (!$this->campaignRepo->update($id, $data)) {
			return null;
		}

		PlaylistCacheHelper::evictTargets($this->lineItemRepo->getScreenIdsByCampaignId((int) $id));

		return $this->getCampaign($id);
	}

	public function deleteCampaign(int|string $id): bool
	{
		$campaign = $this->campaignRepo->find($id);
		if (!$campaign) {
			return false;
		}

		$activeCount = $this->lineItemRepo->countActiveLineItemsByCampaignId($campaign->id);
		if ($activeCount > 0) {
			throw ValidationException::withMessages([
				'campaign' => ["Cannot delete campaign with {$activeCount} active line item(s). Pause or delete active line items first."],
			]);
		}

		$screenIds = $this->lineItemRepo->getScreenIdsByCampaignId($campaign->id);

		return DB::transaction(function () use ($campaign, $screenIds) {
			$campaign->lineItems()->delete();
			$deleted = $this->campaignRepo->delete($campaign->id);
			if ($deleted) {
				DB::afterCommit(fn () => PlaylistCacheHelper::evictTargets($screenIds));
			}

			return $deleted;
		});
	}

	public function listLineItems(array $filters = [], int $perPage = 15): LengthAwarePaginator
	{
		return $this->lineItemRepo->paginate($perPage, $filters);
	}

	public function getLineItem(int|string $id): ?LineItem
	{
		return $this->lineItemRepo->find($id);
	}

	public function createLineItem(array $data): LineItem
	{
		return DB::transaction(function () use ($data) {
			$data['code'] = $this->normalizeCode($data['code'] ?? null, 'LI', $data['name'] ?? 'LineItem');
			$screenIds = $data['screen_ids'] ?? [];
			$creativeIds = $data['creative_ids'] ?? ($data['creatives'] ?? null);
			unset($data['screen_ids'], $data['creative_ids'], $data['creatives']);

			$lineItem = $this->lineItemRepo->create($data);
			if (!empty($screenIds)) $this->lineItemRepo->syncScreens($lineItem->id, $screenIds);
			if (!empty($creativeIds)) $this->lineItemRepo->syncCreatives($lineItem->id, $creativeIds);

			DB::afterCommit(fn () => PlaylistCacheHelper::evictTargets($screenIds));

			return $this->lineItemRepo->find($lineItem->id);
		});
	}

	public function updateLineItem(int|string $id, array $data): ?LineItem
	{
		return DB::transaction(function () use ($id, $data) {
			$existing = $this->lineItemRepo->find($id);
			if (!$existing) {
				return null;
			}

			if (!empty($data['code'])) {
				$data['code'] = strtoupper(trim($data['code']));
			}

			$hasScreens = array_key_exists('screen_ids', $data);
			$screenIds = $data['screen_ids'] ?? [];
			$hasCreatives = array_key_exists('creative_ids', $data) || array_key_exists('creatives', $data);
			$creativeIds = $data['creative_ids'] ?? ($data['creatives'] ?? []);
			unset($data['screen_ids'], $data['creative_ids'], $data['creatives']);

			$previousScreens = $existing->screens->pluck('id')->all();
			$this->lineItemRepo->update($id, $data);

			$affectedScreens = $previousScreens;
			if ($hasScreens) {
				$this->lineItemRepo->syncScreens((int) $id, $screenIds);
				$affectedScreens = array_unique(array_merge($previousScreens, $screenIds));
			}
			if ($hasCreatives) {
				$this->lineItemRepo->syncCreatives((int) $id, $creativeIds);
			}

			DB::afterCommit(fn () => PlaylistCacheHelper::evictTargets($affectedScreens));

			return $this->getLineItem($id);
		});
	}

	public function createBatchLineItems(array $items): array
	{
		return DB::transaction(fn () => array_map(fn ($item) => $this->createLineItem($item), $items));
	}

	public function deleteLineItem(int|string $id): bool
	{
		$item = $this->lineItemRepo->find($id);
		if (!$item) {
			return false;
		}

		$screenIds = $item->screens->pluck('id')->all();
		$deleted = $this->lineItemRepo->delete($id);
		if ($deleted) {
			PlaylistCacheHelper::evictTargets($screenIds);
		}

		return $deleted;
	}

	public function getActiveLineItemCountsByCreativeIds(array $creativeIds): array
	{
		return $this->lineItemRepo->countActiveLineItemsByCreativeIds($creativeIds);
	}

	public function getActiveLineItemCountsByScreenIds(array $screenIds): array
	{
		return $this->lineItemRepo->countActiveLineItemsByScreenIds($screenIds);
	}

	private function normalizeCode(?string $code, string $prefix, string $name): string
	{
		if (!empty($code)) {
			return strtoupper(trim($code));
		}

		return CodeGenerator::buildSlugBase($prefix, $name, 16) . '-' . strtoupper(Str::random(4));
	}
}
