<?php

namespace Modules\Core\Services;

use Symfony\Component\HttpFoundation\StreamedResponse;

class CsvExportService
{
	public function streamDownload(string $filename, array $headers, array $rows): StreamedResponse
	{
		return response()->streamDownload(function () use ($headers, $rows) {
			$out = fopen('php://output', 'w');
			// Prepend UTF-8 BOM so Microsoft Excel renders Vietnamese characters cleanly
			fwrite($out, "\xEF\xBB\xBF");
			fputcsv($out, $headers);
			foreach ($rows as $row) {
				fputcsv($out, $row);
			}
			fclose($out);
		}, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
	}
}
