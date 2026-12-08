<?php

namespace Modules\Core\Http\Controllers;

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
}
