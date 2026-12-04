<?php

namespace Modules\Core\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class FileUploadService
{
	public function upload(UploadedFile $file, string $folder = 'general', string $disk = 'public', bool $temporary = true): array
	{
		$sanitizedFolder = preg_replace('/[^a-zA-Z0-9_\-]/', '', $folder) ?: 'general';
		$dateFolder = now()->format('Y/m');
		$clientExt = strtolower($file->getClientOriginalExtension());
		$detectedExt = strtolower($file->extension() ?: $clientExt) ?: 'bin';

		// Block dangerous script extensions
		if (in_array($clientExt, ['php', 'phtml', 'phar', 'sh', 'exe', 'bat', 'cmd', 'cgi', 'pl', 'js', 'html', 'htm', 'svg'], true)) {
			throw new \InvalidArgumentException('Uploaded file extension is not permitted.');
		}

		$filename = (string) Str::uuid() . '.' . $detectedExt;
		$prefix = $temporary ? 'tmp/' : '';
		$targetPath = "{$prefix}{$sanitizedFolder}/{$dateFolder}";

		$path = $file->storeAs($targetPath, $filename, $disk);

		return [
			'url' => Storage::disk($disk)->url($path),
			'path' => $path,
			'original_name' => $file->getClientOriginalName(),
			'file_size' => $file->getSize(),
			'mime_type' => $file->getClientMimeType() ?: $file->getMimeType(),
			'extension' => $detectedExt,
		];
	}

	public function promote(string $urlOrPath, string $targetFolder, string $disk = 'public'): string
	{
		$sanitizedFolder = preg_replace('/[^a-zA-Z0-9_\-]/', '', $targetFolder) ?: 'general';
		$relativePath = $this->resolveStoragePath($urlOrPath);
		if (!$relativePath || !str_starts_with($relativePath, "tmp/{$sanitizedFolder}/")) {
			return $urlOrPath;
		}

		$storage = Storage::disk($disk);
		if (!$storage->exists($relativePath)) {
			return $urlOrPath;
		}

		$permanentPath = substr($relativePath, strlen('tmp/'));
		$storage->move($relativePath, $permanentPath);

		return $storage->url($permanentPath);
	}

	public function generateGifThumbnail(string $urlOrPath, string $targetFolder = 'creatives', int $maxWidth = 240, string $disk = 'public'): ?string
	{
		$relativePath = $this->resolveStoragePath($urlOrPath);
		if (!$relativePath || !preg_match('/\.gif$/i', $relativePath) || !function_exists('imagecreatefromgif')) {
			return null;
		}

		$storage = Storage::disk($disk);
		if (!$storage->exists($relativePath)) {
			return null;
		}

		$source = @imagecreatefromgif($storage->path($relativePath));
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

	public function pruneTemporaryFiles(int $olderThanHours = 24, string $disk = 'public'): int
	{
		$storage = Storage::disk($disk);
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

		if (!preg_match('/^https?:\/\//i', $urlOrPath) && !str_starts_with($urlOrPath, '/')) {
			return ltrim($urlOrPath, '/');
		}

		return null;
	}

	public function delete(string $path, string $disk = 'public'): bool
	{
		if (Storage::disk($disk)->exists($path)) {
			return Storage::disk($disk)->delete($path);
		}

		return false;
	}
}
