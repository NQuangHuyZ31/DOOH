<?php

namespace Modules\Log\Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Mockery;
use Modules\Log\Repositories\Interfaces\TrackingLogRepositoryInterface;
use Tests\TestCase;

class LogApiTest extends TestCase
{
	use RefreshDatabase;

	protected function setUp(): void
	{
		parent::setUp();
		$this->artisan('migrate');
	}

	protected function tearDown(): void
	{
		Mockery::close();
		parent::tearDown();
	}

	private function mockTrackingLogs(array $rows): void
	{
		$mock = Mockery::mock(TrackingLogRepositoryInterface::class);
		$mock->shouldReceive('paginateFiltered')->andReturn([
			'items' => $rows,
			'total' => count($rows),
			'current_page' => 1,
			'per_page' => 25,
			'last_page' => 1,
		]);
		$mock->shouldReceive('fetchForExport')->andReturn($rows);
		$this->app->instance(TrackingLogRepositoryInterface::class, $mock);
	}

	public function test_unauthenticated_log_request_is_rejected_with_401(): void
	{
		$this->getJson('/admin/api/log/tracking')->assertStatus(401);
	}

	public function test_tracking_endpoint_returns_paginated_logs(): void
	{
		$this->authenticateAsSuperAdmin();
		$this->mockTrackingLogs([
			[
				'id' => 'row-1',
				'event_type' => 'imp',
				'venue_id' => 1,
				'screen_id' => 2,
				'line_item_id' => 3,
				'creative_id' => 4,
				'timestamp' => '2026-11-30T03:38:52.000Z',
				'epoch_ms' => 1796009932000,
				'client_hash' => 'hash-abc',
				'ip' => '192.168.1.0',
				'user_agent' => 'DOOH-Player/1.0',
			],
		]);

		$this->getJson('/admin/api/log/tracking?date_from=2026-11-30&date_to=2026-11-30&event_type=imp')
			->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.0.event_type', 'imp')
			->assertJsonPath('pagination.total', 1);
	}

	public function test_invalid_event_type_returns_422(): void
	{
		$this->authenticateAsSuperAdmin();
		$this->mockTrackingLogs([]);

		$this->getJson('/admin/api/log/tracking?event_type=invalid_event')->assertStatus(422);
	}

	public function test_export_returns_csv_download(): void
	{
		$this->authenticateAsSuperAdmin();
		$this->mockTrackingLogs([
			[
				'id' => 'row-2',
				'event_type' => 'complete',
				'venue_id' => 1,
				'screen_id' => 2,
				'line_item_id' => 3,
				'creative_id' => 4,
				'timestamp' => '2026-11-30T03:38:52.000Z',
				'epoch_ms' => 1796009932000,
				'client_hash' => 'hash-xyz',
				'ip' => '10.0.0.0',
				'user_agent' => 'DOOH-Player/1.0',
			],
		]);

		$response = $this->get('/admin/api/log/export?date_from=2026-11-30&date_to=2026-11-30');
		$response->assertStatus(200);
		$this->assertStringContainsString('text/csv', (string) $response->headers->get('Content-Type'));
	}
}
