<?php

namespace Modules\Vendor\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateVendorRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		$vendorId = $this->route('id') ?? $this->input('id');

		return array_merge(StoreVendorRequest::sharedRules(), [
			'code' => ['nullable', 'string', 'max:64', Rule::unique('vendors', 'code')->ignore($vendorId)],
			'name' => ['sometimes', 'required', 'string', 'max:255'],
		]);
	}
}
