<?php

namespace Modules\Core\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Modules\Core\Http\Requests\PresignUploadRequest;
use Modules\Core\Http\Requests\UploadFileRequest;
use Modules\Core\Services\FileUploadService;

class UploadController extends BaseController
{
	public function __construct(
		protected FileUploadService $fileUploadService
	) {}

	public function store(UploadFileRequest $request): JsonResponse
	{
		$file = $request->file('file');
		$folder = $request->input('folder', 'general');

		$result = $this->fileUploadService->upload($file, $folder);

		return $this->respondSuccess($result, 'File uploaded successfully.');
	}

	public function presign(PresignUploadRequest $request): JsonResponse
	{
		$validated = $request->validated();
		try {
			$result = $this->fileUploadService->createPresignedUpload(
				(string) $validated['filename'],
				(string) $validated['content_type'],
				(string) ($validated['folder'] ?? 'general')
			);

			return $this->respondSuccess($result, 'Presigned upload generated.');
		} catch (\InvalidArgumentException $e) {
			return $this->respondError($e->getMessage(), 422);
		}
	}
}
