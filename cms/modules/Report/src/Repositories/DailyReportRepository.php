<?php

namespace Modules\Report\Repositories;

use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Modules\Core\Repositories\BaseRepository;
use Modules\Core\Support\MongoFilterHelper;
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
		if (!empty($filters['date_from'])) $query->where('date', '>=', (string) $filters['date_from']);
		if (!empty($filters['date_to'])) $query->where('date', '<=', (string) $filters['date_to']);
		if (!MongoFilterHelper::applyIdFilters($query, $filters)) return [];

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
		$hours = array_map(fn (int $h) => ['hour' => $h, 'impressions' => 0, 'completes' => 0], range(0, 23));
		$groupId = ['$hour' => ['date' => ['$toDate' => '$epoch_ms'], 'timezone' => $timezone]];

		foreach ($this->aggregateRawTrackingLogs($filters, $timezone, ['epoch_ms' => ['$gt' => 0]], $groupId) as $row) {
			$hour = (int) ($row['_id'] ?? -1);
			if ($hour >= 0 && $hour < 24) {
				$hours[$hour] = ['hour' => $hour, 'impressions' => (int) ($row['impressions'] ?? 0), 'completes' => (int) ($row['completes'] ?? 0)];
			}
		}

		return $hours;
	}

	public function aggregateByCreativeFromRawLogs(array $filters, string $timezone): array
	{
		$rows = $this->aggregateRawTrackingLogs($filters, $timezone, ['creative_id' => ['$gt' => 0]], '$creative_id');

		return array_values(array_filter(array_map(fn (array $r) => ($id = (int) ($r['_id'] ?? 0)) > 0 ? [
			'creative_id' => $id, 'impressions' => (int) ($r['impressions'] ?? 0), 'completes' => (int) ($r['completes'] ?? 0),
		] : null, $rows)));
	}

	public function sumTotalsByLineItem(): array
	{
		$rows = $this->runAggregate($this->model->getTable(), [
			['$match' => ['line_item_id' => ['$gt' => 0]]],
			['$group' => ['_id' => '$line_item_id', 'impressions' => ['$sum' => '$impressions'], 'completes' => ['$sum' => '$completes']]],
		]);

		$totals = [];
		foreach ($rows as $row) {
			if (($id = (int) ($row['_id'] ?? 0)) > 0) {
				$totals[$id] = ['impressions' => (int) ($row['impressions'] ?? 0), 'completes' => (int) ($row['completes'] ?? 0)];
			}
		}

		return $totals;
	}

	protected function aggregateRawTrackingLogs(array $filters, string $timezone, array $match, mixed $groupId): array
	{
		foreach (['date_from' => ['$gte', 'startOfDay'], 'date_to' => ['$lte', 'endOfDay']] as $key => [$op, $bound]) {
			if (!empty($filters[$key])) {
				$match['epoch_ms'][$op] = Carbon::createFromFormat('Y-m-d', (string) $filters[$key], $timezone)->{$bound}()->getTimestampMs();
			}
		}
		foreach (['line_item_ids' => 'line_item_id', 'venue_ids' => 'venue_id', 'screen_ids' => 'screen_id'] as $key => $col) {
			if (!isset($filters[$key])) continue;
			$ids = array_values(array_map('intval', (array) $filters[$key]));
			if (empty($ids)) return [];
			$match[$col] = ['$in' => $ids];
		}

		return $this->runAggregate('tracking_logs', [
			['$match' => $match],
			['$group' => [
				'_id' => $groupId,
				'impressions' => ['$sum' => ['$cond' => [['$eq' => ['$event_type', 'imp']], 1, 0]]],
				'completes' => ['$sum' => ['$cond' => [['$eq' => ['$event_type', 'complete']], 1, 0]]],
			]],
		]);
	}

	protected function runAggregate(string $collection, array $pipeline): array
	{
		return array_map(
			fn ($doc) => json_decode(json_encode($doc), true) ?: [],
			iterator_to_array(DB::connection('mongodb')->getCollection($collection)->aggregate($pipeline), false)
		);
	}
}
