<?php

namespace Modules\Creative\Http\Requests\Concerns;

use Illuminate\Validation\Validator;

trait ValidatesCreativeMediaUrl
{
	protected function validateMediaUrlForType(Validator $validator, string $type, string $mediaUrl, string $field = 'media_url', string $labelPrefix = ''): void
	{
		$normalized = strtolower(trim($mediaUrl));

		if ($type === 'image' && !preg_match('/\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i', $normalized)) {
			$validator->errors()->add($field, "{$labelPrefix}Image creative must have a valid image URL (.jpg, .jpeg, .png, .webp, .gif).");
		}

		if ($type === 'video' && !preg_match('/\.(mp4|mov|avi)(\?.*)?$/i', $normalized)) {
			$validator->errors()->add($field, "{$labelPrefix}Video creative must have a valid video URL (.mp4, .mov, .avi).");
		}

		if ($type === 'html5' && !preg_match('/\.zip(\?.*)?$/i', $normalized) && !str_starts_with($normalized, 'https://') && !str_starts_with($normalized, '/storage/')) {
			$validator->errors()->add($field, "{$labelPrefix}HTML5 creative must be a .zip file or an HTTPS URL.");
		}
	}
}
