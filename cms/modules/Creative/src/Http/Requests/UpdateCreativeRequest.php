<?php

namespace Modules\Creative\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Modules\Creative\Http\Requests\Concerns\ValidatesCreativeMediaUrl;
use Modules\Creative\Models\Creative;
use Modules\Creative\Services\CreativeService;

class UpdateCreativeRequest extends FormRequest
{
	use ValidatesCreativeMediaUrl;

	protected ?Creative $resolvedCreative = null;

	public function authorize(): bool
	{
		return true;
	}

	public function rules(): array
	{
		$id = $this->route('id') ?? $this->id;

		return [
			'name' => ['sometimes', 'required', 'string', 'max:255'],
			'code' => ['sometimes', 'nullable', 'string', 'max:64', Rule::unique('creatives', 'code')->ignore($id)->whereNull('deleted_at')],
			'type' => ['sometimes', 'required', 'in:video,image,html5,vast'],
			'status' => ['sometimes', 'in:draft,pending_review,approved,rejected'],
			'media_url' => ['sometimes', 'required', 'string'],
			'thumbnail_url' => ['nullable', 'string'],
			'width' => ['sometimes', 'nullable', 'integer', 'min:100', 'max:10000'],
			'height' => ['sometimes', 'nullable', 'integer', 'min:100', 'max:10000'],
			'duration_seconds' => ['nullable', 'integer', 'min:0', 'max:300'],
			'aspect_ratio' => ['nullable', 'string', 'max:32'],
			'file_size_bytes' => ['nullable', 'integer', 'min:0'],
			'mime_type' => ['nullable', 'string', 'max:100'],
			'metadata' => ['nullable', 'array'],
		];
	}

	public function withValidator($validator): void
	{
		$validator->after(function ($validator) {
			if (!$this->has('media_url') && !$this->has('type')) return;

			$id = $this->route('id') ?? $this->id;
			$this->resolvedCreative = $id ? app(CreativeService::class)->getCreativeById($id) : null;
			$type = (string) $this->input('type', $this->resolvedCreative?->type ?? '');
			$mediaUrl = (string) $this->input('media_url', $this->resolvedCreative?->media_url ?? '');

			if ($type !== '' && $mediaUrl !== '') {
				$this->validateMediaUrlForType($validator, $type, $mediaUrl);
			}
		});
	}

	public function resolvedCreative(): ?Creative
	{
		return $this->resolvedCreative;
	}
}
