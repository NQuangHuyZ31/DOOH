<?php

namespace Modules\Log\Models;

use MongoDB\Laravel\Eloquent\Model;

class TrackingLog extends Model
{
	protected $connection = 'mongodb';

	protected $collection = 'tracking_logs';

	protected $fillable = [
		'event_type',
		'venue_id',
		'screen_id',
		'line_item_id',
		'creative_id',
		'timestamp',
		'epoch_ms',
		'client_hash',
		'ip',
		'user_agent',
	];

	protected function casts(): array
	{
		return [
			'venue_id' => 'integer',
			'screen_id' => 'integer',
			'line_item_id' => 'integer',
			'creative_id' => 'integer',
			'epoch_ms' => 'integer',
		];
	}
}
