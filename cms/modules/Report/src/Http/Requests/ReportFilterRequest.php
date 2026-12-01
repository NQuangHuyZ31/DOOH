<?php

namespace Modules\Report\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ReportFilterRequest extends FormRequest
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
			'campaign_id' => ['nullable', 'integer', 'min:1'],
			'line_item_id' => ['nullable', 'integer', 'min:1'],
			'venue_id' => ['nullable', 'integer', 'min:1'],
			'screen_id' => ['nullable', 'integer', 'min:1'],
			'group_by' => ['nullable', 'string', 'in:line_item,campaign,venue,screen,city,creative'],
			'export_mode' => ['nullable', 'string', 'in:summary,daily_detail'],
			'search' => ['nullable', 'string', 'max:100'],
		];
	}
}
