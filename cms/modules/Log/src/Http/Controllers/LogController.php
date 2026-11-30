<?php

namespace Modules\Log\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Pagination\LengthAwarePaginator;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Core\Services\CsvExportService;
use Modules\Log\Http\Requests\TrackingLogFilterRequest;
use Modules\Log\Services\LogService;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LogController extends BaseController
{
	public function __construct(
		protected LogService $logService,
		protected CsvExportService $csvExportService
	) {}

	public function index(): JsonResponse
	{
		return $this->respondSuccess(['module' => 'Log', 'version' => '1.0.0', 'collections' => ['tracking_logs', 'system_audit_logs']], 'Log module ready');
	}

	public function tracking(TrackingLogFilterRequest $request): JsonResponse
	{
		$result = $this->logService->listTrackingLogs($request->validated());
		$p = $result['pagination'];
		$paginator = new LengthAwarePaginator($result['data'], $p['total'], $p['per_page'], $p['current_page']);

		return $this->respondPaginated($paginator, 'Tracking logs retrieved successfully.');
	}

	public function export(TrackingLogFilterRequest $request): StreamedResponse
	{
		$export = $this->logService->buildCsvExport($request->validated());

		return $this->csvExportService->streamDownload($export['filename'], $export['headers'], $export['rows']);
	}
}
