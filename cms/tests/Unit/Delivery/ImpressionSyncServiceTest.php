<?php

namespace Tests\Unit\Delivery;

use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Mockery;
use Modules\Delivery\Models\LineItem;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;
use Modules\Delivery\Services\ImpressionSyncService;
use Modules\Report\Services\ReportService;
use Tests\TestCase;

class ImpressionSyncServiceTest extends TestCase
{
	protected function tearDown(): void
	{
		Mockery::close();
		parent::tearDown();
	}

	public function test_sync_all_updates_delivered_counters_and_detects_target_cap(): void
	{
		$reportService = Mockery::mock(ReportService::class);
		$reportService->shouldReceive('sumTotalsByLineItem')->once()->andReturn([
			101 => ['impressions' => 1000, 'completes' => 920],
			102 => ['impressions' => 250, 'completes' => 240],
		]);

		$item1 = new LineItem(['target_impressions' => 1000, 'total_delivered_impressions' => 900, 'total_delivered_completes' => 820]);
		$item1->id = 101;
		$item2 = new LineItem(['target_impressions' => 500, 'total_delivered_impressions' => 250, 'total_delivered_completes' => 240]);
		$item2->id = 102;

		$lineItemRepo = Mockery::mock(LineItemRepositoryInterface::class);
		$lineItemRepo->shouldReceive('findMinimalByIds')
			->with([101, 102], ['id', 'target_impressions', 'total_delivered_impressions', 'total_delivered_completes', 'deleted_at'])
			->once()
			->andReturn(new EloquentCollection([$item1, $item2]));
		$lineItemRepo->shouldReceive('updateDeliveredCounters')->with(101, 1000, 920)->once();
		$lineItemRepo->shouldReceive('getScreenIdsByLineItemIds')->with([101])->once()->andReturn([10, 11]);

		$service = new ImpressionSyncService($reportService, $lineItemRepo);
		$result = $service->syncAll();

		$this->assertSame(['synced' => 1, 'capped' => 1], $result);
	}
}
