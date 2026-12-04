<?php

namespace Modules\Report\Services;

use Modules\Creative\Repositories\Interfaces\CreativeRepositoryInterface;
use Modules\Delivery\Repositories\Interfaces\CampaignRepositoryInterface;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;
use Modules\Report\Repositories\Interfaces\DailyReportRepositoryInterface;
use Modules\Venue\Repositories\Interfaces\ScreenRepositoryInterface;
use Modules\Venue\Repositories\Interfaces\VenueRepositoryInterface;

class ReportBreakdownService
{
	public function __construct(
		protected DailyReportRepositoryInterface $dailyReportRepo,
		protected CampaignRepositoryInterface $campaignRepo,
		protected LineItemRepositoryInterface $lineItemRepo,
		protected VenueRepositoryInterface $venueRepo,
		protected ScreenRepositoryInterface $screenRepo,
		protected CreativeRepositoryInterface $creativeRepo
	) {}

	public function build(array $filters, array $queryFilters, string $groupBy = 'line_item'): array
	{
		if ($groupBy === 'creative') {
			return $this->buildCreativeBreakdown($queryFilters);
		}

		$rows = $this->dailyReportRepo->queryFiltered($queryFilters);

		if ($groupBy === 'city') {
			return empty($rows) ? [] : $this->buildCityBreakdown($rows);
		}

		// Load only the MySQL tables required for the requested dimension
		$campaigns = in_array($groupBy, ['campaign', 'line_item'], true) ? $this->campaignRepo->all(['id', 'code', 'name', 'total_budget'])->keyBy('id') : collect();
		$lineItems = in_array($groupBy, ['campaign', 'line_item'], true) ? $this->lineItemRepo->all(['id', 'campaign_id', 'code', 'name', 'target_impressions'])->keyBy('id') : collect();
		$venues = in_array($groupBy, ['venue', 'screen'], true) ? $this->venueRepo->all(['id', 'code', 'name', 'city_province', 'venue_type'])->keyBy('id') : collect();
		$screens = $groupBy === 'screen' ? $this->screenRepo->all(['id', 'venue_id', 'code', 'name', 'orientation'])->keyBy('id') : collect();

		$buckets = $this->seedZeroBuckets($groupBy, $filters, $queryFilters, $campaigns, $lineItems, $venues, $screens);
		foreach ($rows as $row) {
			$entityId = match ($groupBy) {
				'campaign' => (int) ($lineItems->get((int) ($row['line_item_id'] ?? 0))->campaign_id ?? 0),
				'venue' => (int) ($row['venue_id'] ?? 0),
				'screen' => (int) ($row['screen_id'] ?? 0),
				default => (int) ($row['line_item_id'] ?? 0),
			};
			if ($entityId <= 0) {
				continue;
			}
			$buckets[$entityId]['impressions'] = ($buckets[$entityId]['impressions'] ?? 0) + (int) ($row['impressions'] ?? 0);
			$buckets[$entityId]['completes'] = ($buckets[$entityId]['completes'] ?? 0) + (int) ($row['completes'] ?? 0);
		}

		$campaignTargets = [];
		if ($groupBy === 'campaign') {
			foreach ($lineItems as $li) {
				$cid = (int) $li->campaign_id;
				$campaignTargets[$cid] = ($campaignTargets[$cid] ?? 0) + (int) ($li->target_impressions ?? 0);
			}
		}

		$result = [];
		foreach ($buckets as $id => $bucket) {
			$meta = $this->resolveEntityMeta($groupBy, $id, $campaigns, $lineItems, $venues, $screens, $campaignTargets);
			$result[] = $this->formatRow($id, $meta['code'], $meta['name'], $meta['secondary_label'], $bucket['impressions'], $bucket['completes'], $meta['target_impressions'], $meta['total_budget'] ?? null);
		}

		return $this->sortRows($result);
	}

	protected function buildCityBreakdown(array $rows): array
	{
		$venueIds = array_values(array_unique(array_filter(array_map(fn ($r) => (int) ($r['venue_id'] ?? 0), $rows))));
		$venues = $this->venueRepo->findMinimalByIds($venueIds, ['id', 'city_province'])->keyBy('id');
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
			$code = strtoupper(preg_replace('/[^A-Za-z0-9]+/', '-', $city) ?: 'CITY');
			$result[] = $this->formatRow($idx++, $code, $city, count($b['venues']) . ' venue(s)', $b['impressions'], $b['completes']);
		}

		return $this->sortRows($result);
	}

	protected function buildCreativeBreakdown(array $queryFilters): array
	{
		$timezone = (string) config('app.timezone', 'Asia/Ho_Chi_Minh');
		$rawBuckets = $this->dailyReportRepo->aggregateByCreativeFromRawLogs($queryFilters, $timezone);
		if (empty($rawBuckets)) {
			return [];
		}

		$creativeIds = array_values(array_unique(array_filter(array_map(fn ($b) => (int) ($b['creative_id'] ?? 0), $rawBuckets))));
		$creatives = $this->creativeRepo->findMinimalByIds($creativeIds, ['id', 'name', 'type', 'duration_seconds'])->keyBy('id');
		$result = [];
		foreach ($rawBuckets as $b) {
			$id = (int) $b['creative_id'];
			$cr = $creatives->get($id);
			$typeLabel = $cr ? strtoupper((string) $cr->type) . ($cr->duration_seconds ? " • {$cr->duration_seconds}s" : '') : null;
			$result[] = $this->formatRow($id, "CR-{$id}", (string) ($cr->name ?? "Creative #{$id}"), $typeLabel, (int) $b['impressions'], (int) $b['completes']);
		}

		return $this->sortRows($result);
	}

	protected function seedZeroBuckets(string $groupBy, array $filters, array $queryFilters, $campaigns, $lineItems, $venues, $screens): array
	{
		$buckets = [];
		$allowedLi = isset($queryFilters['line_item_ids']) ? array_flip($queryFilters['line_item_ids']) : null;
		$allowedVenue = isset($queryFilters['venue_ids']) ? array_flip($queryFilters['venue_ids']) : null;
		$allowedScreen = isset($queryFilters['screen_ids']) ? array_flip($queryFilters['screen_ids']) : null;

		if ($groupBy === 'line_item') {
			foreach ($lineItems as $li) {
				$id = (int) $li->id;
				if ($allowedLi === null || isset($allowedLi[$id])) {
					$buckets[$id] = ['impressions' => 0, 'completes' => 0];
				}
			}
		} elseif ($groupBy === 'campaign') {
			$allowedCmp = !empty($filters['campaign_id']) ? [(int) $filters['campaign_id'] => true] : null;
			if ($allowedCmp === null && $allowedLi !== null) {
				$allowedCmp = [];
				foreach ($lineItems as $li) {
					if (isset($allowedLi[(int) $li->id])) {
						$allowedCmp[(int) $li->campaign_id] = true;
					}
				}
			}
			foreach ($campaigns as $c) {
				$id = (int) $c->id;
				if ($allowedCmp === null || isset($allowedCmp[$id])) {
					$buckets[$id] = ['impressions' => 0, 'completes' => 0];
				}
			}
		} elseif ($groupBy === 'venue') {
			foreach ($venues as $v) {
				$id = (int) $v->id;
				if ($allowedVenue === null || isset($allowedVenue[$id])) {
					$buckets[$id] = ['impressions' => 0, 'completes' => 0];
				}
			}
		} elseif ($groupBy === 'screen') {
			foreach ($screens as $s) {
				$id = (int) $s->id;
				if (($allowedScreen === null || isset($allowedScreen[$id])) && ($allowedVenue === null || isset($allowedVenue[(int) $s->venue_id]))) {
					$buckets[$id] = ['impressions' => 0, 'completes' => 0];
				}
			}
		}

		return $buckets;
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

	protected function formatRow(int $id, string $code, string $name, ?string $secondaryLabel, int $impressions, int $completes, ?int $target = null, ?float $budget = null): array
	{
		$progress = $target !== null && $target > 0 ? round(min(100, ($impressions / $target) * 100), 1) : null;

		return [
			'id' => $id,
			'code' => $code,
			'name' => $name,
			'secondary_label' => $secondaryLabel,
			'impressions' => $impressions,
			'completes' => $completes,
			'completion_rate' => $impressions > 0 ? round(($completes / $impressions) * 100, 1) : 0.0,
			'target_impressions' => $target,
			'progress_percent' => $progress,
			'estimated_spend' => $budget !== null && $progress !== null ? round($budget * ($progress / 100), 0) : null,
		];
	}

	protected function sortRows(array $rows): array
	{
		usort($rows, fn (array $a, array $b) => ($b['impressions'] <=> $a['impressions']) ?: ($a['id'] <=> $b['id']));

		return $rows;
	}
}
