<?php

namespace Modules\Venue\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateVenueRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		$venueId = $this->route('id')
			?? $this->route('venue')
			?? (is_numeric($this->route('controller')) ? $this->route('controller') : null)
			?? (is_numeric($this->route('id_or_action')) ? $this->route('id_or_action') : null);

		return array_merge([
			'code' => ['nullable', 'string', 'max:64', Rule::unique('venues', 'code')->ignore($venueId)->whereNull('deleted_at')],
			'name' => ['sometimes', 'required', 'string', 'max:255'],
		], StoreVenueRequest::commonRules());
	}
}
