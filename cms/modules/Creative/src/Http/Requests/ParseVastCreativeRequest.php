<?php

namespace Modules\Creative\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ParseVastCreativeRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		return [
			'url' => ['required_without:xml', 'nullable', 'string'],
			'xml' => ['required_without:url', 'nullable', 'string'],
		];
	}
}
