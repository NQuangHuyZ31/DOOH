<?php

namespace Modules\Core\Support;

use Carbon\Carbon;

class MongoFilterHelper
{
	public static function applyEpochDateRange($query, array $filters, string $timezone, string $column = 'epoch_ms'): void
	{
		if (!empty($filters['date_from'])) {
			$startMs = Carbon::createFromFormat('Y-m-d', (string) $filters['date_from'], $timezone)->startOfDay()->getTimestampMs();
			$query->where($column, '>=', $startMs);
		}
		if (!empty($filters['date_to'])) {
			$endMs = Carbon::createFromFormat('Y-m-d', (string) $filters['date_to'], $timezone)->endOfDay()->getTimestampMs();
			$query->where($column, '<=', $endMs);
		}
	}

	public static function applyIdFilters($query, array $filters, array $map = ['line_item_ids' => 'line_item_id', 'venue_ids' => 'venue_id', 'screen_ids' => 'screen_id']): bool
	{
		foreach ($map as $filterKey => $col) {
			if (!isset($filters[$filterKey])) {
				continue;
			}
			$ids = array_values(array_map('intval', (array) $filters[$filterKey]));
			if (empty($ids)) {
				return false;
			}
			$query->whereIn($col, $ids);
		}

		return true;
	}

	public static function narrowFilterIds(array &$query, string $key, array $ids): void
	{
		$query[$key] = isset($query[$key]) ? array_values(array_intersect($query[$key], $ids)) : $ids;
	}

	public static function applyRoleScope(array &$query, callable $resolveOwnedVenueIds, callable $resolveOwnedLineItemIds): void
	{
		$user = auth()->user();
		if (!$user || !method_exists($user, 'hasRole') || $user->hasRole('super_admin')) {
			return;
		}
		if ($user->hasRole('media_owner')) {
			self::narrowFilterIds($query, 'venue_ids', $resolveOwnedVenueIds($user));
		} elseif ($user->hasRole('advertiser')) {
			self::narrowFilterIds($query, 'line_item_ids', $resolveOwnedLineItemIds($user));
		}
	}
}
