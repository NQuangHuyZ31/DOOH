<?php

namespace Modules\Delivery\Console\Commands;

use Illuminate\Console\Command;
use Modules\Delivery\Services\ImpressionSyncService;

class SyncLineItemImpressionsCommand extends Command
{
	protected $signature = 'delivery:sync-impressions';

	protected $description = 'Sync lifetime impressions/completes from MongoDB daily reports into MySQL line_items and reconcile Redis lifetime caps';

	public function handle(ImpressionSyncService $syncService): int
	{
		$result = $syncService->syncAll();
		$this->info("Synced {$result['synced']} line item(s); {$result['capped']} newly reached target_impressions.");

		return self::SUCCESS;
	}
}
