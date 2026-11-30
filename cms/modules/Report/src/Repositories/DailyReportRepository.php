<?php

namespace Modules\Report\Repositories;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Modules\Core\Repositories\BaseRepository;
use Modules\Report\Models\DailyAggregatedReport;
use Modules\Report\Repositories\Interfaces\DailyReportRepositoryInterface;

class DailyReportRepository extends BaseRepository implements DailyReportRepositoryInterface
{
	public function __construct(DailyAggregatedReport $model)
	{
		parent::__construct($model);
	}

	public function queryFiltered(array $filters = []): array
	{
		$query = $this->newQuery();

		if (!empty($filters['date_from'])) {
			$query->where('date', '>=', (string) $filters['date_from']);
		}
		if (!empty($filters['date_to'])) {
			$query->where('date', '<=', (string) $filters['date_to']);
		}
		if (!$this->applyIdFilters($query, $filters)) {
			return [];
		}

		return $query->orderBy('date', 'asc')->get(['date', 'line_item_id', 'venue_id', 'screen_id', 'impressions', 'completes'])->map(fn ($row) => [
			'date' => (string) ($row->date ?? ''),
			'line_item_id' => (int) ($row->line_item_id ?? 0),
			'venue_id' => (int) ($row->venue_id ?? 0),
			'screen_id' => (int) ($row->screen_id ?? 0),
			'impressions' => (int) ($row->impressions ?? 0),
			'completes' => (int) ($row->completes ?? 0),
		])->all();
	}

	public function aggregateHourlyFromRawLogs(array $filters, string $timezone): array
	{
		$hours = [];
		for ($h = 0; $h < 24; $h++) {
			$hours[$h] = ['hour' => $h, 'impressions' => 0, 'completes' => 0];
		}

		foreach ($this->fetchRawLogs($filters, $timezone, ['event_type', 'epoch_ms']) as $row) {
			$epochMs = (int) ($row['epoch_ms'] ?? 0);
			if ($epochMs <= 0) {
				continue;
			}
			$hour = (int) Carbon::createFromTimestampMs($epochMs, $timezone)->format('G');
			if (($row['event_type'] ?? '') === 'imp') {
				$hours[$hour]['impressions'] += 1;
			} elseif (($row['event_type'] ?? '') === 'complete') {
				$hours[$hour]['completes'] += 1;
			}
		}

		return array_values($hours);
	}

	public function aggregateByCreativeFromRawLogs(array $filters, string $timezone): array
	{
		$buckets = [];
		foreach ($this->fetchRawLogs($filters, $timezone, ['event_type', 'creative_id']) as $row) {
			$creativeId = (int) ($row['creative_id'] ?? 0);
			if ($creativeId <= 0) {
				continue;
			}
			if (!isset($buckets[$creativeId])) {
				$buckets[$creativeId] = ['creative_id' => $creativeId, 'impressions' => 0, 'completes' => 0];
			}
			if (($row['event_type'] ?? '') === 'imp') {
				$buckets[$creativeId]['impressions'] += 1;
			} elseif (($row['event_type'] ?? '') === 'complete') {
				$buckets[$creativeId]['completes'] += 1;
			}
		}

		return array_values($buckets);
	}

	protected function fetchRawLogs(array $filters, string $timezone, array $columns): array
	{
		$query = DB::connection('mongodb')->table('tracking_logs');

		if (!empty($filters['date_from'])) {
			$startMs = Carbon::createFromFormat('Y-m-d', (string) $filters['date_from'], $timezone)->startOfDay()->getTimestampMs();
			$query->where('epoch_ms', '>=', $startMs);
		}
		if (!empty($filters['date_to'])) {
			$endMs = Carbon::createFromFormat('Y-m-d', (string) $filters['date_to'], $timezone)->endOfDay()->getTimestampMs();
			$query->where('epoch_ms', '<=', $endMs);
		}
		if (!$this->applyIdFilters($query, $filters)) {
			return [];
		}

		return $query->get($columns)->map(fn ($row) => is_array($row) ? $row : (array) $row)->all();
	}

	protected function applyIdFilters($query, array $filters): bool
	{
		foreach (['line_item_ids' => 'line_item_id', 'venue_ids' => 'venue_id', 'screen_ids' => 'screen_id'] as $filterKey => $col) {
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
}
