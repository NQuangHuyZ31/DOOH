<?php

namespace Modules\Creative\Services;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Modules\Core\Services\FileUploadService;
use Modules\Core\Support\DisplaySpecHelper;
use Modules\Creative\Events\CreativeChanged;
use Modules\Creative\Models\Creative;
use Modules\Creative\Repositories\Interfaces\CreativeRepositoryInterface;
use Modules\Delivery\Services\DeliveryService;

class CreativeService
{
	public function __construct(
		protected CreativeRepositoryInterface $creativeRepository,
		protected VastParserService $vastParserService,
		protected Html5PackageService $html5PackageService,
		protected DeliveryService $deliveryService,
		protected FileUploadService $fileUploadService
	) {}

	public function listCreatives(array $filters = [], int $perPage = 15): LengthAwarePaginator
	{
		$paginator = $this->creativeRepository->paginate($perPage, $filters);
		$ids = collect($paginator->items())->pluck('id')->all();
		$counts = $this->deliveryService->getActiveLineItemCountsByCreativeIds($ids);
		foreach ($paginator->items() as $creative) {
			$creative->setAttribute('active_line_items_count', (int) ($counts[(int) $creative->id] ?? 0));
		}

		return $paginator;
	}

	public function getCreativeById(int|string $id): ?Creative
	{
		return $this->creativeRepository->find($id);
	}

	public function getCreativesByIds(array $ids): Collection
	{
		return $this->creativeRepository->findByIds($ids);
	}

	public function createCreative(array $data, ?int $userId = null, bool $canReview = false): Creative
	{
		$data['user_id'] = $userId ?? ($data['user_id'] ?? null);
		if (empty($data['code'])) {
			$data['code'] = 'CR-' . strtoupper(Str::random(8));
		}

		$data = $this->enrichCreativeSpecs($data);
		$data = $this->applyApprovalStatus($data, null, $userId, $canReview);

		return $this->creativeRepository->create($data)->load(['creator', 'approver']);
	}

	public function createBatch(array $items, ?int $userId = null, bool $canReview = false): Collection
	{
		return DB::transaction(function () use ($items, $userId, $canReview) {
			$created = collect();
			foreach ($items as $item) {
				$created->push($this->createCreative($item, $userId, $canReview));
			}

			return $created;
		});
	}

	public function updateCreative(int|string $id, array $data, ?int $userId = null, bool $canReview = false, ?Creative $existing = null): ?Creative
	{
		$existing ??= $this->getCreativeById($id);
		if (!$existing) {
			return null;
		}

		$data = $this->applyApprovalStatus($data, $existing, $userId, $canReview);
		$data = $this->enrichCreativeSpecs($data, $existing);

		$updated = $this->creativeRepository->update($id, $data);
		if ($updated) {
			$this->cleanupReplacedMedia($existing, $data);
			CreativeChanged::dispatch([(int) $id]);
		}

		return $updated ? $existing->refresh()->load(['creator', 'approver']) : null;
	}

	public function deleteCreative(int|string $id): bool
	{
		$existing = $this->getCreativeById($id);
		if (!$existing) {
			return false;
		}

		$counts = $this->deliveryService->getActiveLineItemCountsByCreativeIds([(int) $id]);
		$activeCount = (int) ($counts[(int) $id] ?? 0);
		if ($activeCount > 0) {
			throw new \DomainException("Cannot delete creative: it is currently used by {$activeCount} active line item(s). Pause or detach it first.");
		}

		$deleted = $this->creativeRepository->delete($id);
		if ($deleted) {
			$this->html5PackageService->deletePackage($existing->metadata['html5']['extracted_dir'] ?? null);
			CreativeChanged::dispatch([(int) $id]);
		}

		return $deleted;
	}

	public function reviewCreative(int|string $id, string $status, ?string $rejectionReason = null, ?int $approverId = null): ?Creative
	{
		$existing = $this->getCreativeById($id);
		if (!$existing) {
			return null;
		}
		if ($existing->status === 'approved') {
			throw new \DomainException('Approved creatives cannot have their status changed.');
		}

		$reviewed = $this->creativeRepository->updateStatus($id, $status, $rejectionReason, $approverId);
		if ($reviewed) {
			CreativeChanged::dispatch([(int) $id]);
		}

		return $reviewed;
	}

	public function batchReview(array $ids, string $status, ?string $rejectionReason = null, ?int $approverId = null): int
	{
		$eligibleIds = $this->creativeRepository->findByIds($ids)
			->filter(fn (Creative $c) => $c->status !== 'approved')
			->pluck('id')
			->map(fn ($id) => (int) $id)
			->values()
			->all();

		if (empty($eligibleIds)) {
			return 0;
		}

		$count = $this->creativeRepository->batchUpdateStatus($eligibleIds, $status, $rejectionReason, $approverId);
		if ($count > 0) {
			CreativeChanged::dispatch($eligibleIds);
		}

		return $count;
	}

	public function parseVast(string $urlOrXml): array
	{
		return $this->vastParserService->parse($urlOrXml);
	}

	protected function applyApprovalStatus(array $data, ?Creative $existing, ?int $userId, bool $canReview): array
	{
		$approveFields = ['status' => 'approved', 'approved_by' => $userId, 'approved_at' => now(), 'rejection_reason' => null];
		$pendingFields = ['status' => 'pending_review', 'approved_by' => null, 'approved_at' => null, 'rejection_reason' => null];

		if (!$existing) {
			if ($canReview && !empty($data['status'])) {
				return $data['status'] === 'approved' ? array_merge($data, $approveFields) : $data;
			}

			return array_merge($data, $pendingFields);
		}

		$isMediaChanged = !empty($data['media_url']) && $data['media_url'] !== $existing->media_url;
		if ($isMediaChanged) {
			if (!$canReview) {
				return array_merge($data, $pendingFields);
			}

			return ($data['status'] ?? $existing->status) === 'approved' ? array_merge($data, $approveFields) : $data;
		}

		if ($existing->status === 'approved') {
			$data['status'] = 'approved';
		} elseif ($existing->status === 'rejected') {
			return array_merge($data, $canReview && ($data['status'] ?? null) === 'approved' ? $approveFields : $pendingFields);
		}

		return $data;
	}

	protected function enrichCreativeSpecs(array $data, ?Creative $existing = null): array
	{
		$type = $data['type'] ?? $existing?->type ?? '';
		$mediaUrl = $data['media_url'] ?? $existing?->media_url ?? '';
		$isMediaChanged = $mediaUrl !== ($existing?->media_url ?? '');

		if ($type === 'vast' && !empty($mediaUrl) && $isMediaChanged) {
			$data = $this->enrichVastSpecs($data, $mediaUrl, $existing);
		} elseif ($type === 'html5' && !empty($mediaUrl) && $isMediaChanged) {
			$data = $this->enrichHtml5Specs($data, $mediaUrl, $existing);
		} elseif (!empty($data['media_url'])) {
			$data = $this->enrichUploadedMedia($data, $type, $isMediaChanged, $existing);
		}

		if ($isMediaChanged && !array_key_exists('thumbnail_url', $data) && str_contains((string) ($existing?->thumbnail_url ?? ''), '/creatives/thumbs/')) {
			$data['thumbnail_url'] = null;
		}
		if (!empty($data['thumbnail_url'])) {
			$data['thumbnail_url'] = $this->fileUploadService->promote($data['thumbnail_url'], 'creatives');
		}

		$width = (int) ($data['width'] ?? $existing?->width ?? 0);
		$height = (int) ($data['height'] ?? $existing?->height ?? 0);
		if ($width > 0 && $height > 0 && empty($data['aspect_ratio'])) {
			$data['aspect_ratio'] = DisplaySpecHelper::deriveAspectRatio($width, $height);
		}

		return $data;
	}

	protected function enrichUploadedMedia(array $data, string $type, bool $isMediaChanged, ?Creative $existing): array
	{
		$data['media_url'] = $this->fileUploadService->promote($data['media_url'], 'creatives');
		$needsGifThumb = $type === 'image' && empty($data['thumbnail_url']) && ($isMediaChanged || empty($existing?->thumbnail_url)) && preg_match('/\.gif(\?.*)?$/i', $data['media_url']);
		if ($needsGifThumb) {
			$thumbUrl = $this->fileUploadService->generateGifThumbnail($data['media_url'], 'creatives');
			if ($thumbUrl) {
				$data['thumbnail_url'] = $thumbUrl;
			}
		}

		return $data;
	}

	protected function cleanupReplacedMedia(Creative $existing, array $updatedData): void
	{
		$oldExtractedDir = $existing->metadata['html5']['extracted_dir'] ?? null;
		$newExtractedDir = $updatedData['metadata']['html5']['extracted_dir'] ?? $oldExtractedDir;
		if ($oldExtractedDir && $oldExtractedDir !== $newExtractedDir) {
			$this->html5PackageService->deletePackage($oldExtractedDir);
		}

		foreach (['media_url', 'thumbnail_url'] as $field) {
			if (!array_key_exists($field, $updatedData)) {
				continue;
			}
			$oldUrl = (string) ($existing->{$field} ?? '');
			$newUrl = (string) ($updatedData[$field] ?? '');
			if ($oldUrl === '' || $oldUrl === $newUrl) {
				continue;
			}
			$oldPath = $this->fileUploadService->resolveStoragePath($oldUrl);
			if ($oldPath && str_starts_with($oldPath, 'creatives/') && !str_starts_with($oldPath, 'creatives/html5/')) {
				$this->fileUploadService->delete($oldPath);
			}
		}
	}

	protected function enrichVastSpecs(array $data, string $mediaUrl, ?Creative $existing): array
	{
		try {
			$parsedVast = $this->vastParserService->parse($mediaUrl);
			$data['metadata'] = array_merge($existing?->metadata ?? [], $data['metadata'] ?? [], ['vast' => $parsedVast]);
			if (!empty($parsedVast['has_ad'])) {
				if (empty($data['duration_seconds']) && !empty($parsedVast['duration_seconds'])) {
					$data['duration_seconds'] = $parsedVast['duration_seconds'];
				}
				if ((empty($data['width']) || empty($data['height'])) && !empty($parsedVast['width']) && !empty($parsedVast['height'])) {
					$data['width'] = $parsedVast['width'];
					$data['height'] = $parsedVast['height'];
					$data['aspect_ratio'] = $parsedVast['aspect_ratio'];
				}
			}
		} catch (\DomainException $e) {
			throw $e;
		} catch (\Throwable) {
			// Preserve submitted metadata if remote VAST endpoint is temporarily unreachable
		}

		return $data;
	}

	protected function enrichHtml5Specs(array $data, string $mediaUrl, ?Creative $existing): array
	{
		$prepared = $this->html5PackageService->preparePackage($mediaUrl);
		$data['media_url'] = $prepared['entry_url'];
		$data['metadata'] = array_merge($existing?->metadata ?? [], $data['metadata'] ?? [], ['html5' => $prepared]);

		return $data;
	}
}
