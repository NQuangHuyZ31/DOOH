<?php

namespace Modules\Schedule\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ScheduleQueryRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		return [
			'month' => ['nullable', 'date_format:Y-m'],
			'screen_id' => ['nullable', 'integer', 'min:1'],
		];
	}
}
