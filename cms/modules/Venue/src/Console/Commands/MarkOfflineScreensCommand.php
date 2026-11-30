<?php

namespace Modules\Venue\Console\Commands;

use Illuminate\Console\Command;
use Modules\Venue\Services\ScreenService;

class MarkOfflineScreensCommand extends Command
{
	protected $signature = 'venue:mark-offline-screens {--minutes=5 : Minutes without heartbeat before marking screen offline}';

	protected $description = 'Mark active online screens as offline when last_heartbeat_at exceeds the threshold';

	public function handle(ScreenService $screenService): int
	{
		$minutes = max(1, (int) $this->option('minutes'));
		$affected = $screenService->markStaleScreensOffline($minutes);
		$this->info("Marked {$affected} stale screen(s) as offline (threshold: {$minutes} min).");

		return self::SUCCESS;
	}
}
