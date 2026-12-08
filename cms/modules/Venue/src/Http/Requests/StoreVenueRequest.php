<?php

namespace Modules\Venue\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreVenueRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public static function commonRules(): array
	{
		$timeRule = ['nullable', 'string', 'regex:/^\d{2}:\d{2}(:\d{2})?$/'];

		return [
			'venue_type' => ['nullable', 'string', 'max:64'],
			'media_owner_id' => ['nullable', 'integer', Rule::exists('users', 'id')->whereNull('deleted_at')],
			'address' => ['nullable', 'string', 'max:255'],
			'ward' => ['nullable', 'string', 'max:100'],
			'district' => ['nullable', 'string', 'max:100'],
			'city_province' => ['nullable', 'string', 'max:100'],
			'country_code' => ['nullable', 'string', 'size:2'],
			'latitude' => ['nullable', 'numeric', 'between:-90,90'],
			'longitude' => ['nullable', 'numeric', 'between:-180,180'],
			'opening_time' => $timeRule,
			'closing_time' => $timeRule,
			'is_24_7' => ['nullable', 'boolean'],
			'daily_traffic' => ['nullable', 'integer', 'min:0'],
			'contact_name' => ['nullable', 'string', 'max:100'],
			'contact_phone' => ['nullable', 'string', 'max:20'],
			'status' => ['nullable', 'in:active,inactive,maintenance'],
		];
	}

	public function rules(): array
	{
		return array_merge([
			'code' => ['nullable', 'string', 'max:64', Rule::unique('venues', 'code')->whereNull('deleted_at')],
			'name' => ['required', 'string', 'max:255'],
		], self::commonRules());
	}
}
