<?php

namespace Modules\Delivery\Http\Requests\Concerns;

use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;
use Modules\Core\Services\MetadataService;
use Modules\Core\Support\DisplaySpecHelper;
use Modules\Creative\Services\CreativeService;
use Modules\Delivery\Models\LineItem;
use Modules\Delivery\Services\DeliveryService;
use Modules\Venue\Services\ScreenService;

trait ValidatesLineItemConstraints
{
	protected function lineItemRules(bool $isUpdate = false, ?int $ignoreId = null, string $prefix = ''): array
	{
		$req = $isUpdate ? ['sometimes', 'required'] : ['required'];
		$codeRule = Rule::unique('line_items', 'code')->whereNull('deleted_at');
		if ($ignoreId) {
			$codeRule->ignore($ignoreId);
		}

		return [
			"{$prefix}campaign_id" => [...$req, 'integer', Rule::exists('campaigns', 'id')->whereNull('deleted_at')],
			"{$prefix}name" => [...$req, 'string', 'max:255'],
			"{$prefix}code" => ['nullable', 'string', 'max:64', $codeRule],
			"{$prefix}priority" => ['nullable', 'integer', 'between:1,10'],
			"{$prefix}pacing_mode" => ['nullable', 'in:evenly,asap'],
			"{$prefix}orientation" => ['nullable', Rule::in(MetadataService::enumValues('orientations'))],
			"{$prefix}start_date" => [...$req, 'date'],
			"{$prefix}end_date" => $isUpdate ? ['sometimes', 'required', 'date'] : ['required', 'date', "after_or_equal:{$prefix}start_date"],
			"{$prefix}target_impressions" => ['nullable', 'integer', 'min:1'],
			"{$prefix}daily_impression_cap" => ['nullable', 'integer', 'min:1'],
			"{$prefix}status" => ['nullable', 'in:draft,active,paused,completed'],
			"{$prefix}screen_ids" => ['nullable', 'array'],
			"{$prefix}screen_ids.*" => ['integer', Rule::exists('screens', 'id')->whereNull('deleted_at')],
			"{$prefix}creative_ids" => ['nullable', 'array'],
			"{$prefix}creative_ids.*" => ['integer', Rule::exists('creatives', 'id')->whereNull('deleted_at')],
			"{$prefix}creatives" => ['nullable', 'array'],
			"{$prefix}creatives.*.id" => ["required_with:{$prefix}creatives", 'integer', Rule::exists('creatives', 'id')->whereNull('deleted_at')],
			"{$prefix}creatives.*.weight" => ['nullable', 'integer', 'min:1', 'max:100'],
		];
	}

	protected function validateLineItemConstraints(Validator $validator, ?LineItem $existing = null, ?array $payload = null, string $prefix = ''): void
	{
		$data = $payload ?? $this->all();
		$this->checkFlightDates($validator, $data, $existing, $prefix);
		$this->checkCapBounds($validator, $data, $existing, $prefix);
		$this->checkResourcesAndOrientation($validator, $data, $existing, $prefix);
	}

	private function checkFlightDates(Validator $validator, array $data, ?LineItem $existing, string $prefix): void
	{
		$start = $data['start_date'] ?? $existing?->start_date?->toDateString();
		$end = $data['end_date'] ?? $existing?->end_date?->toDateString();

		if ($start && $end && $end < $start) {
			$validator->errors()->add("{$prefix}end_date", 'Line item end date must be on or after start date.');
		}

		$campaignId = $data['campaign_id'] ?? $existing?->campaign_id;
		if (!$campaignId) return;

		$campaign = app(DeliveryService::class)->getCampaign($campaignId);
		if (!$campaign) {
			$validator->errors()->add("{$prefix}campaign_id", 'Selected campaign does not exist or you do not have access to it.');
			return;
		}

		$campStart = $campaign->start_date?->toDateString();
		$campEnd = $campaign->end_date?->toDateString();
		if ($start && $campStart && $start < $campStart) {
			$validator->errors()->add("{$prefix}start_date", "Line item start date cannot be before campaign start date ({$campStart}).");
		}
		if ($end && $campEnd && $end > $campEnd) {
			$validator->errors()->add("{$prefix}end_date", "Line item end date cannot be after campaign end date ({$campEnd}).");
		}
	}

	private function checkCapBounds(Validator $validator, array $data, ?LineItem $existing, string $prefix): void
	{
		$daily = array_key_exists('daily_impression_cap', $data) ? $data['daily_impression_cap'] : $existing?->daily_impression_cap;
		$total = array_key_exists('target_impressions', $data) ? $data['target_impressions'] : $existing?->target_impressions;

		if ($daily !== null && $total !== null && (int) $daily > (int) $total) {
			$validator->errors()->add("{$prefix}daily_impression_cap", 'Daily impression cap cannot exceed total target impressions.');
		}
	}

	private function checkResourcesAndOrientation(Validator $validator, array $data, ?LineItem $existing, string $prefix): void
	{
		$orientation = $data['orientation'] ?? $existing?->orientation ?? 'landscape';

		$rawScreenIds = array_key_exists('screen_ids', $data) ? ($data['screen_ids'] ?? []) : ($existing?->screens->pluck('id')->all() ?? []);
		$screenIds = array_values(array_unique(array_filter(array_map('intval', (array) $rawScreenIds))));

		if (!empty($screenIds)) {
			$screens = app(ScreenService::class)->getScreensByIds($screenIds);
			if ($screens->count() < count($screenIds)) {
				$validator->errors()->add("{$prefix}screen_ids", 'One or more selected screens do not exist or you do not have access to them.');
			} elseif ($orientation !== 'custom') {
				foreach ($screens as $screen) {
					if ($screen->orientation !== $orientation && $screen->orientation !== 'custom') {
						$validator->errors()->add("{$prefix}screen_ids", "Screen '{$screen->name}' ({$screen->orientation}) is incompatible with line item orientation ({$orientation}).");
					}
				}
			}
		}

		$hasCreativeInput = array_key_exists('creatives', $data) || array_key_exists('creative_ids', $data);
		$rawCrIds = $hasCreativeInput
			? array_merge((array) ($data['creative_ids'] ?? []), array_column((array) ($data['creatives'] ?? []), 'id'))
			: ($existing?->creatives->pluck('id')->all() ?? []);
		$crIds = array_values(array_unique(array_filter(array_map('intval', $rawCrIds))));

		if (empty($crIds)) return;

		$creatives = app(CreativeService::class)->getCreativesByIds($crIds);
		if ($creatives->count() < count($crIds)) {
			$validator->errors()->add("{$prefix}creatives", 'One or more selected creatives do not exist or you do not have access to them.');
			return;
		}

		foreach ($creatives as $cr) {
			if ($cr->status === 'rejected') {
				$validator->errors()->add("{$prefix}creatives", "Creative '{$cr->name}' is rejected and cannot be attached to a line item.");
				continue;
			}
			if ($orientation !== 'custom' && $cr->width && $cr->height) {
				$crOrientation = DisplaySpecHelper::deriveOrientation((int) $cr->width, (int) $cr->height);
				if ($crOrientation !== $orientation) {
					$validator->errors()->add("{$prefix}creatives", "Creative '{$cr->name}' ({$crOrientation}) is incompatible with line item orientation ({$orientation}).");
				}
			}
		}
	}
}
