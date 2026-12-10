<?php

namespace Tests\Feature\Report;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Mockery;
use Modules\Delivery\Models\Campaign;
use Modules\Delivery\Models\LineItem;
use Modules\Report\Repositories\Interfaces\DailyReportRepositoryInterface;
use Modules\User\Models\Permission;
use Modules\User\Models\Role;
use Modules\User\Models\User;
use Tests\TestCase;

class ReportApiTest extends TestCase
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

	private function mockDailyReports(array $rows, array $hourly = [], array $creatives = []): void
	{
		$mock = Mockery::mock(DailyReportRepositoryInterface::class);
		$mock->shouldReceive('queryFiltered')->andReturn($rows);
		$mock->shouldReceive('aggregateHourlyFromRawLogs')->andReturn($hourly);
		$mock->shouldReceive('aggregateByCreativeFromRawLogs')->andReturn($creatives);
		$this->app->instance(DailyReportRepositoryInterface::class, $mock);
	}

	public function test_unauthenticated_report_request_is_rejected_with_401(): void
	{
		$this->getJson('/admin/api/report/overview')->assertStatus(401);
	}

	public function test_overview_and_breakdown_return_aggregated_data(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = Campaign::create(['code' => 'CMP-RPT1', 'name' => 'Q4 Campaign', 'start_date' => '2026-11-01', 'end_date' => '2026-12-31', 'status' => 'active']);
		$lineItem = LineItem::create(['campaign_id' => $campaign->id, 'code' => 'LI-RPT1', 'name' => 'LED Slot 1', 'start_date' => '2026-11-01', 'end_date' => '2026-12-31', 'target_impressions' => 500, 'daily_impression_cap' => 100, 'status' => 'active']);

		$this->mockDailyReports(
			rows: [['date' => '2026-11-30', 'line_item_id' => $lineItem->id, 'venue_id' => 1, 'screen_id' => 1, 'impressions' => 100, 'completes' => 95]],
			hourly: [['hour' => 10, 'impressions' => 100, 'completes' => 95]],
			creatives: [['creative_id' => 55, 'impressions' => 100, 'completes' => 95]],
		);

		$this->getJson('/admin/api/report/overview?date_from=2026-11-29&date_to=2026-11-30')
			->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.summary.total_impressions', 100)
			->assertJsonPath('data.hourly_trend.0.label', '10:00');

		$this->getJson('/admin/api/report/breakdown?group_by=creative&date_from=2026-11-29&date_to=2026-11-30')
			->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.0.code', 'CR-55');
	}

	public function test_invalid_date_range_returns_422(): void
	{
		$this->authenticateAsSuperAdmin();
		$this->mockDailyReports([]);

		$this->getJson('/admin/api/report/overview?date_from=2026-11-30&date_to=2026-11-20')->assertStatus(422);
		$this->getJson('/admin/api/report/overview?date_from=2026-08-01&date_to=2026-11-30')
			->assertStatus(422)
			->assertJsonValidationErrors(['date_to']);
	}

	public function test_export_requires_report_export_permission(): void
	{
		$role = Role::firstOrCreate(['name' => 'viewer_only'], ['display_name' => 'Viewer']);
		$permView = Permission::firstOrCreate(['name' => 'report.view'], ['module' => 'report', 'display_name' => 'View Reports']);
		$role->permissions()->syncWithoutDetaching([$permView->id]);

		$user = User::create(['name' => 'Report Viewer', 'email' => 'rptviewer@dooh.test', 'password' => bcrypt('Secret123!'), 'role_id' => $role->id, 'status' => 'active']);
		$this->actingAs($user, 'sanctum');

		$this->mockDailyReports([]);

		$this->getJson('/admin/api/report/export?group_by=line_item')
			->assertStatus(403)
			->assertJsonPath('status', 'error');
	}

	public function test_super_admin_can_export_daily_detail_csv(): void
	{
		$this->authenticateAsSuperAdmin();
		$this->mockDailyReports([
			['date' => '2026-11-30', 'line_item_id' => 1, 'venue_id' => 1, 'screen_id' => 1, 'impressions' => 50, 'completes' => 45],
		]);

		$response = $this->get('/admin/api/report/export?export_mode=daily_detail&date_from=2026-11-30&date_to=2026-11-30');
		$response->assertStatus(200);
		$this->assertStringContainsString('text/csv', (string) $response->headers->get('Content-Type'));
	}
}
