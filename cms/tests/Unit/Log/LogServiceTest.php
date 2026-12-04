<?php

namespace Tests\Unit\Log;

use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Mockery;
use Modules\Creative\Repositories\Interfaces\CreativeRepositoryInterface;
use Modules\Delivery\Repositories\Interfaces\CampaignRepositoryInterface;
use Modules\Delivery\Repositories\Interfaces\LineItemRepositoryInterface;
use Modules\Log\Repositories\Interfaces\TrackingLogRepositoryInterface;
use Modules\Log\Services\LogService;
use Modules\Venue\Repositories\Interfaces\ScreenRepositoryInterface;
use Modules\Venue\Repositories\Interfaces\VenueRepositoryInterface;
use Tests\TestCase;

class LogServiceTest extends TestCase
{
	protected function tearDown(): void
	{
		Mockery::close();
		parent::tearDown();
	}

	private function makeService(array $rawRows): LogService
	{
		$logRepo = Mockery::mock(TrackingLogRepositoryInterface::class);
		$logRepo->shouldReceive('paginateFiltered')->andReturn([
			'items' => $rawRows,
			'total' => count($rawRows),
			'current_page' => 1,
			'per_page' => 25,
			'last_page' => 1,
		]);
		$logRepo->shouldReceive('fetchForExport')->andReturn($rawRows);

		$campaignRepo = Mockery::mock(CampaignRepositoryInterface::class);
		$campaignRepo->shouldReceive('all')->andReturn(new EloquentCollection([]));

		$lineItemRepo = Mockery::mock(LineItemRepositoryInterface::class);
		$lineItemRepo->shouldReceive('findMinimalByIds')->andReturn(new EloquentCollection([
			(object) ['id' => 101, 'campaign_id' => 1, 'code' => 'LI-101', 'name' => 'Vincom Video'],
		]));

		$venueRepo = Mockery::mock(VenueRepositoryInterface::class);
		$venueRepo->shouldReceive('findMinimalByIds')->andReturn(new EloquentCollection([
			(object) ['id' => 10, 'code' => 'SGN-VINCOM', 'name' => 'Vincom Center'],
		]));

		$screenRepo = Mockery::mock(ScreenRepositoryInterface::class);
		$screenRepo->shouldReceive('findMinimalByIds')->andReturn(new EloquentCollection([
			(object) ['id' => 20, 'code' => 'SCR-20', 'name' => 'Main LED'],
		]));

		$creativeRepo = Mockery::mock(CreativeRepositoryInterface::class);
		$creativeRepo->shouldReceive('findMinimalByIds')->andReturn(new EloquentCollection([
			(object) ['id' => 301, 'name' => 'Tet Hero Video', 'type' => 'video'],
		]));

		return new LogService($logRepo, $campaignRepo, $lineItemRepo, $venueRepo, $screenRepo, $creativeRepo);
	}

	public function test_list_tracking_logs_enriches_metadata_and_converts_timezone(): void
	{
		config(['app.timezone' => 'Asia/Ho_Chi_Minh']);
		// 2026-11-30T03:38:52.000Z = 2026-11-30 10:38:52 Asia/Ho_Chi_Minh
		$epochMs = 1796009932000;

		$service = $this->makeService([
			[
				'id' => 'abc1',
				'event_type' => 'imp',
				'venue_id' => 10,
				'screen_id' => 20,
				'line_item_id' => 101,
				'creative_id' => 301,
				'timestamp' => '2026-11-30T03:38:52.000Z',
				'epoch_ms' => $epochMs,
				'client_hash' => 'hash-001',
				'ip' => '203.113.152.0',
				'user_agent' => 'DOOH-Player/1.0',
			],
		]);

		$result = $service->listTrackingLogs(['date_from' => '2026-11-30', 'date_to' => '2026-11-30']);

		$this->assertSame(1, $result['pagination']['total']);
		$this->assertSame('2026-11-30 10:38:52', $result['data'][0]['played_at']);
		$this->assertSame('LI-101', $result['data'][0]['line_item_code']);
		$this->assertSame('SCR-20', $result['data'][0]['screen_code']);
		$this->assertSame('Tet Hero Video', $result['data'][0]['creative_name']);
	}

	public function test_build_csv_export_formats_proof_of_play_rows(): void
	{
		config(['app.timezone' => 'Asia/Ho_Chi_Minh']);
		$service = $this->makeService([
			[
				'id' => 'abc2',
				'event_type' => 'complete',
				'venue_id' => 10,
				'screen_id' => 20,
				'line_item_id' => 101,
				'creative_id' => 301,
				'timestamp' => '2026-11-30T03:38:52.000Z',
				'epoch_ms' => 1796009932000,
				'client_hash' => 'hash-002',
				'ip' => '10.0.0.0',
				'user_agent' => 'Player',
			],
		]);

		$export = $service->buildCsvExport(['date_from' => '2026-11-30', 'date_to' => '2026-11-30']);

		$this->assertSame('dooh-proof-of-play-2026-11-30-to-2026-11-30.csv', $export['filename']);
		$this->assertCount(1, $export['rows']);
		$this->assertSame('2026-11-30 10:38:52', $export['rows'][0][0]);
		$this->assertSame('COMPLETE', $export['rows'][0][1]);
		$this->assertSame('Tet Hero Video', $export['rows'][0][7]);
	}

	public function test_csv_export_service_neutralizes_formula_injection(): void
	{
		$csvService = new \Modules\Core\Services\CsvExportService();
		$response = $csvService->streamDownload('test.csv', ['Name', 'Safe'], [['=CMD()', '+SUM(1,2)'], ['Normal', '-100']]);

		ob_start();
		$response->sendContent();
		$output = (string) ob_get_clean();

		$this->assertStringContainsString("'=CMD()", $output);
		$this->assertStringContainsString("'+SUM(1,2)", $output);
		$this->assertStringContainsString("'-100", $output);
	}
}
