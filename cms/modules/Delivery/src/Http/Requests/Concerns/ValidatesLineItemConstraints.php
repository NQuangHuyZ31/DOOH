<?php

namespace Modules\Delivery\Http\Requests\Concerns;

use Illuminate\Validation\Validator;
use Modules\Core\Support\DisplaySpecHelper;
use Modules\Creative\Services\CreativeService;
use Modules\Delivery\Models\LineItem;
use Modules\Delivery\Services\DeliveryService;
use Modules\Venue\Services\ScreenService;

trait ValidatesLineItemConstraints
{
	protected function validateLineItemConstraints(Validator $validator, ?LineItem $existing = null): void
	{
		$this->validateFlightDatesWithinCampaign($validator, $existing);
		$this->validateCapBounds($validator, $existing);
		$this->validateOrientationCompatibility($validator, $existing);
	}

	protected function validateFlightDatesWithinCampaign(Validator $validator, ?LineItem $existing): void
	{
		$campaignId = $this->input('campaign_id', $existing?->campaign_id);
		if (!$campaignId) {
			return;
		}

		$campaign = app(DeliveryService::class)->getCampaign($campaignId);
		if (!$campaign) {
			return;
		}

		$startDate = $this->input('start_date', $existing?->start_date?->toDateString());
		$endDate = $this->input('end_date', $existing?->end_date?->toDateString());
		$campStart = $campaign->start_date?->toDateString();
		$campEnd = $campaign->end_date?->toDateString();

		if ($startDate && $campStart && $startDate < $campStart) {
			$validator->errors()->add('start_date', "Line item start date cannot be before campaign start date ({$campStart}).");
		}
		if ($endDate && $campEnd && $endDate > $campEnd) {
			$validator->errors()->add('end_date', "Line item end date cannot be after campaign end date ({$campEnd}).");
		}
	}

	protected function validateCapBounds(Validator $validator, ?LineItem $existing): void
	{
		$dailyCap = $this->has('daily_impression_cap') ? $this->input('daily_impression_cap') : $existing?->daily_impression_cap;
		$totalCap = $this->has('target_impressions') ? $this->input('target_impressions') : $existing?->target_impressions;

		if ($dailyCap !== null && $totalCap !== null && (int) $dailyCap > (int) $totalCap) {
			$validator->errors()->add('daily_impression_cap', 'Daily impression cap cannot exceed total target impressions.');
		}
	}

	protected function validateOrientationCompatibility(Validator $validator, ?LineItem $existing): void
	{
		$orientation = $this->input('orientation', $existing?->orientation ?? 'landscape');
		if ($orientation === 'custom') {
			return;
		}

		$screenIds = $this->has('screen_ids') ? $this->input('screen_ids', []) : ($existing ? $existing->screens->pluck('id')->all() : []);
		if (!empty($screenIds)) {
			foreach (app(ScreenService::class)->getScreensByIds($screenIds) as $screen) {
				if ($screen->orientation !== $orientation && $screen->orientation !== 'custom') {
					$validator->errors()->add('screen_ids', "Screen '{$screen->name}' ({$screen->orientation}) is incompatible with line item orientation ({$orientation}).");
				}
			}
		}

		$hasCreativeInput = $this->has('creatives') || $this->has('creative_ids') || $this->has('creative_id');
		$allCrIds = $hasCreativeInput
			? array_filter(array_unique(array_merge(
				$this->input('creative_ids', []),
				array_column($this->input('creatives', []), 'id'),
				$this->input('creative_id') ? [$this->input('creative_id')] : []
			)))
			: ($existing ? $existing->creatives->pluck('id')->all() : []);

		if (!empty($allCrIds)) {
			foreach (app(CreativeService::class)->getCreativesByIds($allCrIds) as $cr) {
				$crOrientation = DisplaySpecHelper::deriveOrientation((int) ($cr->width ?: 1920), (int) ($cr->height ?: 1080));
				if ($crOrientation !== $orientation) {
					$validator->errors()->add('creatives', "Creative '{$cr->name}' ({$crOrientation}) is incompatible with line item orientation ({$orientation}).");
				}
			}
		}
	}
}
