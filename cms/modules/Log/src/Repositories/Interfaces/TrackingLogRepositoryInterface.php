<?php

namespace Modules\Log\Repositories\Interfaces;

use Modules\Core\Repositories\Interfaces\BaseRepositoryInterface;

interface TrackingLogRepositoryInterface extends BaseRepositoryInterface
{
	public function paginateFiltered(array $filters, string $timezone, int $page = 1, int $perPage = 25): array;

	public function fetchForExport(array $filters, string $timezone, int $limit = 10000): array;
}
