<?php

namespace Modules\Report\Repositories\Interfaces;

use Modules\Core\Repositories\Interfaces\BaseRepositoryInterface;

interface DailyReportRepositoryInterface extends BaseRepositoryInterface
{
	public function queryFiltered(array $filters = []): array;

	public function aggregateHourlyFromRawLogs(array $filters, string $timezone): array;

	public function aggregateByCreativeFromRawLogs(array $filters, string $timezone): array;

	public function sumTotalsByLineItem(): array;
}
