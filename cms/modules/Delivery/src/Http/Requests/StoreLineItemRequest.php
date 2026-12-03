<?php

namespace Modules\Delivery\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Modules\Core\Services\MetadataService;
use Modules\Delivery\Http\Requests\Concerns\ValidatesLineItemConstraints;

class StoreLineItemRequest extends FormRequest
{
	use ValidatesLineItemConstraints;
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		return [
			'campaign_id' => ['required', 'integer', 'exists:campaigns,id'],
			'creative_id' => ['nullable', 'integer', 'exists:creatives,id'],
			'creative_ids' => ['nullable', 'array'],
			'creative_ids.*' => ['integer', 'exists:creatives,id'],
			'creatives' => ['nullable', 'array'],
			'creatives.*.id' => ['required_with:creatives', 'integer', 'exists:creatives,id'],
			'creatives.*.weight' => ['nullable', 'integer', 'min:1', 'max:100'],
			'code' => ['nullable', 'string', 'max:64', Rule::unique('line_items', 'code')->whereNull('deleted_at')],
			'name' => ['required', 'string', 'max:255'],
			'priority' => ['nullable', 'integer', 'between:1,10'],
			'pacing_mode' => ['nullable', 'in:evenly,asap'],
			'orientation' => ['nullable', Rule::in(MetadataService::enumValues('orientations'))],
			'start_date' => ['required', 'date'],
			'end_date' => ['required', 'date', 'after_or_equal:start_date'],
			'target_impressions' => ['nullable', 'integer', 'min:1'],
			'daily_impression_cap' => ['nullable', 'integer', 'min:1'],
			'status' => ['nullable', 'in:draft,active,paused,completed'],
			'venue_ids' => ['nullable', 'array'],
			'venue_ids.*' => ['integer', 'exists:venues,id'],
			'screen_ids' => ['nullable', 'array'],
			'screen_ids.*' => ['integer', 'exists:screens,id'],
		];
	}

	public function withValidator($validator): void
	{
		$validator->after(fn ($v) => $this->validateLineItemConstraints($v));
	}
}
