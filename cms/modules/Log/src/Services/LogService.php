<?php

namespace Modules\Log\Services;

use Carbon\Carbon;
use Modules\Core\Support\MongoFilterHelper;
use Modules\Creative\Repositories\Interfaces\CreativeRepositoryInterface;
use Modules\Delivery\Repositories\Interfaces\CampaignRepositoryInterface;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;
use Modules\Log\Repositories\Interfaces\TrackingLogRepositoryInterface;
use Modules\Venue\Repositories\Interfaces\ScreenRepositoryInterface;
use Modules\Venue\Repositories\Interfaces\VenueRepositoryInterface;

class LogService
{
	private const MAX_EXPORT_ROWS = 10000;

	public function __construct(
		protected TrackingLogRepositoryInterface $trackingLogRepo,
		protected CampaignRepositoryInterface $campaignRepo,
		protected LineItemRepositoryInterface $lineItemRepo,
		protected VenueRepositoryInterface $venueRepo,
		protected ScreenRepositoryInterface $screenRepo,
		protected CreativeRepositoryInterface $creativeRepo
	) {}

	public function listTrackingLogs(array $filters = []): array
	{
		[$queryFilters] = $this->resolveQueryFilters($filters);
		$timezone = (string) config('app.timezone', 'Asia/Ho_Chi_Minh');
		$page = max(1, (int) ($filters['page'] ?? 1));
		$perPage = min(100, max(10, (int) ($filters['per_page'] ?? 25)));

		$paginated = $this->trackingLogRepo->paginateFiltered($queryFilters, $timezone, $page, $perPage);
		$enriched = $this->enrichRows($paginated['items'], $timezone);

		return [
			'data' => $enriched,
			'pagination' => [
				'total' => $paginated['total'],
				'current_page' => $paginated['current_page'],
				'per_page' => $paginated['per_page'],
				'last_page' => $paginated['last_page'],
			],
		];
	}

	public function buildCsvExport(array $filters = []): array
	{
		[$queryFilters, $dateFrom, $dateTo] = $this->resolveQueryFilters($filters);
		$timezone = (string) config('app.timezone', 'Asia/Ho_Chi_Minh');
		$rawRows = $this->trackingLogRepo->fetchForExport($queryFilters, $timezone, self::MAX_EXPORT_ROWS);
		$rows = $this->enrichRows($rawRows, $timezone);

		$headers = ['Played At (' . $timezone . ')', 'Event', 'Line Item Code', 'Line Item Name', 'Screen Code', 'Screen Name', 'Venue Name', 'Creative', 'IP', 'Client Hash'];
		$csvRows = array_map(fn (array $r) => [
			$r['played_at'],
			strtoupper($r['event_type']),
			$r['line_item_code'],
			$r['line_item_name'],
			$r['screen_code'],
			$r['screen_name'],
			$r['venue_name'],
			$r['creative_name'] ?? '',
			$r['ip'],
			$r['client_hash'],
		], $rows);

		return [
			'filename' => "dooh-proof-of-play-{$dateFrom}-to-{$dateTo}.csv",
			'headers' => $headers,
			'rows' => $csvRows,
		];
	}

	protected function enrichRows(array $rows, string $timezone): array
	{
		if (empty($rows)) {
			return [];
		}

		$lineItemIds = array_values(array_unique(array_filter(array_map(fn ($r) => (int) ($r['line_item_id'] ?? 0), $rows))));
		$venueIds = array_values(array_unique(array_filter(array_map(fn ($r) => (int) ($r['venue_id'] ?? 0), $rows))));
		$screenIds = array_values(array_unique(array_filter(array_map(fn ($r) => (int) ($r['screen_id'] ?? 0), $rows))));
		$creativeIds = array_values(array_unique(array_filter(array_map(fn ($r) => (int) ($r['creative_id'] ?? 0), $rows))));

		$lineItems = $this->lineItemRepo->findMinimalByIds($lineItemIds, ['id', 'code', 'name'])->keyBy('id');
		$venues = $this->venueRepo->findMinimalByIds($venueIds, ['id', 'code', 'name'])->keyBy('id');
		$screens = $this->screenRepo->findMinimalByIds($screenIds, ['id', 'code', 'name'])->keyBy('id');
		$creatives = $this->creativeRepo->findMinimalByIds($creativeIds, ['id', 'name', 'type'])->keyBy('id');

		return array_map(function (array $row) use ($lineItems, $venues, $screens, $creatives, $timezone) {
			$li = $lineItems->get((int) ($row['line_item_id'] ?? 0));
			$v = $venues->get((int) ($row['venue_id'] ?? 0));
			$s = $screens->get((int) ($row['screen_id'] ?? 0));
			$cr = !empty($row['creative_id']) ? $creatives->get((int) $row['creative_id']) : null;

			$epochMs = (int) ($row['epoch_ms'] ?? 0);
			$playedAt = $epochMs > 0
				? Carbon::createFromTimestampMs($epochMs, $timezone)->format('Y-m-d H:i:s')
				: (!empty($row['timestamp']) ? Carbon::parse((string) $row['timestamp'])->setTimezone($timezone)->format('Y-m-d H:i:s') : '');

			return [
				'id' => (string) ($row['id'] ?? $row['client_hash'] ?? ''),
				'played_at' => $playedAt,
				'timestamp' => (string) ($row['timestamp'] ?? ''),
				'event_type' => (string) ($row['event_type'] ?? ''),
				'line_item_id' => (int) ($row['line_item_id'] ?? 0),
				'line_item_code' => (string) ($li->code ?? "LI-{$row['line_item_id']}"),
				'line_item_name' => (string) ($li->name ?? "Line Item #{$row['line_item_id']}"),
				'venue_id' => (int) ($row['venue_id'] ?? 0),
				'venue_name' => (string) ($v->name ?? "Venue #{$row['venue_id']}"),
				'screen_id' => (int) ($row['screen_id'] ?? 0),
				'screen_code' => (string) ($s->code ?? ($row['screen_id'] ? "SCR-{$row['screen_id']}" : '—')),
				'screen_name' => (string) ($s->name ?? ($row['screen_id'] ? "Screen #{$row['screen_id']}" : '—')),
				'creative_id' => $row['creative_id'] ?? null,
				'creative_name' => $cr ? (string) $cr->name : ($row['creative_id'] ? "Creative #{$row['creative_id']}" : null),
				'creative_type' => $cr ? (string) $cr->type : null,
				'ip' => (string) ($row['ip'] ?? ''),
				'user_agent' => (string) ($row['user_agent'] ?? ''),
				'client_hash' => (string) ($row['client_hash'] ?? ''),
			];
		}, $rows);
	}

	protected function resolveQueryFilters(array $filters): array
	{
		$dateTo = !empty($filters['date_to']) ? (string) $filters['date_to'] : now()->toDateString();
		$dateFrom = !empty($filters['date_from']) ? (string) $filters['date_from'] : now()->subDays(6)->toDateString();
		if ($dateFrom > $dateTo) {
			[$dateFrom, $dateTo] = [$dateTo, $dateFrom];
		}
		$query = ['date_from' => $dateFrom, 'date_to' => $dateTo];

		foreach (['event_type', 'creative_id', 'search'] as $key) {
			if (!empty($filters[$key])) {
				$query[$key] = $filters[$key];
			}
		}

		if (!empty($filters['line_item_id'])) {
			MongoFilterHelper::narrowFilterIds($query, 'line_item_ids', [(int) $filters['line_item_id']]);
		}
		if (!empty($filters['screen_id'])) {
			MongoFilterHelper::narrowFilterIds($query, 'screen_ids', [(int) $filters['screen_id']]);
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
}
