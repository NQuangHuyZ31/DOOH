<?php

namespace Modules\Log\Providers;

use Illuminate\Support\ServiceProvider;
use Modules\Log\Repositories\Interfaces\TrackingLogRepositoryInterface;
use Modules\Log\Repositories\TrackingLogRepository;

class LogServiceProvider extends ServiceProvider
{
	public function register(): void
	{
		$this->app->bind(TrackingLogRepositoryInterface::class, TrackingLogRepository::class);
	}

	public function boot(): void {}
}
