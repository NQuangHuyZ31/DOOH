<?php

namespace Modules\Vendor\Services;

use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Modules\Core\Support\CodeGenerator;
use Modules\Core\Support\HmacKeyUtil;
use Modules\Core\Support\PlaylistCacheHelper;
use Modules\User\Services\UserService;
use Modules\Vendor\Models\Vendor;
use Modules\Vendor\Repositories\Interfaces\VendorRepositoryInterface;
use Modules\Venue\Services\VenueService;

class VendorService
{
	public function __construct(
		protected VendorRepositoryInterface $vendorRepo,
		protected UserService $userService,
		protected VenueService $venueService
	) {}

	public function listVendors(array $filters = [], int $perPage = 15): LengthAwarePaginator
	{
		$paginator = $this->vendorRepo->paginate($perPage, $filters);
		$ownerIds = collect($paginator->items())->pluck('user_id')->filter()->map(fn ($id) => (int) $id)->all();
		$counts = $this->venueService->getVenueCountsByOwnerIds($ownerIds);
		foreach ($paginator->items() as $vendor) {
			$vendor->setAttribute('venues_count', $vendor->user_id ? (int) ($counts[(int) $vendor->user_id] ?? 0) : 0);
		}

		return $paginator;
	}

	public function getVendor(int|string $id): ?Vendor
	{
		return $this->vendorRepo->find($id);
	}

	public function getVendorByApiKeyHash(string $hash): ?Vendor
	{
		return $this->vendorRepo->findByApiKeyHash(strtolower(trim($hash)));
	}

	public function createVendor(array $data): array
	{
		return DB::transaction(function () use ($data) {
			if (!empty($data['create_user'])) {
				$user = $this->userService->createUser([
					'name' => $data['user_name'] ?? ($data['contact_name'] ?? $data['name']),
					'email' => $data['user_email'] ?? ($data['contact_email'] ?? null),
					'password' => $data['user_password'],
					'role_id' => 'media_owner',
					'permission_type' => 'role',
				]);
				$data['user_id'] = $user->id;
			}

			$keyData = $this->generateApiKey();
			$data['api_key_hash'] = $keyData['hash'];
			$data['api_key_prefix'] = $keyData['prefix'];
			unset($data['create_user'], $data['user_name'], $data['user_email'], $data['user_password']);

			if (!empty($data['code'])) {
				$data['code'] = strtoupper(trim($data['code']));
				$vendor = $this->vendorRepo->create($data);
			} else {
				$vendor = CodeGenerator::createWithRetry(function () use ($data) {
					$data['code'] = $this->generateUniqueVendorCode($data['name'] ?? 'Vendor');
					return $this->vendorRepo->create($data);
				});
			}

			return [
				'vendor' => $this->getVendor($vendor->id) ?? $vendor,
				'plain_api_key' => $keyData['plain_key'],
			];
		});
	}

	public function updateVendor(int|string $id, array $data): ?Vendor
	{
		return DB::transaction(function () use ($id, $data) {
			$existing = $this->getVendor($id);
			if (!$existing) {
				return null;
			}

			if (!empty($code = $data['code'] ?? null)) {
				$data['code'] = strtoupper(trim($code));
			}

			// Prevent overriding apiKey or altering user linkage through regular update
			unset($data['api_key_hash'], $data['api_key_prefix'], $data['user_id'], $data['create_user'], $data['user_name'], $data['user_email'], $data['user_password']);

			$this->vendorRepo->update($id, $data);

			if ($existing->user_id && !empty($data['contact_name']) && $data['contact_name'] !== $existing->contact_name) {
				$this->userService->updateUser((int) $existing->user_id, ['name' => $data['contact_name']]);
			}

			$apiKeyHash = $existing->api_key_hash;
			DB::afterCommit(fn () => PlaylistCacheHelper::evictVendorAuth($apiKeyHash));

			return $this->getVendor($id);
		});
	}

	public function deleteVendor(int|string $id): bool
	{
		$existing = $this->getVendor($id);
		if (!$existing) {
			return false;
		}

		if ($existing->user_id) {
			$counts = $this->venueService->getVenueCountsByOwnerIds([(int) $existing->user_id]);
			$venueCount = (int) ($counts[(int) $existing->user_id] ?? 0);
			if ($venueCount > 0) {
				throw new \DomainException("Cannot delete vendor: linked media owner still has {$venueCount} venue(s). Reassign or delete them first.");
			}
		}

		return DB::transaction(function () use ($id, $existing) {
			$this->vendorRepo->update($id, ['user_id' => null]);
			$deleted = $this->vendorRepo->delete($id);

			if ($deleted && $existing->api_key_hash) {
				$apiKeyHash = $existing->api_key_hash;
				DB::afterCommit(fn () => PlaylistCacheHelper::evictVendorAuth($apiKeyHash));
			}

			return $deleted;
		});
	}

	public function regenerateApiKey(int|string $id): ?array
	{
		return DB::transaction(function () use ($id) {
			$vendor = $this->getVendor($id);
			if (!$vendor) {
				return null;
			}

			$oldHash = $vendor->api_key_hash;
			$keyData = $this->generateApiKey();
			$this->vendorRepo->update($id, [
				'api_key_hash' => $keyData['hash'],
				'api_key_prefix' => $keyData['prefix'],
			]);

			if ($oldHash) {
				DB::afterCommit(fn () => PlaylistCacheHelper::evictVendorAuth($oldHash));
			}

			return [
				'vendor' => $this->getVendor($id),
				'plain_api_key' => $keyData['plain_key'],
			];
		});
	}

	protected function generateApiKey(): array
	{
		$prefix = config('vendor.api_key_prefix', 'dooh_live_');

		return HmacKeyUtil::generatePrefixedKey($prefix);
	}

	protected function generateUniqueVendorCode(string $name): string
	{
		$base = CodeGenerator::buildSlugBase('VND', $name ?: 'VENDOR', 20);
		$existing = $this->vendorRepo->getCodesByPrefix($base);

		return CodeGenerator::nextUniqueCode($base, $existing);
	}
}
