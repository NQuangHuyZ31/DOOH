<?php

namespace Modules\Core\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class FileUploadService
{
	private const BLOCKED_EXTENSIONS = ['php', 'phtml', 'phar', 'sh', 'exe', 'bat', 'cmd', 'cgi', 'pl', 'js', 'html', 'htm', 'svg'];

	public function resolveDisk(?string $disk = null): string
	{
		if ($disk !== null && $disk !== '') {
			return $disk;
		}

		return config('filesystems.default') === 's3' && !empty(config('filesystems.disks.s3.bucket')) ? 's3' : 'public';
	}

	public function isS3Enabled(): bool
	{
		return $this->resolveDisk() === 's3';
	}

	public function createPresignedUpload(string $filename, string $contentType, string $folder = 'general', int $expiresMinutes = 15): array
	{
		$ext = strtolower(pathinfo($filename, PATHINFO_EXTENSION));
		if ($ext !== '' && in_array($ext, self::BLOCKED_EXTENSIONS, true)) {
			throw new \InvalidArgumentException('Uploaded file extension is not permitted.');
		}

		if (!$this->isS3Enabled()) {
			return ['mode' => 'local'];
		}

		$sanitizedFolder = preg_replace('/[^a-zA-Z0-9_\-]/', '', $folder) ?: 'general';
		$path = 'tmp/' . $sanitizedFolder . '/' . now()->format('Y/m') . '/' . Str::uuid() . '.' . ($ext ?: 'bin');
		$presigned = Storage::disk('s3')->temporaryUploadUrl($path, now()->addMinutes($expiresMinutes), ['ContentType' => $contentType]);

		return [
			'mode' => 's3',
			'upload_url' => $presigned['url'],
			'headers' => $presigned['headers'] ?? ['Content-Type' => $contentType],
			'path' => $path,
			'url' => Storage::disk('s3')->url($path),
			'expires_in' => $expiresMinutes * 60,
		];
	}

	public function upload(UploadedFile $file, string $folder = 'general', ?string $disk = null, bool $temporary = true): array
	{
		$targetDisk = $this->resolveDisk($disk);
		$sanitizedFolder = preg_replace('/[^a-zA-Z0-9_\-]/', '', $folder) ?: 'general';
		$dateFolder = now()->format('Y/m');
		$clientExt = strtolower($file->getClientOriginalExtension());
		$detectedExt = strtolower($file->extension() ?: $clientExt) ?: 'bin';

		if (in_array($clientExt, self::BLOCKED_EXTENSIONS, true)) {
			throw new \InvalidArgumentException('Uploaded file extension is not permitted.');
		}

		$filename = (string) Str::uuid() . '.' . $detectedExt;
		$prefix = $temporary ? 'tmp/' : '';
		$targetPath = "{$prefix}{$sanitizedFolder}/{$dateFolder}";

		$path = $file->storeAs($targetPath, $filename, $targetDisk);

		return [
			'url' => Storage::disk($targetDisk)->url($path),
			'path' => $path,
			'original_name' => $file->getClientOriginalName(),
			'file_size' => $file->getSize(),
			'mime_type' => $file->getClientMimeType() ?: $file->getMimeType(),
			'extension' => $detectedExt,
		];
	}

	public function promote(string $urlOrPath, string $targetFolder, ?string $disk = null): string
	{
		$targetDisk = $this->resolveDisk($disk);
		$sanitizedFolder = preg_replace('/[^a-zA-Z0-9_\-]/', '', $targetFolder) ?: 'general';
		$relativePath = $this->resolveStoragePath($urlOrPath);
		if (!$relativePath || !str_starts_with($relativePath, "tmp/{$sanitizedFolder}/")) {
			return $urlOrPath;
		}

		$storage = Storage::disk($targetDisk);
		$permanentPath = substr($relativePath, strlen('tmp/'));
		if (!$storage->exists($relativePath)) {
			return $storage->exists($permanentPath) ? $storage->url($permanentPath) : $urlOrPath;
		}

		$storage->move($relativePath, $permanentPath);

		return $storage->url($permanentPath);
	}

	public function generateGifThumbnail(string $urlOrPath, string $targetFolder = 'creatives', int $maxWidth = 240, ?string $disk = null): ?string
	{
		$targetDisk = $this->resolveDisk($disk);
		$relativePath = $this->resolveStoragePath($urlOrPath);
		if (!$relativePath || !preg_match('/\.gif$/i', $relativePath) || !function_exists('imagecreatefromstring')) {
			return null;
		}

		$storage = Storage::disk($targetDisk);
		if (!$storage->exists($relativePath)) {
			return null;
		}

		$raw = $storage->get($relativePath);
		$source = $raw ? @imagecreatefromstring($raw) : false;
		if (!$source) {
			return null;
		}

		$srcW = imagesx($source);
		$srcH = imagesy($source);
		if ($srcW <= 0 || $srcH <= 0) {
			imagedestroy($source);
			return null;
		}

		$targetW = $srcW > $maxWidth ? $maxWidth : $srcW;
		$targetH = max(1, (int) round(($srcH * $targetW) / $srcW));
		$canvas = imagecreatetruecolor($targetW, $targetH);
		$white = imagecolorallocate($canvas, 255, 255, 255);
		imagefilledrectangle($canvas, 0, 0, $targetW, $targetH, $white);
		imagecopyresampled($canvas, $source, 0, 0, 0, 0, $targetW, $targetH, $srcW, $srcH);

		ob_start();
		imagejpeg($canvas, null, 82);
		$binary = ob_get_clean();

		imagedestroy($canvas);
		imagedestroy($source);

		if (!$binary) {
			return null;
		}

		$sanitizedFolder = preg_replace('/[^a-zA-Z0-9_\-]/', '', $targetFolder) ?: 'general';
		$thumbPath = "{$sanitizedFolder}/thumbs/" . now()->format('Y/m') . '/' . pathinfo($relativePath, PATHINFO_FILENAME) . '.jpg';
		$storage->put($thumbPath, $binary);

		return $storage->url($thumbPath);
	}

	public function pruneTemporaryFiles(int $olderThanHours = 24, ?string $disk = null): int
	{
		$storage = Storage::disk($this->resolveDisk($disk));
		if (!$storage->exists('tmp')) {
			return 0;
		}

		$cutoff = now()->subHours(max(1, $olderThanHours))->getTimestamp();
		$deleted = 0;

		foreach ($storage->allFiles('tmp') as $file) {
			if ($storage->lastModified($file) <= $cutoff && $storage->delete($file)) {
				$deleted++;
			}
		}

		foreach (array_reverse($storage->allDirectories('tmp')) as $dir) {
			if (empty($storage->allFiles($dir)) && empty($storage->allDirectories($dir))) {
				$storage->deleteDirectory($dir);
			}
		}

		return $deleted;
	}

	public function resolveStoragePath(string $urlOrPath): ?string
	{
		if ($urlOrPath === '') {
			return null;
		}

		$path = parse_url($urlOrPath, PHP_URL_PATH) ?: $urlOrPath;
		$pos = strpos($path, '/storage/');
		if ($pos !== false) {
			return ltrim(substr($path, $pos + strlen('/storage/')), '/');
		}

		if (preg_match('/(?:^|\/)((?:tmp|creatives|general)\/.+)$/', $path, $matches)) {
			return $matches[1];
		}

		if (!preg_match('/^https?:\/\//i', $urlOrPath) && !str_starts_with($urlOrPath, '/')) {
			return ltrim($urlOrPath, '/');
		}

		return null;
	}

	public function delete(string $path, ?string $disk = null): bool
	{
		$storage = Storage::disk($this->resolveDisk($disk));
		if ($storage->exists($path)) {
			return $storage->delete($path);
		}

		return false;
	}
}
