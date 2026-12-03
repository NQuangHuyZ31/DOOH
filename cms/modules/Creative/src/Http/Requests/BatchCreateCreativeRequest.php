<?php

namespace Modules\Creative\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Modules\Creative\Http\Requests\Concerns\ValidatesCreativeMediaUrl;

class BatchCreateCreativeRequest extends FormRequest
{
	use ValidatesCreativeMediaUrl;

	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		return array_merge(['items' => ['required', 'array', 'min:1', 'max:20']], CreateCreativeRequest::itemRules('items.*.'));
	}

	public function withValidator($validator): void
	{
		$validator->after(function ($validator) {
			$items = $this->input('items', []);
			if (!is_array($items)) return;

			foreach ($items as $idx => $item) {
				$this->validateMediaUrlForType($validator, (string) ($item['type'] ?? ''), (string) ($item['media_url'] ?? ''), "items.{$idx}.media_url", "Item #{$idx}: ");
			}
		});
	}
}
