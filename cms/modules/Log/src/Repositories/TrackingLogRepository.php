<?php

namespace Modules\Log\Repositories;

use Modules\Core\Repositories\BaseRepository;
use Modules\Core\Support\MongoFilterHelper;
use Modules\Log\Models\TrackingLog;
use Modules\Log\Repositories\Interfaces\TrackingLogRepositoryInterface;

class TrackingLogRepository extends BaseRepository implements TrackingLogRepositoryInterface
{
	private const SELECT_COLUMNS = ['_id', 'event_type', 'venue_id', 'screen_id', 'line_item_id', 'creative_id', 'timestamp', 'epoch_ms', 'client_hash', 'ip', 'user_agent'];

	public function __construct(TrackingLog $model)
	{
		parent::__construct($model);
	}

	public function paginateFiltered(array $filters, string $timezone, int $page = 1, int $perPage = 25): array
	{
		$query = $this->buildFilteredQuery($filters, $timezone);
		if ($query === null) {
			return ['items' => [], 'total' => 0, 'current_page' => $page, 'per_page' => $perPage, 'last_page' => 1];
		}

		$total = (int) (clone $query)->count();
		$lastPage = max(1, (int) ceil($total / max(1, $perPage)));
		$safePage = min(max(1, $page), $lastPage);
		$items = $query->orderBy('epoch_ms', 'desc')->skip(($safePage - 1) * $perPage)->take($perPage)->get(self::SELECT_COLUMNS)->map(fn ($row) => $this->normalizeRow($row))->all();

		return [
			'items' => $items,
			'total' => $total,
			'current_page' => $safePage,
			'per_page' => $perPage,
			'last_page' => $lastPage,
		];
	}

	public function fetchForExport(array $filters, string $timezone, int $limit = 10000): array
	{
		$query = $this->buildFilteredQuery($filters, $timezone);
		if ($query === null) {
			return [];
		}

		return $query->orderBy('epoch_ms', 'desc')->take($limit)->get(self::SELECT_COLUMNS)->map(fn ($row) => $this->normalizeRow($row))->all();
	}

	protected function buildFilteredQuery(array $filters, string $timezone)
	{
		$query = $this->newQuery();
		MongoFilterHelper::applyEpochDateRange($query, $filters, $timezone);

		if (!empty($filters['event_type'])) {
			$query->where('event_type', (string) $filters['event_type']);
		}
		if (!empty($filters['creative_id'])) {
			$query->where('creative_id', (int) $filters['creative_id']);
		}
		if (!empty($filters['search'])) {
			$term = trim((string) $filters['search']);
			$query->where(function ($q) use ($term) {
				$q->where('client_hash', 'like', "%{$term}%")->orWhere('ip', 'like', "%{$term}%");
			});
		}

		return MongoFilterHelper::applyIdFilters($query, $filters) ? $query : null;
	}

	protected function normalizeRow($row): array
	{
		return [
			'id' => (string) ($row->_id ?? $row->client_hash ?? ''),
			'event_type' => (string) ($row->event_type ?? ''),
			'venue_id' => (int) ($row->venue_id ?? 0),
			'screen_id' => (int) ($row->screen_id ?? 0),
			'line_item_id' => (int) ($row->line_item_id ?? 0),
			'creative_id' => isset($row->creative_id) ? (int) $row->creative_id : null,
			'timestamp' => (string) ($row->timestamp ?? ''),
			'epoch_ms' => (int) ($row->epoch_ms ?? 0),
			'client_hash' => (string) ($row->client_hash ?? ''),
			'ip' => (string) ($row->ip ?? ''),
			'user_agent' => (string) ($row->user_agent ?? ''),
		];
	}
}
