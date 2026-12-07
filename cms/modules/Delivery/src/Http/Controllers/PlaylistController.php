<?php

namespace Modules\Delivery\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Modules\Core\Http\Controllers\BaseController;
use Modules\Delivery\Services\PlaylistService;
use Modules\Venue\Services\ScreenService;

class PlaylistController extends BaseController
{
	public function __construct(
		protected PlaylistService $playlistService,
		protected ScreenService $screenService
	) {}

	public function preview(Request $request): JsonResponse
	{
		$screenId = $request->integer('screen_id');

		if (!$screenId) {
			return $this->respondError('screen_id is required', 422);
		}

		if (!$this->screenService->getScreen($screenId)) {
			return $this->respondNotFound('Screen not found.');
		}

		$playlist = $this->playlistService->generatePlaylistForScreen($screenId);

		return $this->respondSuccess($playlist, 'Playlist preview generated successfully.');
	}
}
