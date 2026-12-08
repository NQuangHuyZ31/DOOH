<?php

namespace Modules\User\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		$userId = (int) ($this->route('id') ?? $this->route('user') ?? 0);

		return [
			'name' => ['sometimes', 'required', 'string', 'max:255'],
			'email' => ['sometimes', 'required', 'string', 'email', 'max:255', Rule::unique('users', 'email')->ignore($userId)],
			'password' => ['nullable', 'string', 'min:8'],
			'permission_type' => ['sometimes', 'required', 'string', 'in:role,direct'],
			'role_id' => ['nullable', 'required_if:permission_type,role', 'integer', 'exists:roles,id'],
			'vendor_id' => [
				'nullable',
				'integer',
				Rule::exists('vendors', 'id')->whereNull('deleted_at')->where(function ($query) use ($userId) {
					$query->whereNull('user_id')->orWhere('user_id', $userId);
				}),
			],
			'direct_permissions' => ['nullable', 'required_if:permission_type,direct', 'array'],
			'direct_permissions.*' => ['string', 'exists:permissions,name'],
		];
	}

	public function messages(): array
	{
		return [
			'vendor_id.exists' => 'Selected vendor does not exist or is already linked to another account.',
		];
	}
}
