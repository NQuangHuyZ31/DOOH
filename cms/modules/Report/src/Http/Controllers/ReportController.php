<?php

namespace Modules\Report\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Core\Services\CsvExportService;
use Modules\Report\Http\Requests\ReportFilterRequest;
use Modules\Report\Services\ReportService;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends BaseController
{
	public function __construct(
		protected ReportService $reportService,
		protected CsvExportService $csvExportService
	) {}

	public function index(): JsonResponse
	{
		return $this->respondSuccess(['module' => 'Report', 'version' => '1.0.0', 'reports' => ['overview', 'breakdown', 'export']], 'Report module ready');
	}

	public function overview(ReportFilterRequest $request): JsonResponse
	{
		return $this->respondSuccess($this->reportService->getOverview($request->validated()), 'Report overview retrieved successfully.');
	}

	public function breakdown(ReportFilterRequest $request): JsonResponse
	{
		$filters = $request->validated();
		$groupBy = (string) ($filters['group_by'] ?? 'line_item');

		return $this->respondSuccess($this->reportService->getBreakdown($filters, $groupBy), 'Report breakdown retrieved successfully.');
	}

	public function export(ReportFilterRequest $request): StreamedResponse|JsonResponse
	{
		$user = $request->user();
		$canExport = $user && ((method_exists($user, 'hasRole') && $user->hasRole('super_admin')) || (method_exists($user, 'hasPermission') && $user->hasPermission('report.export')));
		if (!$canExport) {
			return $this->respondForbidden('Access denied: report.export permission required.');
		}

		$filters = $request->validated();
		$export = $this->reportService->buildCsvExport($filters, (string) ($filters['group_by'] ?? 'line_item'), (string) ($filters['export_mode'] ?? 'summary'));

		return $this->csvExportService->streamDownload($export['filename'], $export['headers'], $export['rows']);
	}
}
