<?php

namespace Modules\Core\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PresignUploadRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		return [
			'filename' => ['required', 'string', 'max:255'],
			'content_type' => ['required', 'string', 'max:120'],
			'folder' => ['nullable', 'string', 'max:64'],
			'file_size' => ['nullable', 'integer', 'min:1', 'max:104857600'],
		];
	}
}
