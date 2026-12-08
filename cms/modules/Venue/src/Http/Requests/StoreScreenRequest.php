<?php

namespace Modules\Venue\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Modules\Core\Services\MetadataService;

class StoreScreenRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public static function commonRules(): array
	{
		return [
			'sub_location' => ['nullable', 'string', 'max:255'],
			'screen_type' => ['nullable', 'string', 'max:64', Rule::in(MetadataService::enumValues('screen_types'))],
			'physical_width_m' => ['nullable', 'numeric', 'min:0'],
			'physical_height_m' => ['nullable', 'numeric', 'min:0'],
			'pixel_pitch_mm' => ['nullable', 'numeric', 'min:0'],
			'brightness_nits' => ['nullable', 'integer', 'min:0'],
			'has_audio' => ['nullable', 'boolean'],
			'loop_duration_seconds' => ['nullable', 'integer', 'min:10', 'max:3600'],
			'default_slot_seconds' => ['nullable', 'integer', 'min:5', 'max:300'],
			'hardware_device_uid' => ['nullable', 'string', 'max:128'],
			'status' => ['nullable', 'in:active,inactive,maintenance'],
		];
	}

	public function rules(): array
	{
		return array_merge([
			'venue_id' => ['required', 'integer', Rule::exists('venues', 'id')->whereNull('deleted_at')],
			'name' => ['required', 'string', 'max:255'],
			'code' => ['nullable', 'string', 'max:64', Rule::unique('screens', 'code')->whereNull('deleted_at')],
			'resolution_width' => ['required', 'integer', 'min:100', 'max:15360'],
			'resolution_height' => ['required', 'integer', 'min:100', 'max:8640'],
		], self::commonRules());
	}

	public function withValidator($validator): void
	{
		$validator->after(function ($v) {
			$loop = $this->input('loop_duration_seconds');
			$slot = $this->input('default_slot_seconds');
			if ($loop !== null && $slot !== null && (int) $slot > (int) $loop) {
				$v->errors()->add('default_slot_seconds', 'Default slot duration cannot exceed loop duration.');
			}
		});
	}
}
