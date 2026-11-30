<?php

namespace Modules\Report\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Report\Http\Requests\ReportFilterRequest;
use Modules\Report\Services\ReportService;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends BaseController
{
	public function __construct(protected ReportService $reportService) {}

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
		$groupBy = (string) ($filters['group_by'] ?? 'line_item');
		$exportMode = (string) ($filters['export_mode'] ?? 'summary');
		$export = $this->reportService->buildCsvExport($filters, $groupBy, $exportMode);

		return response()->streamDownload(function () use ($export) {
			$out = fopen('php://output', 'w');
			fwrite($out, "\xEF\xBB\xBF");
			fputcsv($out, $export['headers']);
			foreach ($export['rows'] as $row) {
				fputcsv($out, $row);
			}
			fclose($out);
		}, $export['filename'], ['Content-Type' => 'text/csv; charset=UTF-8']);
	}
}
