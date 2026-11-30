<?php

namespace Modules\Delivery\Tests\Unit;

use Mockery;
use Modules\Delivery\Models\LineItem;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;
use Modules\Delivery\Services\ImpressionSyncService;
use Modules\Report\Repositories\Interfaces\DailyReportRepositoryInterface;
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
		$reportRepo = Mockery::mock(DailyReportRepositoryInterface::class);
		$reportRepo->shouldReceive('sumTotalsByLineItem')->once()->andReturn([
			101 => ['impressions' => 1000, 'completes' => 920],
			102 => ['impressions' => 250, 'completes' => 240],
		]);

		$item1 = new LineItem(['target_impressions' => 1000, 'total_delivered_impressions' => 900, 'total_delivered_completes' => 820]);
		$item1->id = 101;
		$item2 = new LineItem(['target_impressions' => 500, 'total_delivered_impressions' => 250, 'total_delivered_completes' => 240]);
		$item2->id = 102;

		$lineItemRepo = Mockery::mock(LineItemRepositoryInterface::class);
		$lineItemRepo->shouldReceive('find')->with(101)->once()->andReturn($item1);
		$lineItemRepo->shouldReceive('find')->with(102)->once()->andReturn($item2);
		$lineItemRepo->shouldReceive('update')->with(101, ['total_delivered_impressions' => 1000, 'total_delivered_completes' => 920])->once()->andReturn(true);

		$service = new ImpressionSyncService($reportRepo, $lineItemRepo);
		$result = $service->syncAll();

		$this->assertSame(['synced' => 1, 'capped' => 1], $result);
	}
}
