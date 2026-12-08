<?php

namespace Modules\Venue\Services;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Validation\ValidationException;
use Modules\Core\Support\CodeGenerator;
use Modules\Core\Support\DisplaySpecHelper;
use Modules\Core\Support\HmacKeyUtil;
use Modules\Core\Support\PlaylistCacheHelper;
use Modules\Delivery\Services\DeliveryService;
use Modules\Venue\Models\Screen;
use Modules\Venue\Repositories\Interfaces\ScreenRepositoryInterface;
use Modules\Venue\Repositories\Interfaces\VenueRepositoryInterface;

class ScreenService
{
    public function __construct(
        protected ScreenRepositoryInterface $screenRepo,
        protected VenueRepositoryInterface $venueRepo,
        protected DeliveryService $deliveryService
    ) {}

    public function listScreens(array $filters = [], int $perPage = 15): LengthAwarePaginator
    {
        $paginator = $this->screenRepo->paginate($perPage, $filters);
        $ids = collect($paginator->items())->pluck('id')->all();
        $counts = $this->deliveryService->getActiveLineItemCountsByScreenIds($ids);
        foreach ($paginator->items() as $screen) {
            $screen->setAttribute('active_line_items_count', (int) ($counts[(int) $screen->id] ?? 0));
        }

        return $paginator;
    }

    public function getScreen(int|string $id): ?Screen
    {
        return $this->screenRepo->find($id);
    }

    public function getScreensByIds(array $ids): Collection
    {
        return $this->screenRepo->findByIds($ids);
    }

    public function getScreenByCode(string $code): ?Screen
    {
        $screen = $this->screenRepo->findByCode(strtoupper(trim($code)));
        $screen?->loadMissing('venue');

        return $screen;
    }

    public function createScreen(array $data): Screen
    {
        $venue = $this->assertAccessibleVenue($data['venue_id'] ?? null);

        if (!empty($data['resolution_width']) && !empty($data['resolution_height'])) {
            $data = array_merge($data, DisplaySpecHelper::deriveSpecs((int) $data['resolution_width'], (int) $data['resolution_height']));
        }

        if (!empty($data['code'])) {
            $data['code'] = strtoupper(trim($data['code']));
            if (empty($data['secret_key'])) {
                $data['secret_key'] = HmacKeyUtil::generateScopedKey('screen', $data['code'], config('venue.screen_master_secret'));
            }
            $screen = $this->screenRepo->create($data);
        } else {
            $venueCode = $venue->code ?: 'VNU';
            $hasCustomKey = !empty($data['secret_key']);

            $screen = CodeGenerator::createWithRetry(function () use ($data, $venueCode, $hasCustomKey) {
                $data['code'] = $this->generateUniqueScreenCode($venueCode);
                if (!$hasCustomKey) {
                    $data['secret_key'] = HmacKeyUtil::generateScopedKey('screen', $data['code'], config('venue.screen_master_secret'));
                }

                return $this->screenRepo->create($data);
            });
        }

        PlaylistCacheHelper::evictTargets([$screen->id]);

        return $screen;
    }

    public function updateScreen(int|string $id, array $data): bool
    {
        $existing = $this->getScreen($id);
        if (!$existing) {
            return false;
        }
        if (isset($data['venue_id'])) {
            $this->assertAccessibleVenue($data['venue_id']);
        }

        if (!empty($data['code'])) {
            $data['code'] = strtoupper(trim($data['code']));
        }

        if (isset($data['resolution_width']) || isset($data['resolution_height'])) {
            $width = (int) ($data['resolution_width'] ?? $existing?->resolution_width);
            $height = (int) ($data['resolution_height'] ?? $existing?->resolution_height);
            if ($width > 0 && $height > 0) {
                $data = array_merge($data, DisplaySpecHelper::deriveSpecs($width, $height));
            }
        }

        $updated = $this->screenRepo->update($id, $data);
        if ($updated) {
            $screen = $this->getScreen($id);
            PlaylistCacheHelper::evictTargets([$id], [$existing?->code, $screen?->code]);
        }

        return $updated;
    }

    public function deleteScreen(int|string $id): bool
    {
        $screen = $this->getScreen($id);
        if (!$screen) {
            return false;
        }

        $counts = $this->deliveryService->getActiveLineItemCountsByScreenIds([(int) $id]);
        $activeCount = (int) ($counts[(int) $id] ?? 0);
        if ($activeCount > 0) {
            throw new \DomainException("Cannot delete screen: it is currently targeted by {$activeCount} active line item(s). Pause or detach it first.");
        }

        $deleted = $this->screenRepo->delete($id);
        if ($deleted) {
            PlaylistCacheHelper::evictTargets([$screen->id], [$screen->code]);
        }

        return $deleted;
    }

    public function regenerateSecretKey(int|string $id): ?string
    {
        $screen = $this->getScreen($id);
        if (!$screen) {
            return null;
        }

        $newKey = HmacKeyUtil::generateScopedKey('screen', $screen->code, config('venue.screen_master_secret'));
        $this->screenRepo->update($id, ['secret_key' => $newKey]);
        PlaylistCacheHelper::evictTargets([$screen->id], [$screen->code]);

        return $newKey;
    }

    public function generateUniqueScreenCode(string $venueCode): string
    {
        $prefix = CodeGenerator::buildSlugBase('SCR', $venueCode, 56);
        $existingCodes = $this->screenRepo->getCodesByPrefix($prefix . '-');

        return CodeGenerator::nextUniqueCode($prefix, $existingCodes, true, 2, 64);
    }

    public function markStaleScreensOffline(int $thresholdMinutes = 5): int
    {
        return $this->screenRepo->markStaleScreensOffline($thresholdMinutes);
    }

    protected function assertAccessibleVenue(mixed $venueId): \Modules\Venue\Models\Venue
    {
        $venue = $venueId ? $this->venueRepo->find($venueId) : null;
        if (!$venue) {
            throw ValidationException::withMessages(['venue_id' => ['Selected venue does not exist or is not accessible.']]);
        }

        return $venue;
    }
}
