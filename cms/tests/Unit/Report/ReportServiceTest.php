<?php

namespace Tests\Unit\Report;

use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Mockery;
use Modules\Creative\Repositories\Interfaces\CreativeRepositoryInterface;
use Modules\Delivery\Repositories\Interfaces\CampaignRepositoryInterface;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;
use Modules\Report\Repositories\Interfaces\DailyReportRepositoryInterface;
use Modules\Report\Services\ReportBreakdownService;
use Modules\Report\Services\ReportService;
use Modules\Venue\Repositories\Interfaces\ScreenRepositoryInterface;
use Modules\Venue\Repositories\Interfaces\VenueRepositoryInterface;
use Tests\TestCase;

class ReportServiceTest extends TestCase
{
	protected function tearDown(): void
	{
		Mockery::close();
		parent::tearDown();
	}

	private function makeService(array $mongoRows, array $prevRows = [], array $hourlyRows = [], array $creativeRows = []): ReportService
	{
		$dailyRepo = Mockery::mock(DailyReportRepositoryInterface::class);
		$dailyRepo->shouldReceive('queryFiltered')->andReturnUsing(function (array $filters) use ($mongoRows, $prevRows) {
			if (!empty($prevRows) && ($filters['date_to'] ?? '') < '2026-11-28') {
				return $prevRows;
			}
			return $mongoRows;
		});
		$dailyRepo->shouldReceive('aggregateHourlyFromRawLogs')->andReturn($hourlyRows);
		$dailyRepo->shouldReceive('aggregateByCreativeFromRawLogs')->andReturn($creativeRows);

		$campaignRepo = Mockery::mock(CampaignRepositoryInterface::class);
		$campaignRepo->shouldReceive('all')->andReturn(new EloquentCollection([
			(object) ['id' => 1, 'code' => 'CMP-1', 'name' => 'Holiday Blast', 'total_budget' => 50000000, 'user_id' => 1],
			(object) ['id' => 2, 'code' => 'CMP-2', 'name' => 'New Year', 'total_budget' => null, 'user_id' => 1],
		]));

		$lineItemItems = new EloquentCollection([
			(object) ['id' => 101, 'campaign_id' => 1, 'code' => 'LI-101', 'name' => 'Vincom Video', 'target_impressions' => 1000, 'daily_impression_cap' => 200],
			(object) ['id' => 102, 'campaign_id' => 2, 'code' => 'LI-102', 'name' => 'Airport Banner', 'target_impressions' => 500, 'daily_impression_cap' => 100],
		]);
		$lineItemRepo = Mockery::mock(LineItemRepositoryInterface::class);
		$lineItemRepo->shouldReceive('all')->andReturn($lineItemItems);
		$lineItemRepo->shouldReceive('findMinimalByIds')->andReturn($lineItemItems);

		$venueItems = new EloquentCollection([
			(object) ['id' => 10, 'code' => 'SGN-VINCOM', 'name' => 'Vincom Center', 'city_province' => 'Ho Chi Minh', 'venue_type' => 'mall'],
			(object) ['id' => 11, 'code' => 'HAN-AIRPORT', 'name' => 'Noi Bai T2', 'city_province' => 'Ha Noi', 'venue_type' => 'airport'],
		]);
		$venueRepo = Mockery::mock(VenueRepositoryInterface::class);
		$venueRepo->shouldReceive('all')->andReturn($venueItems);
		$venueRepo->shouldReceive('findMinimalByIds')->andReturn($venueItems);

		$screenItems = new EloquentCollection([
			(object) ['id' => 20, 'venue_id' => 10, 'code' => 'SCR-20', 'name' => 'Main LED', 'orientation' => 'landscape'],
			(object) ['id' => 21, 'venue_id' => 11, 'code' => 'SCR-21', 'name' => 'Gate 3 Totem', 'orientation' => 'portrait'],
		]);
		$screenRepo = Mockery::mock(ScreenRepositoryInterface::class);
		$screenRepo->shouldReceive('all')->andReturn($screenItems);
		$screenRepo->shouldReceive('findMinimalByIds')->andReturn($screenItems);

		$creativeItems = new EloquentCollection([
			(object) ['id' => 301, 'name' => 'Tet Hero Video', 'type' => 'video', 'duration_seconds' => 15],
		]);
		$creativeRepo = Mockery::mock(CreativeRepositoryInterface::class);
		$creativeRepo->shouldReceive('all')->andReturn($creativeItems);
		$creativeRepo->shouldReceive('findMinimalByIds')->andReturn($creativeItems);

		$breakdownService = new ReportBreakdownService($dailyRepo, $campaignRepo, $lineItemRepo, $venueRepo, $screenRepo, $creativeRepo);

		return new ReportService($dailyRepo, $campaignRepo, $lineItemRepo, $venueRepo, $screenRepo, $breakdownService);
	}

	public function test_get_overview_zero_fills_missing_dates_computes_growth_and_hourly_trend(): void
	{
		$service = $this->makeService(
			mongoRows: [
				['date' => '2026-11-30', 'line_item_id' => 101, 'venue_id' => 10, 'screen_id' => 20, 'impressions' => 150, 'completes' => 120],
				['date' => '2026-11-28', 'line_item_id' => 102, 'venue_id' => 11, 'screen_id' => 21, 'impressions' => 150, 'completes' => 130],
			],
			prevRows: [
				['date' => '2026-11-26', 'line_item_id' => 101, 'venue_id' => 10, 'screen_id' => 20, 'impressions' => 200, 'completes' => 160],
			],
			hourlyRows: [
				['hour' => 9, 'impressions' => 100, 'completes' => 90],
			],
		);

		$overview = $service->getOverview(['date_from' => '2026-11-28', 'date_to' => '2026-11-30']);

		$this->assertSame(300, $overview['summary']['total_impressions']);
		$this->assertSame(50.0, $overview['summary']['impressions_growth_percent']);
		$this->assertSame(3.3, $overview['summary']['completion_rate_delta']);
		// 3 calendar days (28, 29, 30) with 29th zero-filled
		$this->assertCount(3, $overview['daily_trend']);
		$this->assertSame('2026-11-29', $overview['daily_trend'][1]['date']);
		$this->assertSame(0, $overview['daily_trend'][1]['impressions']);
		$this->assertSame('09:00', $overview['hourly_trend'][0]['label']);
		$this->assertSame(90.0, $overview['hourly_trend'][0]['completion_rate']);
	}

	public function test_get_breakdown_supports_all_six_dimensions_and_estimated_spend(): void
	{
		$service = $this->makeService(
			mongoRows: [
				['date' => '2026-11-30', 'line_item_id' => 101, 'venue_id' => 10, 'screen_id' => 20, 'impressions' => 250, 'completes' => 200],
				['date' => '2026-11-30', 'line_item_id' => 102, 'venue_id' => 11, 'screen_id' => 21, 'impressions' => 100, 'completes' => 90],
			],
			creativeRows: [
				['creative_id' => 301, 'impressions' => 250, 'completes' => 200],
			],
		);

		$byCampaign = $service->getBreakdown([], 'campaign');
		$this->assertSame('CMP-1', $byCampaign[0]['code']);
		$this->assertSame(12500000.0, $byCampaign[0]['estimated_spend']);

		$byCity = $service->getBreakdown([], 'city');
		$this->assertSame('Ho Chi Minh', $byCity[0]['name']);
		$this->assertSame('1 venue(s)', $byCity[0]['secondary_label']);

		$byCreative = $service->getBreakdown([], 'creative');
		$this->assertSame('Tet Hero Video', $byCreative[0]['name']);
		$this->assertSame('VIDEO • 15s', $byCreative[0]['secondary_label']);
	}

	public function test_build_csv_export_supports_daily_detail_mode(): void
	{
		$service = $this->makeService([
			['date' => '2026-11-30', 'line_item_id' => 101, 'venue_id' => 10, 'screen_id' => 20, 'impressions' => 40, 'completes' => 36],
		]);

		$export = $service->buildCsvExport(['date_from' => '2026-11-30', 'date_to' => '2026-11-30'], 'line_item', 'daily_detail');

		$this->assertSame('dooh-report-daily-detail-2026-11-30-to-2026-11-30.csv', $export['filename']);
		$this->assertSame('Date', $export['headers'][0]);
		$this->assertCount(1, $export['rows']);
		$this->assertSame('2026-11-30', $export['rows'][0][0]);
		$this->assertSame(90.0, $export['rows'][0][10]);
	}

	public function test_get_breakdown_includes_zero_delivery_line_items_campaigns_and_screens(): void
	{
		// Only LI-101 / CMP-1 / SCR-20 have logs; LI-102 / CMP-2 / SCR-21 must still appear with 0 impressions
		$service = $this->makeService([
			['date' => '2026-11-30', 'line_item_id' => 101, 'venue_id' => 10, 'screen_id' => 20, 'impressions' => 50, 'completes' => 45],
		]);

		$byLineItem = $service->getBreakdown([], 'line_item');
		$this->assertCount(2, $byLineItem);
		$this->assertSame('LI-101', $byLineItem[0]['code']);
		$this->assertSame('LI-102', $byLineItem[1]['code']);
		$this->assertSame(0, $byLineItem[1]['impressions']);
		$this->assertSame(0.0, $byLineItem[1]['completion_rate']);

		$byCampaign = $service->getBreakdown([], 'campaign');
		$this->assertCount(2, $byCampaign);
		$this->assertSame('CMP-2', $byCampaign[1]['code']);
		$this->assertSame(0, $byCampaign[1]['impressions']);

		$byScreen = $service->getBreakdown([], 'screen');
		$this->assertCount(2, $byScreen);
		$this->assertSame('SCR-21', $byScreen[1]['code']);
		$this->assertSame(0, $byScreen[1]['impressions']);
	}

	public function test_search_filter_narrows_both_overview_and_breakdown_by_group_by(): void
	{
		$capturedFilters = [];
		$dailyRepo = Mockery::mock(DailyReportRepositoryInterface::class);
		$dailyRepo->shouldReceive('queryFiltered')->andReturnUsing(function (array $filters) use (&$capturedFilters) {
			$capturedFilters[] = $filters;
			return [['date' => '2026-11-30', 'line_item_id' => 101, 'venue_id' => 10, 'screen_id' => 20, 'impressions' => 50, 'completes' => 45]];
		});
		$dailyRepo->shouldReceive('aggregateHourlyFromRawLogs')->andReturn([]);
		$dailyRepo->shouldReceive('aggregateByCreativeFromRawLogs')->andReturn([]);

		$campaignRepo = Mockery::mock(CampaignRepositoryInterface::class);
		$campaignRepo->shouldReceive('all')->andReturn(new EloquentCollection([]));

		$lineItemRepo = Mockery::mock(LineItemRepositoryInterface::class);
		$lineItemRepo->shouldReceive('all')->with(['id'], ['search' => 'Vincom'])->andReturn(new EloquentCollection([(object) ['id' => 101]]));
		$lineItemRepo->shouldReceive('all')->andReturn(new EloquentCollection([
			(object) ['id' => 101, 'campaign_id' => 1, 'code' => 'LI-101', 'name' => 'Vincom Video', 'target_impressions' => 1000],
		]));

		$venueRepo = Mockery::mock(VenueRepositoryInterface::class);
		$venueRepo->shouldReceive('all')->andReturn(new EloquentCollection([]));

		$screenRepo = Mockery::mock(ScreenRepositoryInterface::class);
		$screenRepo->shouldReceive('all')->andReturn(new EloquentCollection([]));

		$creativeRepo = Mockery::mock(CreativeRepositoryInterface::class);
		$creativeRepo->shouldReceive('all')->andReturn(new EloquentCollection([]));

		$breakdownService = new ReportBreakdownService($dailyRepo, $campaignRepo, $lineItemRepo, $venueRepo, $screenRepo, $creativeRepo);
		$service = new ReportService($dailyRepo, $campaignRepo, $lineItemRepo, $venueRepo, $screenRepo, $breakdownService);

		$overview = $service->getOverview(['date_from' => '2026-11-30', 'date_to' => '2026-11-30', 'search' => 'Vincom', 'group_by' => 'line_item']);
		$this->assertSame(50, $overview['summary']['total_impressions']);
		$this->assertSame([101], $capturedFilters[0]['line_item_ids']);
	}

	public function test_daily_report_repository_uses_mongodb_aggregation_pipelines(): void
	{
		$repo = new class(new \Modules\Report\Models\DailyAggregatedReport()) extends \Modules\Report\Repositories\DailyReportRepository {
			public array $calls = [];
			public array $mockOutput = [];

			protected function runAggregate(string $collection, array $pipeline): array
			{
				$this->calls[] = ['collection' => $collection, 'pipeline' => $pipeline];
				return $this->mockOutput;
			}
		};

		// Short-circuits without querying MongoDB when an ID filter resolves to []
		$emptyHourly = $repo->aggregateHourlyFromRawLogs(['line_item_ids' => []], 'Asia/Ho_Chi_Minh');
		$this->assertCount(24, $emptyHourly);
		$this->assertCount(0, $repo->calls);

		$repo->mockOutput = [['_id' => 14, 'impressions' => 42, 'completes' => 40]];
		$hourly = $repo->aggregateHourlyFromRawLogs(['date_from' => '2026-11-30', 'date_to' => '2026-11-30', 'line_item_ids' => [101]], 'Asia/Ho_Chi_Minh');
		$this->assertSame('tracking_logs', $repo->calls[0]['collection']);
		$this->assertSame([101], $repo->calls[0]['pipeline'][0]['$match']['line_item_id']['$in']);
		$this->assertSame(42, $hourly[14]['impressions']);

		$repo->mockOutput = [['_id' => 55, 'impressions' => 12, 'completes' => 10]];
		$creatives = $repo->aggregateByCreativeFromRawLogs(['venue_ids' => [5]], 'Asia/Ho_Chi_Minh');
		$this->assertSame([['creative_id' => 55, 'impressions' => 12, 'completes' => 10]], $creatives);

		$repo->mockOutput = [['_id' => 101, 'impressions' => 300, 'completes' => 280]];
		$totals = $repo->sumTotalsByLineItem();
		$this->assertSame([101 => ['impressions' => 300, 'completes' => 280]], $totals);
	}
}
