<?php

namespace Modules\Delivery\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Modules\Delivery\Services\DeliveryService;

class UpdateCampaignRequest extends FormRequest
{
	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		$id = $this->route('id') ?? $this->input('id');

		return [
			'code' => ['nullable', 'string', 'max:64', Rule::unique('campaigns', 'code')->ignore($id)->whereNull('deleted_at')],
			'name' => ['sometimes', 'required', 'string', 'max:255'],
			'description' => ['nullable', 'string', 'max:1000'],
			'total_budget' => ['nullable', 'numeric', 'min:0'],
			'start_date' => ['sometimes', 'required', 'date'],
			'end_date' => ['sometimes', 'required', 'date'],
			'status' => ['nullable', 'in:draft,active,paused,completed,archived'],
		];
	}

	public function withValidator($validator): void
	{
		$validator->after(function ($v) {
			$id = $this->route('id') ?? $this->input('id');
			$existing = $id ? app(DeliveryService::class)->getCampaign($id) : null;
			$startDate = $this->input('start_date', $existing?->start_date?->toDateString());
			$endDate = $this->input('end_date', $existing?->end_date?->toDateString());

			if ($startDate && $endDate && $endDate < $startDate) {
				$v->errors()->add('end_date', 'Campaign end date must be on or after start date.');
				return;
			}

			if (!$existing) {
				return;
			}

			foreach ($existing->lineItems as $li) {
				$liStart = $li->start_date?->toDateString();
				$liEnd = $li->end_date?->toDateString();
				if ($startDate && $liStart && $liStart < $startDate) {
					$v->errors()->add('start_date', "Campaign start date cannot be after line item '{$li->name}' start date ({$liStart}).");
					break;
				}
				if ($endDate && $liEnd && $liEnd > $endDate) {
					$v->errors()->add('end_date', "Campaign end date cannot be before line item '{$li->name}' end date ({$liEnd}).");
					break;
				}
			}
		});
	}
}
