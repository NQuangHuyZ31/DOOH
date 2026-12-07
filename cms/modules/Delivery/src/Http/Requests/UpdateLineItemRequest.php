<?php

namespace Modules\Delivery\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Modules\Delivery\Http\Requests\Concerns\ValidatesLineItemConstraints;
use Modules\Delivery\Services\DeliveryService;

class UpdateLineItemRequest extends FormRequest
{
	use ValidatesLineItemConstraints;

	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		$id = $this->route('id') ?? $this->input('id');

		return $this->lineItemRules(true, $id ? (int) $id : null);
	}

	public function withValidator($validator): void
	{
		$validator->after(function ($v) {
			$id = $this->route('id') ?? $this->input('id');
			$existing = $id ? app(DeliveryService::class)->getLineItem($id) : null;
			$this->validateLineItemConstraints($v, $existing);
		});
	}
}
