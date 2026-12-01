<?php

namespace Modules\Core\Support;

use Illuminate\Support\Facades\Redis;

class PlaylistCacheHelper
{
	public static function evictKeys(array $keys): void
	{
		$uniqueKeys = array_values(array_unique(array_filter($keys, fn ($k) => is_string($k) && $k !== '')));
		if (empty($uniqueKeys)) {
			return;
		}

		try {
			Redis::del($uniqueKeys);
		} catch (\Throwable) {
			// Non-blocking cache eviction failure
		}
	}

	public static function evictVenue(int|string $venueId): void
	{
		self::evictKeys(["playlist:venue:{$venueId}"]);
	}

	public static function evictVendorAuth(?string $apiKeyHash): void
	{
		if (!empty($apiKeyHash)) {
			self::evictKeys(['vendor:auth:' . strtolower(trim($apiKeyHash))]);
		}
	}

	public static function evictTargets(array $venueIds = [], array $screenIds = [], array $screenCodes = [], array $vendorHashes = []): void
	{
		$keys = [];
		foreach (array_filter($venueIds) as $id) {
			$keys[] = "playlist:venue:{$id}";
		}
		foreach (array_filter($screenIds) as $id) {
			$keys[] = "playlist:screen:{$id}";
		}
		foreach ($screenCodes as $code) {
			if (!empty($code)) {
				$keys[] = 'screen:auth:' . strtoupper(trim((string) $code));
			}
		}
		foreach ($vendorHashes as $hash) {
			if (!empty($hash)) {
				$keys[] = 'vendor:auth:' . strtolower(trim((string) $hash));
			}
		}

		self::evictKeys($keys);
	}
}
