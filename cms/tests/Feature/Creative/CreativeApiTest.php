<?php

namespace Tests\Feature\Creative;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Creative\Models\Creative;
use Tests\TestCase;

class CreativeApiTest extends TestCase
{
	use RefreshDatabase;

	protected function setUp(): void
	{
		parent::setUp();
		$this->artisan('migrate');
	}

	public function test_unauthenticated_request_is_rejected_with_401(): void
	{
		$response = $this->getJson('/admin/api/creative');
		$response->assertStatus(401)
			->assertJsonPath('status', 'error')
			->assertJsonPath('message', 'Unauthenticated.');
	}

	public function test_list_creatives_returns_paginated_json(): void
	{
		$this->authenticateAsSuperAdmin();

		Creative::create([
			'code' => 'CR-TEST-001',
			'name' => 'Sample Creative Promo',
			'type' => 'video',
			'status' => 'approved',
			'media_url' => 'https://example.com/video.mp4',
			'width' => 1920,
			'height' => 1080,
			'aspect_ratio' => '16:9',
			'duration_seconds' => 15,
		]);

		$response = $this->getJson('/admin/api/creative');

		$response->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonCount(1, 'data')
			->assertJsonPath('data.0.code', 'CR-TEST-001')
			->assertJsonStructure([
				'status',
				'message',
				'data',
				'pagination' => [
					'current_page',
					'last_page',
					'per_page',
					'total',
				],
			]);
	}

	public function test_create_creative_forces_pending_review_and_sets_creator(): void
	{
		$user = $this->authenticateAsSuperAdmin();

		$payload = [
			'name' => 'New Digital Banner',
			'type' => 'image',
			'media_url' => 'https://example.com/banner.jpg',
			'width' => 1080,
			'height' => 1920,
			'duration_seconds' => 10,
		];

		$response = $this->postJson('/admin/api/creative', $payload);

		$response->assertStatus(201)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.name', 'New Digital Banner')
			->assertJsonPath('data.aspect_ratio', '9:16')
			->assertJsonPath('data.status', 'pending_review')
			->assertJsonPath('data.creator.id', $user->id);

		$this->assertDatabaseHas('creatives', [
			'name' => 'New Digital Banner',
			'status' => 'pending_review',
			'user_id' => $user->id,
		]);
	}

	public function test_reviewer_can_create_creative_with_approved_status(): void
	{
		$user = $this->authenticateAsSuperAdmin();

		$payload = [
			'name' => 'Emergency Internal Notice',
			'type' => 'image',
			'status' => 'approved',
			'media_url' => 'https://example.com/notice.jpg',
			'width' => 1920,
			'height' => 1080,
			'duration_seconds' => 10,
		];

		$response = $this->postJson('/admin/api/creative', $payload);

		$response->assertStatus(201)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.status', 'approved')
			->assertJsonPath('data.approver.id', $user->id);

		$this->assertDatabaseHas('creatives', [
			'name' => 'Emergency Internal Notice',
			'status' => 'approved',
			'approved_by' => $user->id,
		]);
	}

	public function test_batch_create_creatives_success(): void
	{
		$user = $this->authenticateAsSuperAdmin();

		$payload = [
			'items' => [
				[
					'name' => 'Asset One',
					'type' => 'image',
					'media_url' => 'https://example.com/img1.jpg',
					'width' => 1920,
					'height' => 1080,
					'duration_seconds' => 10,
				],
				[
					'name' => 'Asset Two',
					'type' => 'video',
					'media_url' => 'https://example.com/vid2.mp4',
					'width' => 1080,
					'height' => 1920,
					'duration_seconds' => 15,
				],
			],
		];

		$response = $this->postJson('/admin/api/creative/batch', $payload);

		$response->assertStatus(201)
			->assertJsonPath('status', 'success')
			->assertJsonCount(2, 'data')
			->assertJsonPath('data.0.name', 'Asset One')
			->assertJsonPath('data.1.name', 'Asset Two');

		$this->assertDatabaseHas('creatives', ['name' => 'Asset One', 'user_id' => $user->id]);
		$this->assertDatabaseHas('creatives', ['name' => 'Asset Two', 'user_id' => $user->id]);
	}

	public function test_review_records_approver_and_timestamp(): void
	{
		$reviewer = $this->authenticateAsSuperAdmin();

		$creative = Creative::create([
			'code' => 'CR-STATUS-001',
			'name' => 'Review Test Creative',
			'type' => 'video',
			'status' => 'pending_review',
			'media_url' => 'https://example.com/video.mp4',
			'width' => 1920,
			'height' => 1080,
		]);

		$response = $this->patchJson("/admin/api/creative/{$creative->id}/status", [
			'status' => 'approved',
		]);

		$response->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.status', 'approved')
			->assertJsonPath('data.approver.id', $reviewer->id)
			->assertJsonPath('data.approved_by', $reviewer->id);

		$this->assertDatabaseHas('creatives', [
			'id' => $creative->id,
			'status' => 'approved',
			'approved_by' => $reviewer->id,
		]);
	}

	public function test_create_image_creative_with_zip_url_is_rejected_with_422(): void
	{
		$this->authenticateAsSuperAdmin();

		$response = $this->postJson('/admin/api/creative', [
			'name' => 'Invalid Image with Zip',
			'type' => 'image',
			'media_url' => 'https://example.com/package.zip',
			'width' => 1920,
			'height' => 1080,
		]);

		$response->assertStatus(422)
			->assertJsonValidationErrors(['media_url']);
	}

	public function test_review_reject_records_reviewer_and_reason(): void
	{
		$reviewer = $this->authenticateAsSuperAdmin();

		$creative = Creative::create([
			'code' => 'CR-REJECT-001',
			'name' => 'Asset To Reject',
			'type' => 'video',
			'status' => 'pending_review',
			'media_url' => 'https://example.com/reject.mp4',
			'width' => 1920,
			'height' => 1080,
		]);

		$response = $this->patchJson("/admin/api/creative/{$creative->id}/status", [
			'status' => 'rejected',
			'rejection_reason' => 'Video resolution is too low.',
		]);

		$response->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.status', 'rejected')
			->assertJsonPath('data.approver.id', $reviewer->id)
			->assertJsonPath('data.rejection_reason', 'Video resolution is too low.');

		$this->assertDatabaseHas('creatives', [
			'id' => $creative->id,
			'status' => 'rejected',
			'approved_by' => $reviewer->id,
			'rejection_reason' => 'Video resolution is too low.',
		]);
	}

	public function test_cannot_re_review_approved_creative(): void
	{
		$this->authenticateAsSuperAdmin();

		$creative = Creative::create([
			'code' => 'CR-LOCKED-001',
			'name' => 'Locked Asset',
			'type' => 'video',
			'status' => 'approved',
			'media_url' => 'https://example.com/locked.mp4',
			'width' => 1920,
			'height' => 1080,
		]);

		$response = $this->patchJson("/admin/api/creative/{$creative->id}/status", [
			'status' => 'rejected',
			'rejection_reason' => 'Trying to reject approved asset',
		]);

		$response->assertStatus(422)
			->assertJsonPath('status', 'error')
			->assertJsonPath('message', 'Approved creatives cannot have their status changed.');
	}

	public function test_update_approved_creative_preserves_approved_status(): void
	{
		$this->authenticateAsSuperAdmin();

		$creative = Creative::create([
			'code' => 'CR-EDIT-001',
			'name' => 'Initial Name',
			'type' => 'video',
			'status' => 'approved',
			'media_url' => 'https://example.com/vid.mp4',
			'width' => 1920,
			'height' => 1080,
		]);

		$response = $this->putJson("/admin/api/creative/{$creative->id}", [
			'name' => 'Updated Name for Asset',
			'status' => 'pending_review',
		]);

		$response->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.name', 'Updated Name for Asset')
			->assertJsonPath('data.status', 'approved');

		$this->assertDatabaseHas('creatives', [
			'id' => $creative->id,
			'name' => 'Updated Name for Asset',
			'status' => 'approved',
		]);
	}

	public function test_batch_review_creatives(): void
	{
		$reviewer = $this->authenticateAsSuperAdmin();

		$c1 = Creative::create([
			'code' => 'CR-BATCH-001',
			'name' => 'Batch One',
			'type' => 'video',
			'status' => 'pending_review',
			'media_url' => 'https://example.com/1.mp4',
			'width' => 1920,
			'height' => 1080,
		]);

		$c2 = Creative::create([
			'code' => 'CR-BATCH-002',
			'name' => 'Batch Two',
			'type' => 'video',
			'status' => 'pending_review',
			'media_url' => 'https://example.com/2.mp4',
			'width' => 1920,
			'height' => 1080,
		]);

		$response = $this->postJson('/admin/api/creative/batch-status', [
			'ids' => [$c1->id, $c2->id],
			'status' => 'approved',
		]);

		$response->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.updated_count', 2);

		$this->assertDatabaseHas('creatives', ['id' => $c1->id, 'status' => 'approved', 'approved_by' => $reviewer->id]);
		$this->assertDatabaseHas('creatives', ['id' => $c2->id, 'status' => 'approved', 'approved_by' => $reviewer->id]);
	}

	public function test_reviewer_changing_media_url_preserves_approved_status_and_updates_approver(): void
	{
		$reviewer = $this->authenticateAsSuperAdmin();

		$creative = Creative::create([
			'code' => 'CR-REV-001',
			'name' => 'Initial Asset',
			'type' => 'video',
			'status' => 'approved',
			'media_url' => 'https://example.com/initial.mp4',
			'width' => 1920,
			'height' => 1080,
			'approved_by' => $reviewer->id,
			'approved_at' => now()->subDay(),
		]);

		$response = $this->putJson("/admin/api/creative/{$creative->id}", [
			'name' => 'Initial Asset',
			'media_url' => 'https://example.com/new_reviewer_media.mp4',
			'status' => 'approved',
		]);

		$response->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.status', 'approved')
			->assertJsonPath('data.media_url', 'https://example.com/new_reviewer_media.mp4')
			->assertJsonPath('data.approver.id', $reviewer->id);

		$this->assertDatabaseHas('creatives', [
			'id' => $creative->id,
			'status' => 'approved',
			'media_url' => 'https://example.com/new_reviewer_media.mp4',
			'approved_by' => $reviewer->id,
		]);
	}

	public function test_non_reviewer_changing_media_url_resets_status_to_pending_review(): void
	{
		$perm = \Modules\User\Models\Permission::firstOrCreate(
			['name' => 'creative.edit'],
			['module' => 'creative', 'display_name' => 'Edit Creative']
		);
		$regularRole = \Modules\User\Models\Role::firstOrCreate(['name' => 'advertiser'], ['display_name' => 'Advertiser']);
		$regularRole->permissions()->syncWithoutDetaching([$perm->id]);

		$regularUser = \Modules\User\Models\User::create([
			'name' => 'Jane Regular',
			'email' => 'jane@regular.com',
			'password' => \Illuminate\Support\Facades\Hash::make('password123'),
			'role_id' => $regularRole->id,
			'permission_type' => \Modules\User\Models\User::PERMISSION_TYPE_ROLE,
		]);
		$this->actingAs($regularUser, 'web');

		$creative = Creative::create([
			'code' => 'CR-NORM-001',
			'name' => 'Approved Commercial',
			'type' => 'video',
			'status' => 'approved',
			'media_url' => 'https://example.com/original.mp4',
			'width' => 1920,
			'height' => 1080,
			'approved_by' => $regularUser->id,
			'approved_at' => now()->subDays(2),
		]);

		$response = $this->putJson("/admin/api/creative/{$creative->id}", [
			'name' => 'Approved Commercial',
			'media_url' => 'https://example.com/hacked_content.mp4',
		]);

		$response->assertStatus(200)
			->assertJsonPath('status', 'success')
			->assertJsonPath('data.status', 'pending_review')
			->assertJsonPath('data.media_url', 'https://example.com/hacked_content.mp4');

		$this->assertDatabaseHas('creatives', [
			'id' => $creative->id,
			'status' => 'pending_review',
			'media_url' => 'https://example.com/hacked_content.mp4',
			'approved_by' => null,
			'approved_at' => null,
		]);
	}

	public function test_create_vast_creative_preserves_submitted_dimensions_and_duration_even_on_empty_reparse(): void
	{
		$this->authenticateAsSuperAdmin();
		\Illuminate\Support\Facades\Http::fake([
			'https://ads.example.com/vast*' => \Illuminate\Support\Facades\Http::response('<VAST version="3.0"></VAST>', 200),
		]);

		$response = $this->postJson('/admin/api/creative', [
			'name' => 'GAM VAST 720p',
			'type' => 'vast',
			'media_url' => 'https://ads.example.com/vast?correlator=[TIMESTAMP]',
			'width' => 1280,
			'height' => 720,
			'duration_seconds' => 10,
		]);

		$response->assertStatus(201)
			->assertJsonPath('data.width', 1280)
			->assertJsonPath('data.height', 720)
			->assertJsonPath('data.duration_seconds', 10)
			->assertJsonPath('data.aspect_ratio', '16:9');
	}

	public function test_list_creatives_filters_by_orientation(): void
	{
		$this->authenticateAsSuperAdmin();

		$landscape = Creative::create(['code' => 'CR-ORI-L', 'name' => 'Landscape Ad', 'type' => 'image', 'status' => 'approved', 'media_url' => 'https://example.com/l.jpg', 'width' => 1920, 'height' => 1080]);
		$portrait = Creative::create(['code' => 'CR-ORI-P', 'name' => 'Portrait Ad', 'type' => 'image', 'status' => 'approved', 'media_url' => 'https://example.com/p.jpg', 'width' => 1080, 'height' => 1920]);
		$square = Creative::create(['code' => 'CR-ORI-S', 'name' => 'Square Ad', 'type' => 'image', 'status' => 'approved', 'media_url' => 'https://example.com/s.jpg', 'width' => 1080, 'height' => 1080]);
		$ribbon = Creative::create(['code' => 'CR-ORI-R', 'name' => 'Ribbon Ad', 'type' => 'image', 'status' => 'approved', 'media_url' => 'https://example.com/r.jpg', 'width' => 3840, 'height' => 1080]);
		Creative::create(['code' => 'CR-ORI-V', 'name' => 'Dynamic VAST', 'type' => 'vast', 'status' => 'approved', 'media_url' => 'https://example.com/vast.xml', 'width' => null, 'height' => null]);

		$this->getJson('/admin/api/creative?orientation=landscape')->assertStatus(200)->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $landscape->id);
		$this->getJson('/admin/api/creative?orientation=portrait')->assertStatus(200)->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $portrait->id);
		$this->getJson('/admin/api/creative?orientation=square')->assertStatus(200)->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $square->id);
		$this->getJson('/admin/api/creative?orientation=ribbon')->assertStatus(200)->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $ribbon->id);
	}

	public function test_update_creative_validates_media_url_for_type(): void
	{
		$this->authenticateAsSuperAdmin();

		$creative = Creative::create([
			'code' => 'CR-VAL-UPD',
			'name' => 'Video Creative',
			'type' => 'video',
			'status' => 'pending_review',
			'media_url' => 'https://example.com/valid.mp4',
			'width' => 1920,
			'height' => 1080,
		]);

		$this->putJson("/admin/api/creative/{$creative->id}", [
			'media_url' => 'https://example.com/not-a-video.png',
		])->assertStatus(422)->assertJsonValidationErrors(['media_url']);
	}

	public function test_updating_rejected_creative_resubmits_to_pending_review(): void
	{
		$this->authenticateAsSuperAdmin();

		$creative = Creative::create([
			'code' => 'CR-REJ-001',
			'name' => 'Rejected Asset',
			'type' => 'video',
			'status' => 'rejected',
			'rejection_reason' => 'Wrong title',
			'media_url' => 'https://example.com/clip.mp4',
			'width' => 1920,
			'height' => 1080,
		]);

		$this->putJson("/admin/api/creative/{$creative->id}", [
			'name' => 'Fixed Asset Name',
		])->assertStatus(200)
			->assertJsonPath('data.status', 'pending_review')
			->assertJsonPath('data.rejection_reason', null);

		$this->assertDatabaseHas('creatives', [
			'id' => $creative->id,
			'name' => 'Fixed Asset Name',
			'status' => 'pending_review',
			'rejection_reason' => null,
		]);
	}

	public function test_delete_creative_blocked_when_attached_to_active_line_item_and_allowed_when_paused(): void
	{
		$this->authenticateAsSuperAdmin();

		$campaign = \Modules\Delivery\Models\Campaign::create([
			'code' => 'CMP-CR-GUARD',
			'name' => 'Creative Guard Campaign',
			'start_date' => '2026-01-01',
			'end_date' => '2026-12-31',
			'status' => 'active',
		]);

		$creative = Creative::create([
			'code' => 'CR-IN-USE',
			'name' => 'In Use Creative',
			'type' => 'video',
			'status' => 'approved',
			'media_url' => 'https://example.com/in-use.mp4',
			'width' => 1920,
			'height' => 1080,
		]);

		$lineItem = \Modules\Delivery\Models\LineItem::create([
			'campaign_id' => $campaign->id,
			'code' => 'LI-CR-GUARD',
			'name' => 'Active Guard Line Item',
			'start_date' => '2026-01-01',
			'end_date' => '2026-12-31',
			'status' => 'active',
		]);
		$lineItem->creatives()->attach($creative->id, ['weight' => 1, 'status' => 'active']);

		$this->getJson('/admin/api/creative?search=CR-IN-USE')
			->assertStatus(200)
			->assertJsonPath('data.0.active_line_items_count', 1);

		$this->deleteJson("/admin/api/creative/{$creative->id}")
			->assertStatus(422)
			->assertJsonPath('status', 'error');

		$lineItem->update(['status' => 'paused']);

		$this->deleteJson("/admin/api/creative/{$creative->id}")
			->assertStatus(200)
			->assertJsonPath('status', 'success');
	}

	public function test_create_image_creative_with_gif_url_succeeds(): void
	{
		$this->authenticateAsSuperAdmin();

		$this->postJson('/admin/api/creative', [
			'name' => 'Animated GIF Banner',
			'type' => 'image',
			'media_url' => 'https://cdn.example.com/promo.gif',
			'width' => 1920,
			'height' => 1080,
		])->assertStatus(201)->assertJsonPath('data.type', 'image')->assertJsonPath('data.media_url', 'https://cdn.example.com/promo.gif');
	}

	public function test_saving_creative_promotes_temporary_upload_to_permanent_storage(): void
	{
		$this->authenticateAsSuperAdmin();
		\Illuminate\Support\Facades\Storage::fake('public');
		$disk = \Illuminate\Support\Facades\Storage::disk('public');

		$uploadRes = $this->postJson('/admin/api/core/upload', [
			'file' => \Illuminate\Http\UploadedFile::fake()->create('banner.png', 200, 'image/png'),
			'folder' => 'creatives',
		])->assertStatus(200);

		$tmpPath = $uploadRes->json('data.path');
		$tmpUrl = $uploadRes->json('data.url');
		$this->assertStringStartsWith('tmp/creatives/', $tmpPath);

		$createRes = $this->postJson('/admin/api/creative', [
			'name' => 'Promoted Banner',
			'type' => 'image',
			'media_url' => $tmpUrl,
			'width' => 1920,
			'height' => 1080,
		])->assertStatus(201);

		$permanentPath = substr($tmpPath, strlen('tmp/'));
		$this->assertStringContainsString("/storage/{$permanentPath}", $createRes->json('data.media_url'));
		$this->assertStringNotContainsString('/storage/tmp/', $createRes->json('data.media_url'));
		$this->assertFalse($disk->exists($tmpPath));
		$this->assertTrue($disk->exists($permanentPath));

		$uploadRes2 = $this->postJson('/admin/api/core/upload', [
			'file' => \Illuminate\Http\UploadedFile::fake()->create('banner-v2.png', 200, 'image/png'),
			'folder' => 'creatives',
		])->assertStatus(200);

		$tmpPath2 = $uploadRes2->json('data.path');
		$permanentPath2 = substr($tmpPath2, strlen('tmp/'));
		$creativeId = $createRes->json('data.id');

		$updateRes = $this->putJson("/admin/api/creative/{$creativeId}", [
			'media_url' => $uploadRes2->json('data.url'),
		])->assertStatus(200);

		$this->assertStringContainsString("/storage/{$permanentPath2}", $updateRes->json('data.media_url'));
		$this->assertFalse($disk->exists($tmpPath2));
		$this->assertTrue($disk->exists($permanentPath2));
		$this->assertFalse($disk->exists($permanentPath));
	}

	public function test_updating_vast_creative_name_without_changing_url_skips_remote_vast_fetch(): void
	{
		$this->authenticateAsSuperAdmin();
		\Illuminate\Support\Facades\Http::fake();

		$creative = Creative::create([
			'code' => 'CR-VAST-SKIP',
			'name' => 'Original VAST',
			'type' => 'vast',
			'status' => 'approved',
			'media_url' => 'https://ads.example.com/vast.xml',
		]);

		$this->putJson("/admin/api/creative/{$creative->id}", [
			'name' => 'Renamed VAST',
		])->assertStatus(200)->assertJsonPath('data.name', 'Renamed VAST');

		\Illuminate\Support\Facades\Http::assertNothingSent();
	}

	public function test_saving_uploaded_gif_generates_static_thumbnail_and_cleans_up_on_replace(): void
	{
		$this->authenticateAsSuperAdmin();
		\Illuminate\Support\Facades\Storage::fake('public');
		$disk = \Illuminate\Support\Facades\Storage::disk('public');

		$img = imagecreatetruecolor(320, 180);
		ob_start();
		imagegif($img);
		$gifBinary = ob_get_clean();
		imagedestroy($img);

		$gifFile = \Illuminate\Http\UploadedFile::fake()->createWithContent('promo.gif', $gifBinary);
		$uploadRes = $this->postJson('/admin/api/core/upload', [
			'file' => $gifFile,
			'folder' => 'creatives',
		])->assertStatus(200);

		$createRes = $this->postJson('/admin/api/creative', [
			'name' => 'Uploaded GIF Banner',
			'type' => 'image',
			'media_url' => $uploadRes->json('data.url'),
			'width' => 320,
			'height' => 180,
		])->assertStatus(201);

		$thumbUrl = (string) $createRes->json('data.thumbnail_url');
		$this->assertStringContainsString('/storage/creatives/thumbs/', $thumbUrl);
		$this->assertStringEndsWith('.jpg', $thumbUrl);

		$thumbPath = ltrim((string) substr((string) parse_url($thumbUrl, PHP_URL_PATH), strlen('/storage/')), '/');
		$this->assertTrue($disk->exists($thumbPath));

		$pngUpload = $this->postJson('/admin/api/core/upload', [
			'file' => \Illuminate\Http\UploadedFile::fake()->create('static.png', 100, 'image/png'),
			'folder' => 'creatives',
		])->assertStatus(200);

		$creativeId = $createRes->json('data.id');
		$updateRes = $this->putJson("/admin/api/creative/{$creativeId}", [
			'media_url' => $pngUpload->json('data.url'),
		])->assertStatus(200);

		$this->assertNull($updateRes->json('data.thumbnail_url'));
		$this->assertFalse($disk->exists($thumbPath));
	}

	public function test_operator_can_upload_and_edit_but_cannot_approve_or_delete_creatives(): void
	{
		$this->seed(\Modules\User\Database\Seeders\RolePermissionSeeder::class);
		$operatorRole = \Modules\User\Models\Role::where('name', 'operator')->firstOrFail();
		$operator = \Modules\User\Models\User::create([
			'name' => 'Op User',
			'email' => 'op.creative@example.com',
			'password' => 'Password123!',
			'role_id' => $operatorRole->id,
			'permission_type' => \Modules\User\Models\User::PERMISSION_TYPE_ROLE,
		]);
		$this->actingAs($operator, 'sanctum');

		$createRes = $this->postJson('/admin/api/creative', [
			'name' => 'Op Creative',
			'type' => 'image',
			'status' => 'approved',
			'media_url' => 'https://cdn.example.com/op.jpg',
			'width' => 1920,
			'height' => 1080,
		])->assertStatus(201)->assertJsonPath('data.status', 'pending_review');

		$id = $createRes->json('data.id');
		$this->putJson("/admin/api/creative/{$id}", ['name' => 'Op Creative Updated'])->assertStatus(200);
		$this->putJson("/admin/api/creative/{$id}/status", ['status' => 'approved'])->assertStatus(403);
		$this->postJson('/admin/api/creative/batch-status', ['ids' => [$id], 'status' => 'approved'])->assertStatus(403);
		$this->deleteJson("/admin/api/creative/{$id}")->assertStatus(403);
	}

	public function test_non_admin_reviewer_with_creative_approve_can_review_other_users_creatives_and_pending_clears_review_fields(): void
	{
		$this->seed(\Modules\User\Database\Seeders\RolePermissionSeeder::class);
		$creator = \Modules\User\Models\User::create(['name' => 'Creator', 'email' => 'creator.c@example.com', 'password' => 'Password123!', 'permission_type' => \Modules\User\Models\User::PERMISSION_TYPE_DIRECT]);
		$reviewer = \Modules\User\Models\User::create(['name' => 'Reviewer', 'email' => 'reviewer.c@example.com', 'password' => 'Password123!', 'permission_type' => \Modules\User\Models\User::PERMISSION_TYPE_DIRECT]);
		$permIds = \Modules\User\Models\Permission::whereIn('name', ['creative.view', 'creative.approve'])->pluck('id')->all();
		$reviewer->directPermissions()->sync($permIds);

		$creative = Creative::create([
			'user_id' => $creator->id,
			'code' => 'CR-REV-01',
			'name' => 'Creator Asset',
			'type' => 'image',
			'status' => 'rejected',
			'approved_by' => $reviewer->id,
			'approved_at' => now(),
			'rejection_reason' => 'Old reason',
			'media_url' => 'https://cdn.example.com/rev.jpg',
		]);

		$this->actingAs($reviewer, 'sanctum');

		$this->getJson('/admin/api/creative')->assertStatus(200)->assertJsonPath('pagination.total', 1);

		$this->postJson('/admin/api/creative/batch-status', ['ids' => [$creative->id], 'status' => 'pending_review'])
			->assertStatus(200)
			->assertJsonPath('data.updated_count', 1);

		$creative->refresh();
		$this->assertSame('pending_review', $creative->status);
		$this->assertNull($creative->approved_by);
		$this->assertNull($creative->approved_at);
		$this->assertNull($creative->rejection_reason);

		$this->putJson("/admin/api/creative/{$creative->id}/status", ['status' => 'approved'])
			->assertStatus(200)
			->assertJsonPath('data.status', 'approved')
			->assertJsonPath('data.approver.id', $reviewer->id);
	}
}
