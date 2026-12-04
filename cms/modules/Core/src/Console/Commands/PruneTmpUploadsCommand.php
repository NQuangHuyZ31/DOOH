<?php

namespace Modules\Core\Console\Commands;

use Illuminate\Console\Command;
use Modules\Core\Services\FileUploadService;

class PruneTmpUploadsCommand extends Command
{
	protected $signature = 'core:prune-tmp-uploads {--hours=24 : Delete temporary uploads older than this many hours}';

	protected $description = 'Prune orphaned temporary uploaded files older than the configured retention period';

	public function handle(FileUploadService $fileUploadService): int
	{
		$hours = max(1, (int) $this->option('hours'));
		$deleted = $fileUploadService->pruneTemporaryFiles($hours);

		$this->info("Pruned {$deleted} temporary upload(s) older than {$hours} hour(s).");

		return self::SUCCESS;
	}
}
