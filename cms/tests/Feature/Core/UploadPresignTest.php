<?php

namespace Tests\Feature\Core;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class UploadPresignTest extends TestCase
{
	use RefreshDatabase;

	protected function setUp(): void
	{
		parent::setUp();
		$this->artisan('migrate');
	}

	public function test_presign_requires_authentication(): void
	{
		$this->postJson('/admin/api/core/upload/presign', [
			'filename' => 'banner.mp4',
			'content_type' => 'video/mp4',
		])->assertStatus(401);
	}

	public function test_presign_rejects_blocked_extension_and_oversized_file(): void
	{
		$this->authenticateAsSuperAdmin();

		$this->postJson('/admin/api/core/upload/presign', [
			'filename' => 'shell.php',
			'content_type' => 'application/x-php',
			'folder' => 'creatives',
		])->assertStatus(422);

		$this->postJson('/admin/api/core/upload/presign', [
			'filename' => 'huge.mp4',
			'content_type' => 'video/mp4',
			'file_size' => 104857601,
		])->assertStatus(422)->assertJsonValidationErrors(['file_size']);
	}

	public function test_presign_returns_local_mode_when_s3_is_not_configured(): void
	{
		$this->authenticateAsSuperAdmin();
		config()->set('filesystems.default', 'public');

		$this->postJson('/admin/api/core/upload/presign', [
			'filename' => 'spot.mp4',
			'content_type' => 'video/mp4',
			'folder' => 'creatives',
			'file_size' => 102400,
		])->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.mode', 'local');
	}

	public function test_presign_returns_s3_upload_url_when_s3_is_active(): void
	{
		$this->authenticateAsSuperAdmin();
		config()->set('filesystems.default', 's3');
		config()->set('filesystems.disks.s3.bucket', 'dooh-test-bucket');

		$mockDisk = \Mockery::mock();
		$mockDisk->shouldReceive('temporaryUploadUrl')
			->once()
			->andReturn(['url' => 'https://dooh-test-bucket.s3.amazonaws.com/tmp/creatives/test.mp4?X-Amz-Signature=abc', 'headers' => ['Content-Type' => 'video/mp4']]);
		$mockDisk->shouldReceive('url')
			->once()
			->andReturn('https://dooh-test-bucket.s3.amazonaws.com/tmp/creatives/test.mp4');

		Storage::shouldReceive('disk')->with('s3')->andReturn($mockDisk);

		$this->postJson('/admin/api/core/upload/presign', [
			'filename' => 'spot.mp4',
			'content_type' => 'video/mp4',
			'folder' => 'creatives',
			'file_size' => 204800,
		])->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.mode', 's3')
			->assertJsonPath('data.upload_url', 'https://dooh-test-bucket.s3.amazonaws.com/tmp/creatives/test.mp4?X-Amz-Signature=abc')
			->assertJsonPath('data.url', 'https://dooh-test-bucket.s3.amazonaws.com/tmp/creatives/test.mp4');
	}

	public function test_promote_returns_permanent_url_when_tmp_was_already_promoted(): void
	{
		Storage::fake('public');
		Storage::disk('public')->put('creatives/2026/12/already-moved.gif', 'gif-data');

		$service = app(\Modules\Core\Services\FileUploadService::class);
		$promoted = $service->promote('https://cdn.example.com/tmp/creatives/2026/12/already-moved.gif', 'creatives', 'public');

		$this->assertSame(Storage::disk('public')->url('creatives/2026/12/already-moved.gif'), $promoted);
	}
}
