<?php

namespace Modules\Delivery\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Modules\Delivery\Http\Requests\Concerns\ValidatesLineItemConstraints;

class BatchStoreLineItemRequest extends FormRequest
{
	use ValidatesLineItemConstraints;

	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		return array_merge(
			['items' => ['required', 'array', 'min:1', 'max:50']],
			$this->lineItemRules(false, null, 'items.*.'),
		);
	}

	public function withValidator($validator): void
	{
		$validator->after(function ($v) {
			foreach ((array) $this->input('items', []) as $idx => $item) {
				if (is_array($item)) {
					$this->validateLineItemConstraints($v, null, $item, "items.{$idx}.");
				}
			}
		});
	}
}
