<?php

namespace Modules\Delivery\Providers;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Modules\Core\Http\Middleware\VerifyInternalSecret;
use Modules\Creative\Events\CreativeChanged;
use Modules\Delivery\Console\Commands\SyncLineItemImpressionsCommand;
use Modules\Delivery\Http\Controllers\InternalPlaylistController;
use Modules\Delivery\Listeners\EvictCreativePlaylistCacheListener;
use Modules\Delivery\Repositories\CampaignRepository;
use Modules\Delivery\Repositories\Interfaces\CampaignRepositoryInterface;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;
use Modules\Delivery\Repositories\LineItemRepository;

class DeliveryServiceProvider extends ServiceProvider
{
	public function register(): void
	{
		$this->app->bind(CampaignRepositoryInterface::class, CampaignRepository::class);
		$this->app->bind(LineItemRepositoryInterface::class, LineItemRepository::class);
	}

	public function boot(): void
	{
		$migrationPath = dirname(__DIR__, 2) . '/database/migrations';
		if (is_dir($migrationPath)) {
			$this->loadMigrationsFrom($migrationPath);
		}

		$prefix = trim((string) config('modules.api_prefix', 'admin/api'), '/');
		Route::middleware(['api', VerifyInternalSecret::class])
			->get("{$prefix}/internal/delivery/playlist", [InternalPlaylistController::class, 'show']);

		Event::listen(CreativeChanged::class, EvictCreativePlaylistCacheListener::class);

		if ($this->app->runningInConsole()) {
			$this->commands([SyncLineItemImpressionsCommand::class]);
			$this->callAfterResolving(Schedule::class, function (Schedule $schedule) {
				$schedule->command('delivery:sync-impressions')->everyFiveMinutes()->withoutOverlapping();
			});
		}
	}
}
