<?php

namespace Modules\Creative\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Modules\Creative\Http\Requests\Concerns\ValidatesCreativeMediaUrl;

class CreateCreativeRequest extends FormRequest
{
	use ValidatesCreativeMediaUrl;

	public function authorize(): bool
	{
		return true;
	}

	public static function itemRules(string $prefix = ''): array
	{
		$typeField = "{$prefix}type";

		return [
			"{$prefix}name" => ['required', 'string', 'max:255'],
			"{$prefix}type" => ['required', 'in:video,image,html5,vast'],
			"{$prefix}status" => ['nullable', 'in:draft,pending_review,approved,rejected'],
			"{$prefix}media_url" => ['required', 'string'],
			"{$prefix}thumbnail_url" => ['nullable', 'string'],
			"{$prefix}width" => ["required_unless:{$typeField},vast", 'nullable', 'integer', 'min:100', 'max:10000'],
			"{$prefix}height" => ["required_unless:{$typeField},vast", 'nullable', 'integer', 'min:100', 'max:10000'],
			"{$prefix}duration_seconds" => ['nullable', 'integer', 'min:0', 'max:300'],
			"{$prefix}file_size_bytes" => ['nullable', 'integer', 'min:0'],
			"{$prefix}mime_type" => ['nullable', 'string', 'max:100'],
		];
	}

	public function rules(): array
	{
		return array_merge(self::itemRules(), [
			'code' => ['nullable', 'string', 'max:64', Rule::unique('creatives', 'code')->whereNull('deleted_at')],
			'aspect_ratio' => ['nullable', 'string', 'max:32'],
			'metadata' => ['nullable', 'array'],
		]);
	}

	public function withValidator($validator): void
	{
		$validator->after(function ($validator) {
			$this->validateMediaUrlForType($validator, (string) $this->input('type'), (string) $this->input('media_url'));
		});
	}
}
