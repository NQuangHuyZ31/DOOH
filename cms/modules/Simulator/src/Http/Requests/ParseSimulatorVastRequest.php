<?php

namespace Modules\Simulator\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ParseSimulatorVastRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		return [
			'url' => ['required', 'url', 'starts_with:https://'],
		];
	}
}
