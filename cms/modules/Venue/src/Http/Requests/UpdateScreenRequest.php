<?php

namespace Modules\Venue\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateScreenRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		$screenId = $this->route('id')
			?? $this->route('screen')
			?? (is_numeric($this->route('id_or_action')) ? $this->route('id_or_action') : null)
			?? (is_numeric($this->route('controller')) ? $this->route('controller') : null);

		return array_merge([
			'venue_id' => ['sometimes', 'required', 'integer', Rule::exists('venues', 'id')->whereNull('deleted_at')],
			'name' => ['sometimes', 'required', 'string', 'max:255'],
			'code' => ['nullable', 'string', 'max:64', Rule::unique('screens', 'code')->ignore($screenId)->whereNull('deleted_at')],
			'resolution_width' => ['sometimes', 'required', 'integer', 'min:100', 'max:15360'],
			'resolution_height' => ['sometimes', 'required', 'integer', 'min:100', 'max:8640'],
		], StoreScreenRequest::commonRules());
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
