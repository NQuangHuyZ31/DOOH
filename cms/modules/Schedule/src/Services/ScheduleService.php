<?php

namespace Modules\Schedule\Services;

use Carbon\Carbon;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;
use Modules\Venue\Services\ScreenService;

class ScheduleService
{
	public function __construct(protected ScreenService $screenService, protected LineItemRepositoryInterface $lineItemRepo) {}

	public function getMonthlySchedule(?string $month = null, ?int $screenId = null): array
	{
		$targetMonth = $month ?: now((string) config('app.timezone', 'Asia/Ho_Chi_Minh'))->format('Y-m');
		$start = Carbon::createFromFormat('Y-m', $targetMonth)->startOfMonth();
		$monthStart = $start->toDateString();
		$monthEnd = $start->copy()->endOfMonth()->toDateString();

		$filters = ['status' => 'active'];
		if ($screenId) {
			$filters['id'] = $screenId;
		}
		$screens = $this->screenService->listScreens($filters, 100)->items();
		$screenIds = array_map(fn ($s) => (int) $s->id, $screens);

		$byScreen = [];
		foreach ($this->lineItemRepo->getScheduledForRange($monthStart, $monthEnd, $screenIds) as $item) {
			$formatted = $this->formatLineItem($item);
			foreach ($item->screens as $scr) {
				$byScreen[(int) $scr->id][] = $formatted;
			}
		}

		return [
			'month' => $targetMonth,
			'days_in_month' => $start->daysInMonth,
			'screens' => array_values(array_map(fn ($s) => $this->formatScreen($s, $byScreen[(int) $s->id] ?? []), $screens)),
		];
	}

	protected function formatLineItem(object $item): array
	{
		$cmpStart = $item->campaign?->start_date?->toDateString();
		$cmpEnd = $item->campaign?->end_date?->toDateString();
		$start = $item->start_date?->toDateString() ?? '';
		$end = $item->end_date?->toDateString() ?? '';

		return [
			'id' => (int) $item->id,
			'code' => (string) $item->code,
			'name' => (string) $item->name,
			'campaign_id' => (int) $item->campaign_id,
			'campaign_name' => (string) ($item->campaign?->name ?? "Campaign #{$item->campaign_id}"),
			'start_date' => $cmpStart && $cmpStart > $start ? $cmpStart : $start,
			'end_date' => $cmpEnd && $cmpEnd < $end ? $cmpEnd : $end,
			'status' => (string) $item->status,
		];
	}

	protected function formatScreen(object $screen, array $items): array
	{
		$venue = $screen->venue;
		$hours = $venue?->is_24_7 ? '24/7' : trim(($venue?->opening_time ? substr((string) $venue->opening_time, 0, 5) : '06:00') . ' - ' . ($venue?->closing_time ? substr((string) $venue->closing_time, 0, 5) : '23:00'));

		return [
			'id' => (int) $screen->id,
			'code' => (string) $screen->code,
			'name' => (string) $screen->name,
			'venue_id' => (int) $screen->venue_id,
			'venue_name' => (string) ($venue?->name ?? "Venue #{$screen->venue_id}"),
			'operating_hours' => $hours,
			'items' => $items,
		];
	}
}
