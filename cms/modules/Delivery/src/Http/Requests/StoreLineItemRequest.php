<?php

namespace Modules\Delivery\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Modules\Delivery\Http\Requests\Concerns\ValidatesLineItemConstraints;

class StoreLineItemRequest extends FormRequest
{
	use ValidatesLineItemConstraints;

	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		return $this->lineItemRules();
	}

	public function withValidator($validator): void
	{
		$validator->after(fn ($v) => $this->validateLineItemConstraints($v));
	}
}
