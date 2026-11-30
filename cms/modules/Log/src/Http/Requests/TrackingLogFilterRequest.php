<?php

namespace Modules\Log\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TrackingLogFilterRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		return [
			'date_from' => ['nullable', 'date_format:Y-m-d'],
			'date_to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:date_from'],
			'event_type' => ['nullable', 'string', 'in:imp,complete'],
			'line_item_id' => ['nullable', 'integer', 'min:1'],
			'screen_id' => ['nullable', 'integer', 'min:1'],
			'creative_id' => ['nullable', 'integer', 'min:1'],
			'search' => ['nullable', 'string', 'max:100'],
			'page' => ['nullable', 'integer', 'min:1'],
			'per_page' => ['nullable', 'integer', 'min:10', 'max:100'],
		];
	}
}
