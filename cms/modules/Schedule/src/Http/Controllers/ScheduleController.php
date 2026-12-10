<?php

namespace Modules\Schedule\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Schedule\Http\Requests\ScheduleQueryRequest;
use Modules\Schedule\Services\ScheduleService;

class ScheduleController extends BaseController
{
	public function __construct(protected ScheduleService $scheduleService) {}

	public function index(ScheduleQueryRequest $request): JsonResponse
	{
		$validated = $request->validated();
		$data = $this->scheduleService->getMonthlySchedule($validated['month'] ?? null, isset($validated['screen_id']) ? (int) $validated['screen_id'] : null);

		return $this->respondSuccess($data, 'Screen schedule retrieved successfully.');
	}
}
