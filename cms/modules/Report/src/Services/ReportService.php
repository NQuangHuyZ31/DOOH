<?php

namespace Modules\Report\Services;

use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Modules\Core\Support\MongoFilterHelper;
use Modules\Delivery\Repositories\Interfaces\CampaignRepositoryInterface;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;
use Modules\Report\Repositories\Interfaces\DailyReportRepositoryInterface;
use Modules\Venue\Repositories\Interfaces\ScreenRepositoryInterface;
use Modules\Venue\Repositories\Interfaces\VenueRepositoryInterface;

class ReportService
{
	public function __construct(
		protected DailyReportRepositoryInterface $dailyReportRepo,
		protected CampaignRepositoryInterface $campaignRepo,
		protected LineItemRepositoryInterface $lineItemRepo,
		protected VenueRepositoryInterface $venueRepo,
		protected ScreenRepositoryInterface $screenRepo,
		protected ReportBreakdownService $breakdownService
	) {}

	public function getOverview(array $filters = []): array
	{
		[$queryFilters, $dateFrom, $dateTo] = $this->resolveQueryFilters($filters);
		$rows = $this->dailyReportRepo->queryFiltered($queryFilters);

		[$totalImp, $totalComp, $activeScreens, $activeLineItems, $byDate] = $this->summarizeRows($rows);
		$completionRate = $this->calcRate($totalComp, $totalImp);

		// Compute previous period of equal length for growth comparison
		$fromCarbon = Carbon::parse($dateFrom);
		$spanDays = max(1, (int) $fromCarbon->diffInDays(Carbon::parse($dateTo)) + 1);
		$prevFilters = array_merge($queryFilters, [
			'date_from' => $fromCarbon->copy()->subDays($spanDays)->toDateString(),
			'date_to' => $fromCarbon->copy()->subDay()->toDateString(),
		]);
		[$prevImp, $prevComp] = $this->summarizeRows($this->dailyReportRepo->queryFiltered($prevFilters));
		$prevRate = $this->calcRate($prevComp, $prevImp);

		// Zero-fill every calendar day in range so outage days are clearly visible
		$dailyTrend = [];
		foreach (CarbonPeriod::create($dateFrom, $dateTo) as $day) {
			$d = $day->toDateString();
			$imp = $byDate[$d]['impressions'] ?? 0;
			$comp = $byDate[$d]['completes'] ?? 0;
			$dailyTrend[] = ['date' => $d, 'impressions' => $imp, 'completes' => $comp, 'completion_rate' => $this->calcRate($comp, $imp)];
		}

		$timezone = (string) config('app.timezone', 'Asia/Ho_Chi_Minh');
		$hourlyTrend = array_map(fn (array $h) => [
			'hour' => (int) $h['hour'],
			'label' => sprintf('%02d:00', (int) $h['hour']),
			'impressions' => (int) $h['impressions'],
			'completes' => (int) $h['completes'],
			'completion_rate' => $this->calcRate((int) $h['completes'], (int) $h['impressions']),
		], $this->dailyReportRepo->aggregateHourlyFromRawLogs($queryFilters, $timezone));

		return [
			'summary' => [
				'total_impressions' => $totalImp,
				'total_completes' => $totalComp,
				'completion_rate' => $completionRate,
				'active_screens' => $activeScreens,
				'active_line_items' => $activeLineItems,
				'impressions_growth_percent' => $this->calcGrowth($totalImp, $prevImp),
				'completes_growth_percent' => $this->calcGrowth($totalComp, $prevComp),
				'completion_rate_delta' => $prevImp > 0 ? round($completionRate - $prevRate, 1) : null,
				'date_from' => $dateFrom,
				'date_to' => $dateTo,
			],
			'daily_trend' => $dailyTrend,
			'hourly_trend' => $hourlyTrend,
		];
	}

	public function getBreakdown(array $filters = [], string $groupBy = 'line_item'): array
	{
		[$queryFilters] = $this->resolveQueryFilters($filters);

		return $this->breakdownService->build($filters, $queryFilters, $groupBy);
	}

	public function sumTotalsByLineItem(): array
	{
		return $this->dailyReportRepo->sumTotalsByLineItem();
	}

	public function buildCsvExport(array $filters = [], string $groupBy = 'line_item', string $exportMode = 'summary'): array
	{
		[$queryFilters, $dateFrom, $dateTo] = $this->resolveQueryFilters($filters);

		if ($exportMode === 'daily_detail') {
			return $this->buildDailyDetailCsv($queryFilters, $dateFrom, $dateTo);
		}

		$rows = $this->breakdownService->build($filters, $queryFilters, $groupBy);
		$headers = ['ID', 'Code', 'Name', 'Context', 'Impressions', 'Completes', 'Completion Rate (%)', 'Target Impressions', 'Progress (%)', 'Estimated Spend'];
		$csvRows = array_map(fn (array $r) => [
			$r['id'], $r['code'], $r['name'], $r['secondary_label'] ?? '', $r['impressions'], $r['completes'], $r['completion_rate'], $r['target_impressions'] ?? '', $r['progress_percent'] ?? '', $r['estimated_spend'] ?? '',
		], $rows);

		return ['filename' => "dooh-report-{$groupBy}-{$dateFrom}-to-{$dateTo}.csv", 'headers' => $headers, 'rows' => $csvRows];
	}

	protected function buildDailyDetailCsv(array $queryFilters, string $dateFrom, string $dateTo): array
	{
		$rows = $this->dailyReportRepo->queryFiltered($queryFilters);
		$liIds = array_values(array_unique(array_filter(array_map(fn ($r) => (int) ($r['line_item_id'] ?? 0), $rows))));
		$vIds = array_values(array_unique(array_filter(array_map(fn ($r) => (int) ($r['venue_id'] ?? 0), $rows))));
		$sIds = array_values(array_unique(array_filter(array_map(fn ($r) => (int) ($r['screen_id'] ?? 0), $rows))));

		$lineItems = $this->lineItemRepo->findMinimalByIds($liIds, ['id', 'code', 'name'])->keyBy('id');
		$venues = $this->venueRepo->findMinimalByIds($vIds, ['id', 'code', 'name', 'city_province'])->keyBy('id');
		$screens = $this->screenRepo->findMinimalByIds($sIds, ['id', 'code', 'name'])->keyBy('id');

		$headers = ['Date', 'Line Item Code', 'Line Item Name', 'Venue Code', 'Venue Name', 'City', 'Screen Code', 'Screen Name', 'Impressions', 'Completes', 'Completion Rate (%)'];
		$csvRows = array_map(function (array $row) use ($lineItems, $venues, $screens) {
			$li = $lineItems->get($row['line_item_id']);
			$v = $venues->get($row['venue_id']);
			$s = $screens->get($row['screen_id']);
			$imp = (int) $row['impressions'];
			$comp = (int) $row['completes'];
			return [
				$row['date'], $li->code ?? "LI-{$row['line_item_id']}", $li->name ?? "Line Item #{$row['line_item_id']}",
				$v->code ?? "VNU-{$row['venue_id']}", $v->name ?? "Venue #{$row['venue_id']}", $v->city_province ?? '',
				$s->code ?? "SCR-{$row['screen_id']}", $s->name ?? "Screen #{$row['screen_id']}", $imp, $comp, $this->calcRate($comp, $imp),
			];
		}, $rows);

		return ['filename' => "dooh-report-daily-detail-{$dateFrom}-to-{$dateTo}.csv", 'headers' => $headers, 'rows' => $csvRows];
	}

	protected function summarizeRows(array $rows): array
	{
		$totalImp = 0;
		$totalComp = 0;
		$screens = [];
		$lineItems = [];
		$byDate = [];

		foreach ($rows as $row) {
			$imp = (int) ($row['impressions'] ?? 0);
			$comp = (int) ($row['completes'] ?? 0);
			$date = (string) ($row['date'] ?? '');
			$totalImp += $imp;
			$totalComp += $comp;
			if (!empty($row['screen_id'])) {
				$screens[(int) $row['screen_id']] = true;
			}
			if (!empty($row['line_item_id'])) {
				$lineItems[(int) $row['line_item_id']] = true;
			}
			if ($date !== '') {
				$byDate[$date]['impressions'] = ($byDate[$date]['impressions'] ?? 0) + $imp;
				$byDate[$date]['completes'] = ($byDate[$date]['completes'] ?? 0) + $comp;
			}
		}

		return [$totalImp, $totalComp, count($screens), count($lineItems), $byDate];
	}

	protected function resolveQueryFilters(array $filters): array
	{
		$dateTo = !empty($filters['date_to']) ? (string) $filters['date_to'] : now()->toDateString();
		$dateFrom = !empty($filters['date_from']) ? (string) $filters['date_from'] : now()->subDays(6)->toDateString();
		if ($dateFrom > $dateTo) {
			[$dateFrom, $dateTo] = [$dateTo, $dateFrom];
		}
		$query = ['date_from' => $dateFrom, 'date_to' => $dateTo];

		if (!empty($filters['campaign_id'])) {
			$ids = $this->lineItemRepo->all(['id', 'campaign_id'], ['campaign_id' => (int) $filters['campaign_id']])->pluck('id')->map(fn ($v) => (int) $v)->all();
			MongoFilterHelper::narrowFilterIds($query, 'line_item_ids', $ids);
		}
		if (!empty($filters['line_item_id'])) {
			MongoFilterHelper::narrowFilterIds($query, 'line_item_ids', [(int) $filters['line_item_id']]);
		}
		if (!empty($filters['venue_id'])) {
			MongoFilterHelper::narrowFilterIds($query, 'venue_ids', [(int) $filters['venue_id']]);
		}
		if (!empty($filters['screen_id'])) {
			MongoFilterHelper::narrowFilterIds($query, 'screen_ids', [(int) $filters['screen_id']]);
		}
		if (!empty($filters['search'])) {
			$this->applySearchFilter($query, trim((string) $filters['search']), (string) ($filters['group_by'] ?? 'line_item'));
		}

		MongoFilterHelper::applyRoleScope(
			$query,
			fn () => $this->venueRepo->all(['id'])->pluck('id')->map(fn ($v) => (int) $v)->all(),
			function ($user) {
				$ownedCampaignIds = $this->campaignRepo->all(['id', 'user_id'])->where('user_id', $user->id)->pluck('id')->all();
				return empty($ownedCampaignIds) ? [] : $this->lineItemRepo->all(['id', 'campaign_id'])->whereIn('campaign_id', $ownedCampaignIds)->pluck('id')->map(fn ($v) => (int) $v)->all();
			}
		);

		return [$query, $dateFrom, $dateTo];
	}

	protected function applySearchFilter(array &$query, string $search, string $groupBy): void
	{
		if ($search === '') {
			return;
		}
		if ($groupBy === 'screen') {
			$ids = $this->screenRepo->all(['id'], ['search' => $search])->pluck('id')->map(fn ($v) => (int) $v)->all();
			MongoFilterHelper::narrowFilterIds($query, 'screen_ids', $ids);
		} elseif ($groupBy === 'campaign') {
			$campaignIds = $this->campaignRepo->all(['id'], ['search' => $search])->pluck('id')->all();
			$liIds = empty($campaignIds) ? [] : $this->lineItemRepo->all(['id', 'campaign_id'])->whereIn('campaign_id', $campaignIds)->pluck('id')->map(fn ($v) => (int) $v)->all();
			MongoFilterHelper::narrowFilterIds($query, 'line_item_ids', $liIds);
		} elseif ($groupBy === 'venue') {
			$ids = $this->venueRepo->all(['id'], ['search' => $search])->pluck('id')->map(fn ($v) => (int) $v)->all();
			MongoFilterHelper::narrowFilterIds($query, 'venue_ids', $ids);
		} else {
			$ids = $this->lineItemRepo->all(['id'], ['search' => $search])->pluck('id')->map(fn ($v) => (int) $v)->all();
			MongoFilterHelper::narrowFilterIds($query, 'line_item_ids', $ids);
		}
	}

	protected function calcRate(int $completes, int $impressions): float
	{
		return $impressions > 0 ? round(($completes / $impressions) * 100, 1) : 0.0;
	}

	protected function calcGrowth(int $current, int $previous): ?float
	{
		return $previous > 0 ? round((($current - $previous) / $previous) * 100, 1) : null;
	}
}
