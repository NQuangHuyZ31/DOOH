<?php

namespace Modules\Report\Services;

use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Modules\Creative\Repositories\Interfaces\CreativeRepositoryInterface;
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
		protected CreativeRepositoryInterface $creativeRepo
	) {}

	public function getOverview(array $filters = []): array
	{
		[$queryFilters, $dateFrom, $dateTo] = $this->resolveQueryFilters($filters);
		$rows = $this->dailyReportRepo->queryFiltered($queryFilters);

		[$totalImp, $totalComp, $activeScreens, $activeLineItems, $byDate] = $this->summarizeRows($rows);
		$completionRate = $this->calcRate($totalComp, $totalImp);

		// Compute previous period of equal length for growth comparison
		$fromCarbon = Carbon::parse($dateFrom);
		$toCarbon = Carbon::parse($dateTo);
		$spanDays = max(1, (int) $fromCarbon->diffInDays($toCarbon) + 1);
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
		$rawHourly = $this->dailyReportRepo->aggregateHourlyFromRawLogs($queryFilters, $timezone);
		$hourlyTrend = array_map(fn (array $h) => [
			'hour' => (int) $h['hour'],
			'label' => sprintf('%02d:00', (int) $h['hour']),
			'impressions' => (int) $h['impressions'],
			'completes' => (int) $h['completes'],
			'completion_rate' => $this->calcRate((int) $h['completes'], (int) $h['impressions']),
		], $rawHourly);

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

		if ($groupBy === 'creative') {
			return $this->buildCreativeBreakdown($queryFilters);
		}

		$rows = $this->dailyReportRepo->queryFiltered($queryFilters);

		$campaigns = $this->campaignRepo->all(['id', 'code', 'name', 'total_budget'])->keyBy('id');
		$lineItems = $this->lineItemRepo->all(['id', 'campaign_id', 'code', 'name', 'target_impressions', 'daily_impression_cap'])->keyBy('id');
		$venues = $this->venueRepo->all(['id', 'code', 'name', 'city_province', 'venue_type'])->keyBy('id');
		$screens = $this->screenRepo->all(['id', 'venue_id', 'code', 'name', 'orientation'])->keyBy('id');

		if ($groupBy === 'city') {
			return empty($rows) ? [] : $this->buildCityBreakdown($rows, $venues);
		}

		// Seed zero-delivery entities so unplayed line items, campaigns, venues, and screens remain visible
		$buckets = $this->seedZeroBuckets($groupBy, $filters, $queryFilters, $campaigns, $lineItems, $venues, $screens);
		foreach ($rows as $row) {
			$liId = (int) ($row['line_item_id'] ?? 0);
			$venueId = (int) ($row['venue_id'] ?? 0);
			$screenId = (int) ($row['screen_id'] ?? 0);
			$campaignId = (int) ($lineItems->get($liId)->campaign_id ?? 0);

			$entityId = match ($groupBy) {
				'campaign' => $campaignId,
				'venue' => $venueId,
				'screen' => $screenId,
				default => $liId,
			};
			if ($entityId <= 0) {
				continue;
			}
			$buckets[$entityId]['impressions'] = ($buckets[$entityId]['impressions'] ?? 0) + (int) ($row['impressions'] ?? 0);
			$buckets[$entityId]['completes'] = ($buckets[$entityId]['completes'] ?? 0) + (int) ($row['completes'] ?? 0);
		}

		$campaignTargets = [];
		foreach ($lineItems as $li) {
			$cid = (int) $li->campaign_id;
			$campaignTargets[$cid] = ($campaignTargets[$cid] ?? 0) + (int) ($li->target_impressions ?? 0);
		}

		$result = [];
		foreach ($buckets as $id => $bucket) {
			$imp = $bucket['impressions'];
			$comp = $bucket['completes'];
			$meta = $this->resolveEntityMeta($groupBy, $id, $campaigns, $lineItems, $venues, $screens, $campaignTargets);
			$target = $meta['target_impressions'];
			$progress = $target !== null && $target > 0 ? round(min(100, ($imp / $target) * 100), 1) : null;
			$budget = $meta['total_budget'] ?? null;

			$result[] = [
				'id' => $id,
				'code' => $meta['code'],
				'name' => $meta['name'],
				'secondary_label' => $meta['secondary_label'],
				'impressions' => $imp,
				'completes' => $comp,
				'completion_rate' => $this->calcRate($comp, $imp),
				'target_impressions' => $target,
				'progress_percent' => $progress,
				'estimated_spend' => $budget !== null && $progress !== null ? round($budget * ($progress / 100), 0) : null,
			];
		}

		usort($result, fn (array $a, array $b) => ($b['impressions'] <=> $a['impressions']) ?: ($a['id'] <=> $b['id']));

		return $result;
	}

	protected function seedZeroBuckets(string $groupBy, array $filters, array $queryFilters, $campaigns, $lineItems, $venues, $screens): array
	{
		$buckets = [];
		$allowedLineItemIds = isset($queryFilters['line_item_ids']) ? array_flip($queryFilters['line_item_ids']) : null;
		$allowedVenueIds = isset($queryFilters['venue_ids']) ? array_flip($queryFilters['venue_ids']) : null;
		$allowedScreenIds = isset($queryFilters['screen_ids']) ? array_flip($queryFilters['screen_ids']) : null;

		if ($groupBy === 'line_item') {
			foreach ($lineItems as $li) {
				$id = (int) $li->id;
				if ($allowedLineItemIds !== null && !isset($allowedLineItemIds[$id])) {
					continue;
				}
				$buckets[$id] = ['impressions' => 0, 'completes' => 0];
			}
		} elseif ($groupBy === 'campaign') {
			$allowedCampaignIds = null;
			if (!empty($filters['campaign_id'])) {
				$allowedCampaignIds = [(int) $filters['campaign_id'] => true];
			} elseif ($allowedLineItemIds !== null) {
				$allowedCampaignIds = [];
				foreach ($lineItems as $li) {
					if (isset($allowedLineItemIds[(int) $li->id])) {
						$allowedCampaignIds[(int) $li->campaign_id] = true;
					}
				}
			}
			foreach ($campaigns as $c) {
				$id = (int) $c->id;
				if ($allowedCampaignIds !== null && !isset($allowedCampaignIds[$id])) {
					continue;
				}
				$buckets[$id] = ['impressions' => 0, 'completes' => 0];
			}
		} elseif ($groupBy === 'venue') {
			foreach ($venues as $v) {
				$id = (int) $v->id;
				if ($allowedVenueIds !== null && !isset($allowedVenueIds[$id])) {
					continue;
				}
				$buckets[$id] = ['impressions' => 0, 'completes' => 0];
			}
		} elseif ($groupBy === 'screen') {
			foreach ($screens as $s) {
				$id = (int) $s->id;
				if ($allowedScreenIds !== null && !isset($allowedScreenIds[$id])) {
					continue;
				}
				if ($allowedVenueIds !== null && !isset($allowedVenueIds[(int) $s->venue_id])) {
					continue;
				}
				$buckets[$id] = ['impressions' => 0, 'completes' => 0];
			}
		}

		return $buckets;
	}

	public function buildCsvExport(array $filters = [], string $groupBy = 'line_item', string $exportMode = 'summary'): array
	{
		[$queryFilters, $dateFrom, $dateTo] = $this->resolveQueryFilters($filters);

		if ($exportMode === 'daily_detail') {
			return $this->buildDailyDetailCsv($queryFilters, $dateFrom, $dateTo);
		}

		$rows = $this->getBreakdown($filters, $groupBy);
		$headers = ['ID', 'Code', 'Name', 'Context', 'Impressions', 'Completes', 'Completion Rate (%)', 'Target Impressions', 'Progress (%)', 'Estimated Spend'];
		$csvRows = array_map(fn (array $r) => [
			$r['id'], $r['code'], $r['name'], $r['secondary_label'] ?? '', $r['impressions'], $r['completes'], $r['completion_rate'], $r['target_impressions'] ?? '', $r['progress_percent'] ?? '', $r['estimated_spend'] ?? '',
		], $rows);

		return ['filename' => "dooh-report-{$groupBy}-{$dateFrom}-to-{$dateTo}.csv", 'headers' => $headers, 'rows' => $csvRows];
	}

	protected function buildDailyDetailCsv(array $queryFilters, string $dateFrom, string $dateTo): array
	{
		$rows = $this->dailyReportRepo->queryFiltered($queryFilters);
		$lineItems = $this->lineItemRepo->all(['id', 'code', 'name'])->keyBy('id');
		$venues = $this->venueRepo->all(['id', 'code', 'name', 'city_province'])->keyBy('id');
		$screens = $this->screenRepo->all(['id', 'code', 'name'])->keyBy('id');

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

	protected function buildCityBreakdown(array $rows, $venues): array
	{
		$buckets = [];
		foreach ($rows as $row) {
			$v = $venues->get((int) ($row['venue_id'] ?? 0));
			$city = trim((string) ($v->city_province ?? '')) ?: 'Unknown';
			if (!isset($buckets[$city])) {
				$buckets[$city] = ['impressions' => 0, 'completes' => 0, 'venues' => []];
			}
			$buckets[$city]['impressions'] += (int) ($row['impressions'] ?? 0);
			$buckets[$city]['completes'] += (int) ($row['completes'] ?? 0);
			if (!empty($row['venue_id'])) {
				$buckets[$city]['venues'][(int) $row['venue_id']] = true;
			}
		}

		$result = [];
		$idx = 1;
		foreach ($buckets as $city => $b) {
			$result[] = [
				'id' => $idx++,
				'code' => strtoupper(preg_replace('/[^A-Za-z0-9]+/', '-', $city) ?: 'CITY'),
				'name' => $city,
				'secondary_label' => count($b['venues']) . ' venue(s)',
				'impressions' => $b['impressions'],
				'completes' => $b['completes'],
				'completion_rate' => $this->calcRate($b['completes'], $b['impressions']),
				'target_impressions' => null,
				'progress_percent' => null,
				'estimated_spend' => null,
			];
		}

		usort($result, fn (array $a, array $b) => $b['impressions'] <=> $a['impressions']);

		return $result;
	}

	protected function buildCreativeBreakdown(array $queryFilters): array
	{
		$timezone = (string) config('app.timezone', 'Asia/Ho_Chi_Minh');
		$rawBuckets = $this->dailyReportRepo->aggregateByCreativeFromRawLogs($queryFilters, $timezone);
		if (empty($rawBuckets)) {
			return [];
		}

		$creatives = $this->creativeRepo->all(['id', 'name', 'type', 'duration_seconds'])->keyBy('id');
		$result = [];
		foreach ($rawBuckets as $b) {
			$id = (int) $b['creative_id'];
			$cr = $creatives->get($id);
			$imp = (int) $b['impressions'];
			$comp = (int) $b['completes'];
			$typeLabel = $cr ? strtoupper((string) $cr->type) . ($cr->duration_seconds ? " • {$cr->duration_seconds}s" : '') : null;

			$result[] = [
				'id' => $id,
				'code' => "CR-{$id}",
				'name' => (string) ($cr->name ?? "Creative #{$id}"),
				'secondary_label' => $typeLabel,
				'impressions' => $imp,
				'completes' => $comp,
				'completion_rate' => $this->calcRate($comp, $imp),
				'target_impressions' => null,
				'progress_percent' => null,
				'estimated_spend' => null,
			];
		}

		usort($result, fn (array $a, array $b) => $b['impressions'] <=> $a['impressions']);

		return $result;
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
		$query = ['date_from' => $dateFrom, 'date_to' => $dateTo];

		if (!empty($filters['campaign_id'])) {
			$query['line_item_ids'] = $this->lineItemRepo->all(['id', 'campaign_id'], ['campaign_id' => (int) $filters['campaign_id']])->pluck('id')->map(fn ($v) => (int) $v)->all();
		}
		if (!empty($filters['line_item_id'])) {
			$liId = (int) $filters['line_item_id'];
			$query['line_item_ids'] = isset($query['line_item_ids']) ? array_values(array_intersect($query['line_item_ids'], [$liId])) : [$liId];
		}
		if (!empty($filters['venue_id'])) {
			$query['venue_ids'] = [(int) $filters['venue_id']];
		}
		if (!empty($filters['screen_id'])) {
			$query['screen_ids'] = [(int) $filters['screen_id']];
		}

		$user = auth()->user();
		if ($user && method_exists($user, 'hasRole') && !$user->hasRole('super_admin')) {
			if ($user->hasRole('media_owner')) {
				$ownedVenueIds = $this->venueRepo->all(['id'])->pluck('id')->map(fn ($v) => (int) $v)->all();
				$query['venue_ids'] = isset($query['venue_ids']) ? array_values(array_intersect($query['venue_ids'], $ownedVenueIds)) : $ownedVenueIds;
			} elseif ($user->hasRole('advertiser')) {
				$ownedCampaignIds = $this->campaignRepo->all(['id', 'user_id'])->where('user_id', $user->id)->pluck('id')->all();
				$ownedLiIds = empty($ownedCampaignIds) ? [] : $this->lineItemRepo->all(['id', 'campaign_id'])->whereIn('campaign_id', $ownedCampaignIds)->pluck('id')->map(fn ($v) => (int) $v)->all();
				$query['line_item_ids'] = isset($query['line_item_ids']) ? array_values(array_intersect($query['line_item_ids'], $ownedLiIds)) : $ownedLiIds;
			}
		}

		return [$query, $dateFrom, $dateTo];
	}

	protected function resolveEntityMeta(string $groupBy, int $id, $campaigns, $lineItems, $venues, $screens, array $campaignTargets): array
	{
		if ($groupBy === 'campaign') {
			$c = $campaigns->get($id);
			return [
				'code' => (string) ($c->code ?? "CMP-{$id}"),
				'name' => (string) ($c->name ?? "Campaign #{$id}"),
				'secondary_label' => $c && $c->total_budget !== null ? 'Budget: ' . number_format((float) $c->total_budget, 0) : null,
				'target_impressions' => isset($campaignTargets[$id]) && $campaignTargets[$id] > 0 ? $campaignTargets[$id] : null,
				'total_budget' => $c && $c->total_budget !== null ? (float) $c->total_budget : null,
			];
		}
		if ($groupBy === 'venue') {
			$v = $venues->get($id);
			return ['code' => (string) ($v->code ?? "VNU-{$id}"), 'name' => (string) ($v->name ?? "Venue #{$id}"), 'secondary_label' => $v?->city_province ?: $v?->venue_type, 'target_impressions' => null];
		}
		if ($groupBy === 'screen') {
			$s = $screens->get($id);
			$venue = $s ? $venues->get($s->venue_id) : null;
			return ['code' => (string) ($s->code ?? "SCR-{$id}"), 'name' => (string) ($s->name ?? "Screen #{$id}"), 'secondary_label' => $venue?->name ?? ($s?->orientation ? strtoupper($s->orientation) : null), 'target_impressions' => null];
		}

		$li = $lineItems->get($id);
		$campaign = $li ? $campaigns->get($li->campaign_id) : null;
		return [
			'code' => (string) ($li->code ?? "LI-{$id}"),
			'name' => (string) ($li->name ?? "Line Item #{$id}"),
			'secondary_label' => $campaign?->name,
			'target_impressions' => $li && $li->target_impressions !== null ? (int) $li->target_impressions : null,
		];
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
