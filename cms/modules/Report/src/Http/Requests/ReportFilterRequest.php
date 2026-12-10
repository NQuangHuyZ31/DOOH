<?php

namespace Modules\Report\Http\Requests;

use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class ReportFilterRequest extends FormRequest
{
	private const MAX_RANGE_DAYS = 90;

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

	public function withValidator(Validator $validator): void
	{
		$validator->after(function (Validator $v) {
			$from = $this->input('date_from');
			$to = $this->input('date_to');
			if (!$from || !$to || $v->errors()->hasAny(['date_from', 'date_to'])) {
				return;
			}
			$days = Carbon::createFromFormat('Y-m-d', (string) $from)->diffInDays(Carbon::createFromFormat('Y-m-d', (string) $to)) + 1;
			if ($days > self::MAX_RANGE_DAYS) {
				$v->errors()->add('date_to', 'Date range cannot exceed ' . self::MAX_RANGE_DAYS . ' days.');
			}
		});
	}
}
