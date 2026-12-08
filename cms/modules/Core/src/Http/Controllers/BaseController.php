<?php

namespace Modules\Core\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Modules\Core\Support\ApiResponseTrait;

abstract class BaseController extends Controller
{
	use ApiResponseTrait;

	protected function getDefaultPerPage(int $fallback = 10): int
	{
		return (int) config('metadata.pagination.default_per_page', $fallback);
	}

	protected function resolvePerPage(Request $request, ?int $default = null, int $max = 100): int
	{
		return max(1, min($max, $request->integer('per_page', $default ?? $this->getDefaultPerPage(10))));
	}

	protected function success(mixed $data = null, string $message = 'Success', int $code = 200): JsonResponse
	{
		return $this->respondSuccess($data, $message, $code);
	}

	protected function error(string $message = 'Error', int $code = 400, mixed $errors = null): JsonResponse
	{
		return $this->respondError($message, $code, $errors);
	}
}
