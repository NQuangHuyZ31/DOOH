<?php

namespace Modules\Simulator\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Simulator\Services\SimulatorService;

class SimulatorController extends BaseController
{
	public function __construct(protected SimulatorService $simulatorService) {}

	public function index(): JsonResponse
	{
		return $this->respondSuccess([
			'module' => 'Simulator',
			'version' => '1.0.0',
			'description' => 'DOOH Web Player & Screen Simulator engine',
		], 'Simulator module ready');
	}

	public function parseVast(Request $request): JsonResponse
	{
		$validated = $request->validate(['url' => ['required', 'url', 'starts_with:https://']]);

		try {
			return $this->respondSuccess($this->simulatorService->parseVastTag($validated['url']), 'VAST tag parsed successfully.');
		} catch (\Throwable $e) {
			Log::warning('Simulator VAST parse failed', ['url' => $validated['url'], 'error' => $e->getMessage()]);

			return $this->respondError('Unable to fetch or parse VAST XML endpoint.', 422);
		}
	}
}
