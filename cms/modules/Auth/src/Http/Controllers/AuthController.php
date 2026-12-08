<?php

namespace Modules\Auth\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Modules\Auth\Http\Requests\LoginRequest;
use Modules\Auth\Http\Requests\ResendOtpRequest;
use Modules\Auth\Http\Requests\ResetPasswordRequest;
use Modules\Auth\Http\Requests\VerifyOtpRequest;
use Modules\Auth\Services\AuthService;
use Modules\Core\Http\Controllers\BaseController;
use Modules\User\Models\User;

class AuthController extends BaseController
{
	public function __construct(protected AuthService $authService) {}

	public function login(LoginRequest $request): JsonResponse
	{
		return $this->throttleOrRun('auth:login:' . $request->ip() . ':' . strtolower($request->getEmail()), 10, function () use ($request) {
			$data = $this->authService->login($request->getEmail(), $request->validated('password'), $request->ip(), $request->userAgent());

			return $this->respondSuccess($data, !empty($data['require_otp']) ? 'Email verification code sent.' : 'Login successful.');
		});
	}

	public function verifyOtp(VerifyOtpRequest $request): JsonResponse
	{
		return $this->throttleOrRun('auth:otp-verify:' . $request->ip(), 10, function () use ($request) {
			return $this->respondSuccess($this->authService->verifyOtp($request->validated('temp_token'), $request->validated('code')), 'Verification successful.');
		});
	}

	public function resendOtp(ResendOtpRequest $request): JsonResponse
	{
		return $this->throttleOrRun('auth:otp-resend:' . $request->ip(), 5, function () use ($request) {
			return $this->respondSuccess($this->authService->resendOtp($request->validated('temp_token')), 'Fresh verification code dispatched.');
		});
	}

	public function resetPassword(ResetPasswordRequest $request): JsonResponse
	{
		return $this->throttleOrRun('auth:reset:' . $request->ip(), 5, function () use ($request) {
			$data = $this->authService->resetPassword($request->validated('email'), $request->validated('token'), $request->validated('password'), $request->validated('password_confirmation'));

			return $this->respondSuccess($data, 'Password has been reset successfully.');
		});
	}

	public function me(Request $request): JsonResponse
	{
		$user = $this->resolveUser($request);
		if (!$user) {
			return $this->respondUnauthorized('Unauthenticated.');
		}

		return $this->respondSuccess($this->authService->me($user));
	}

	public function logout(Request $request): JsonResponse
	{
		if ($user = $this->resolveUser($request)) {
			$this->authService->logout($user);
		}

		return $this->respondSuccess(null, 'Logged out successfully.');
	}

	protected function resolveUser(Request $request): ?User
	{
		$user = $request->user() ?? auth('sanctum')->user();

		return $user instanceof User ? $user : null;
	}

	protected function throttleOrRun(string $key, int $maxAttempts, callable $callback, int $decaySeconds = 60): JsonResponse
	{
		if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
			$seconds = RateLimiter::availableIn($key);

			return $this->respondError("Too many requests. Please try again in {$seconds} seconds.", 429);
		}

		RateLimiter::hit($key, $decaySeconds);

		return $callback();
	}
}
