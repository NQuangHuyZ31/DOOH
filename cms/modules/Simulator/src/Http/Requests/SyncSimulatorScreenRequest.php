<?php

namespace Modules\Simulator\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SyncSimulatorScreenRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		return [
			'code' => ['required', 'string', 'max:64'],
			'secret_key' => ['required', 'string', 'max:128'],
		];
	}
}
