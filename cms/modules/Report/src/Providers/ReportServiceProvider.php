<?php

namespace Modules\Report\Providers;

use Illuminate\Support\ServiceProvider;
use Modules\Report\Repositories\DailyReportRepository;
use Modules\Report\Repositories\Interfaces\DailyReportRepositoryInterface;

class ReportServiceProvider extends ServiceProvider
{
	public function register(): void
	{
		$this->app->bind(DailyReportRepositoryInterface::class, DailyReportRepository::class);
	}

	public function boot(): void {}
}
