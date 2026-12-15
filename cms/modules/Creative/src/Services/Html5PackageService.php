<?php

namespace Modules\Creative\Services;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Modules\Core\Services\FileUploadService;

class Html5PackageService
{
	private const MAX_FILES = 200;
	private const MAX_UNCOMPRESSED_BYTES = 31457280; // 30MB
	private const SANDBOX_ATTR = 'allow-scripts allow-same-origin';
	private const S3_UPLOAD_CONCURRENCY = 15;
	private const MIME_TYPES = [
		'html' => 'text/html; charset=utf-8', 'htm' => 'text/html; charset=utf-8', 'css' => 'text/css; charset=utf-8',
		'js' => 'application/javascript; charset=utf-8', 'mjs' => 'application/javascript; charset=utf-8', 'json' => 'application/json',
		'png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'webp' => 'image/webp', 'gif' => 'image/gif', 'svg' => 'image/svg+xml',
		'woff' => 'font/woff', 'woff2' => 'font/woff2', 'ttf' => 'font/ttf', 'otf' => 'font/otf',
		'mp4' => 'video/mp4', 'webm' => 'video/webm', 'mp3' => 'audio/mpeg', 'ogg' => 'audio/ogg', 'txt' => 'text/plain', 'xml' => 'application/xml',
	];
	private const ALLOWED_EXTENSIONS = [
		'html', 'htm', 'css', 'js', 'mjs', 'json',
		'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg',
		'woff', 'woff2', 'ttf', 'otf',
		'mp4', 'webm', 'mp3', 'ogg', 'txt', 'xml',
	];

	public function __construct(protected FileUploadService $fileUploadService) {}

	public function preparePackage(string $mediaUrl, ?string $disk = null): array
	{
		if (!$this->isZipUrl($mediaUrl)) {
			if (!str_starts_with(strtolower($mediaUrl), 'https://') && !str_starts_with($mediaUrl, '/storage/')) {
				throw new \DomainException('HTML5 creative URL must use HTTPS or be an uploaded .zip package.');
			}

			return ['entry_url' => $mediaUrl, 'sandbox' => self::SANDBOX_ATTR];
		}

		$targetDisk = $this->fileUploadService->resolveDisk($disk);
		$storage = Storage::disk($targetDisk);
		$relativeZipPath = $this->fileUploadService->resolveStoragePath($mediaUrl);
		if (!$relativeZipPath || !$storage->exists($relativeZipPath)) {
			return ['entry_url' => $mediaUrl, 'sandbox' => self::SANDBOX_ATTR];
		}

		if (!class_exists(\ZipArchive::class)) {
			throw new \DomainException('PHP ZipArchive extension is required to extract HTML5 packages.');
		}

		[$fullZipPath, $isTempLocal] = $this->resolveLocalZipPath($storage, $targetDisk, $relativeZipPath);
		$zip = new \ZipArchive();
		if ($zip->open($fullZipPath) !== true) {
			if ($isTempLocal && file_exists($fullZipPath)) {
				@unlink($fullZipPath);
			}
			throw new \DomainException('Unable to open HTML5 .zip package.');
		}

		$entries = [];
		$totalBytes = 0;

		try {
			if ($zip->numFiles === 0 || $zip->numFiles > self::MAX_FILES) {
				throw new \DomainException('HTML5 .zip package must contain between 1 and ' . self::MAX_FILES . ' files.');
			}

			for ($i = 0; $i < $zip->numFiles; $i++) {
				$stat = $zip->statIndex($i);
				$name = $stat['name'] ?? '';
				if ($name === '' || str_ends_with($name, '/') || str_starts_with($name, '__MACOSX/')) {
					continue;
				}

				$this->assertSafeEntryPath($name);
				$ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
				if (!in_array($ext, self::ALLOWED_EXTENSIONS, true)) {
					throw new \DomainException("Disallowed file type in HTML5 package: {$name}");
				}

				$totalBytes += (int) ($stat['size'] ?? 0);
				if ($totalBytes > self::MAX_UNCOMPRESSED_BYTES) {
					throw new \DomainException('HTML5 package exceeds maximum uncompressed size of 30MB.');
				}

				$entries[] = ['index' => $i, 'name' => $name];
			}

			$stripPrefix = $this->detectRootPrefix($entries);
			$hasIndex = false;
			foreach ($entries as $entry) {
				$normalized = $stripPrefix !== '' ? substr($entry['name'], strlen($stripPrefix)) : $entry['name'];
				if (strtolower($normalized) === 'index.html') {
					$hasIndex = true;
					break;
				}
			}

			if (!$hasIndex) {
				throw new \DomainException('HTML5 .zip package must contain an index.html file at the root.');
			}

			$extractDir = 'creatives/html5/' . Str::uuid();
			$this->uploadExtractedEntries($zip, $entries, $stripPrefix, $extractDir, $storage, $targetDisk);
		} finally {
			$zip->close();
			if ($isTempLocal && file_exists($fullZipPath)) {
				@unlink($fullZipPath);
			}
		}

		// Clean up original uploaded .zip archive after safe extraction
		$storage->delete($relativeZipPath);

		return [
			'entry_url' => $storage->url("{$extractDir}/index.html"),
			'extracted_dir' => $extractDir,
			'files_count' => count($entries),
			'sandbox' => self::SANDBOX_ATTR,
		];
	}

	public function deletePackage(?string $extractedDir, ?string $disk = null): void
	{
		if (!$extractedDir || !str_starts_with($extractedDir, 'creatives/html5/')) {
			return;
		}

		$storage = Storage::disk($this->fileUploadService->resolveDisk($disk));
		if ($storage->exists($extractedDir)) {
			$storage->deleteDirectory($extractedDir);
		}
	}

	protected function resolveLocalZipPath($storage, string $disk, string $relativePath): array
	{
		if ($disk !== 's3') {
			return [$storage->path($relativePath), false];
		}

		$tempPath = tempnam(sys_get_temp_dir(), 'dooh_zip_');
		$read = $storage->readStream($relativePath);
		$write = $read ? fopen($tempPath, 'wb') : false;
		if (!$read || !$write) {
			if (is_resource($read)) fclose($read);
			if (is_resource($write)) fclose($write);
			throw new \DomainException('Unable to download HTML5 .zip package from S3.');
		}
		stream_copy_to_stream($read, $write);
		fclose($read);
		fclose($write);

		return [$tempPath, true];
	}

	protected function uploadExtractedEntries(\ZipArchive $zip, array $entries, string $stripPrefix, string $extractDir, $storage, string $disk): void
	{
		$useAsyncS3 = $disk === 's3' && method_exists($storage, 'getClient') && class_exists(\Aws\S3\S3Client::class) && $storage->getClient() instanceof \Aws\S3\S3Client;
		if (!$useAsyncS3) {
			foreach ($entries as $entry) {
				$relative = $stripPrefix !== '' ? substr($entry['name'], strlen($stripPrefix)) : $entry['name'];
				$stream = $zip->getStream($entry['name']);
				if ($stream === false) {
					throw new \DomainException("Failed to read file from HTML5 package: {$entry['name']}");
				}
				$storage->put("{$extractDir}/{$relative}", $stream);
				fclose($stream);
			}
			return;
		}

		$client = $storage->getClient();
		$bucket = (string) config('filesystems.disks.s3.bucket');
		foreach (array_chunk($entries, self::S3_UPLOAD_CONCURRENCY) as $chunk) {
			$promises = [];
			foreach ($chunk as $entry) {
				$relative = $stripPrefix !== '' ? substr($entry['name'], strlen($stripPrefix)) : $entry['name'];
				$body = $zip->getFromName($entry['name']);
				if ($body === false) {
					throw new \DomainException("Failed to read file from HTML5 package: {$entry['name']}");
				}
				$ext = strtolower(pathinfo($relative, PATHINFO_EXTENSION));
				$promises[] = $client->putObjectAsync([
					'Bucket' => $bucket,
					'Key' => "{$extractDir}/{$relative}",
					'Body' => $body,
					'ContentType' => self::MIME_TYPES[$ext] ?? 'application/octet-stream',
				]);
			}
			foreach (\GuzzleHttp\Promise\Utils::settle($promises)->wait() as $result) {
				if (($result['state'] ?? '') !== 'fulfilled') {
					throw new \DomainException('Failed to upload extracted HTML5 asset to S3.');
				}
			}
		}
	}

	protected function isZipUrl(string $url): bool
	{
		return (bool) preg_match('/\.zip(\?.*)?$/i', $url);
	}

	protected function assertSafeEntryPath(string $name): void
	{
		if (str_contains($name, "\0") || str_contains($name, '\\') || str_starts_with($name, '/')) {
			throw new \DomainException("Unsafe file path in HTML5 package: {$name}");
		}

		foreach (explode('/', $name) as $segment) {
			if ($segment === '..' || $segment === '.') {
				throw new \DomainException("Path traversal detected in HTML5 package: {$name}");
			}
		}
	}

	protected function detectRootPrefix(array $entries): string
	{
		if (empty($entries)) {
			return '';
		}

		$firstSegments = array_unique(array_map(fn ($e) => explode('/', $e['name'])[0], $entries));
		if (count($firstSegments) === 1 && str_contains($entries[0]['name'], '/')) {
			return $firstSegments[0] . '/';
		}

		return '';
	}
}
