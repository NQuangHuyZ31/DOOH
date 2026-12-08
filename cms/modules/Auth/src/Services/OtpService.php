<?php

namespace Modules\Auth\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Modules\Auth\Jobs\SendMailOPT;
use Modules\User\Models\User;

class OtpService
{
	public const MAX_OTP_ATTEMPTS = 5;
	public const MAX_OTP_RESENDS = 3;
	public const RESEND_COOLDOWN_SECONDS = 60;
	public const DEFAULT_OTP_TTL_MINUTES = 5;
	public const CACHE_PREFIX = 'auth_email_otp_';

	public function isEnabled(): bool
	{
		return filter_var(config('auth.email_otp.enabled', false), FILTER_VALIDATE_BOOLEAN);
	}

	public function getTtlMinutes(): int
	{
		return (int) config('auth.email_otp.ttl_minutes', self::DEFAULT_OTP_TTL_MINUTES);
	}

	public function getMaxAttempts(): int
	{
		return (int) config('auth.email_otp.max_attempts', self::MAX_OTP_ATTEMPTS);
	}

	public function initiate(User $user, ?string $ip = null, ?string $userAgent = null): array
	{
		$otp = $this->generateOtpCode();
		$tempToken = Str::random(64);
		$ttlMinutes = $this->getTtlMinutes();
		$expiresAt = now()->addMinutes($ttlMinutes);

		Cache::put($this->cacheKey($tempToken), [
			'user_id' => $user->id,
			'otp' => $otp,
			'email' => $user->email,
			'attempts' => 0,
			'resends' => 0,
			'last_sent_at' => now()->timestamp,
			'expires_at' => $expiresAt->timestamp,
			'ip' => $ip,
			'user_agent' => $userAgent,
		], $expiresAt);

		$this->dispatchOtpMail($user, $otp, $ttlMinutes);

		return $this->buildChallengeResponse($tempToken, $user->email, 'A 6-digit verification code has been dispatched to your email address.');
	}

	public function verify(string $tempToken, string $code): int
	{
		$cacheKey = $this->cacheKey($tempToken);
		$data = $this->getSessionOrFail($tempToken, 'The verification session has expired or is invalid. Please sign in again.');

		$maxAttempts = $this->getMaxAttempts();
		$attempts = (int) ($data['attempts'] ?? 0) + 1;
		if ($attempts > $maxAttempts) {
			Cache::forget($cacheKey);
			throw ValidationException::withMessages(['code' => ['Too many failed verification attempts. Please sign in again.']]);
		}

		if (!hash_equals((string) $data['otp'], trim($code))) {
			$data['attempts'] = $attempts;
			$remainingTtl = max(1, (int) (($data['expires_at'] ?? now()->addMinutes($this->getTtlMinutes())->timestamp) - now()->timestamp));
			Cache::put($cacheKey, $data, now()->addSeconds($remainingTtl));

			$remaining = $maxAttempts - $attempts;
			throw ValidationException::withMessages(['code' => ["Invalid verification code. {$remaining} attempt(s) remaining."]]);
		}

		Cache::forget($cacheKey);

		return (int) $data['user_id'];
	}

	public function getSessionUserId(string $tempToken): int
	{
		$data = $this->getSessionOrFail($tempToken);
		if (empty($data['user_id'])) {
			throw ValidationException::withMessages(['code' => ['The verification session has expired. Please sign in again.']]);
		}

		return (int) $data['user_id'];
	}

	public function resend(string $tempToken, User $user): array
	{
		$data = $this->getSessionOrFail($tempToken);

		$resends = (int) ($data['resends'] ?? 0);
		if ($resends >= self::MAX_OTP_RESENDS) {
			throw ValidationException::withMessages(['code' => ['Maximum OTP resend limit reached. Please sign in again.']]);
		}

		$cooldown = (int) config('auth.email_otp.resend_cooldown_seconds', self::RESEND_COOLDOWN_SECONDS);
		$elapsed = now()->timestamp - (int) ($data['last_sent_at'] ?? 0);
		if ($cooldown > 0 && $elapsed < $cooldown) {
			$wait = $cooldown - $elapsed;
			throw ValidationException::withMessages(['code' => ["Please wait {$wait} second(s) before requesting a new code."]]);
		}

		$otp = $this->generateOtpCode();
		$ttlMinutes = $this->getTtlMinutes();
		$expiresAt = now()->addMinutes($ttlMinutes);

		$data['otp'] = $otp;
		$data['resends'] = $resends + 1;
		$data['last_sent_at'] = now()->timestamp;
		$data['expires_at'] = $expiresAt->timestamp;

		Cache::put($this->cacheKey($tempToken), $data, $expiresAt);
		$this->dispatchOtpMail($user, $otp, $ttlMinutes);

		return $this->buildChallengeResponse($tempToken, $user->email, 'A fresh verification code has been dispatched to your email address.');
	}

	public function maskEmail(string $email): string
	{
		$parts = explode('@', $email);
		if (count($parts) !== 2) {
			return $email;
		}

		[$name, $domain] = $parts;
		$length = strlen($name);

		return $length <= 2
			? $name . '***@' . $domain
			: substr($name, 0, 1) . str_repeat('*', min(5, $length - 2)) . substr($name, -1) . '@' . $domain;
	}

	protected function getSessionOrFail(string $tempToken, string $message = 'The verification session has expired. Please sign in again.'): array
	{
		$data = Cache::get($this->cacheKey($tempToken));
		if (!is_array($data)) {
			throw ValidationException::withMessages(['code' => [$message]]);
		}

		return $data;
	}

	protected function buildChallengeResponse(string $tempToken, string $email, string $message): array
	{
		return [
			'step' => 'email_otp',
			'require_otp' => true,
			'temp_token' => $tempToken,
			'email' => $this->maskEmail($email),
			'message' => $message,
		];
	}

	protected function cacheKey(string $tempToken): string
	{
		return self::CACHE_PREFIX . $tempToken;
	}

	protected function generateOtpCode(): string
	{
		return sprintf('%06d', random_int(100000, 999999));
	}

	protected function dispatchOtpMail(User $user, string $otp, int $ttlMinutes): void
	{
		SendMailOPT::dispatch($user->name, $otp, $user->email, $ttlMinutes);
	}
}
