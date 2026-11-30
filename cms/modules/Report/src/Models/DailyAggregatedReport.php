<?php

namespace Modules\Report\Models;

use MongoDB\Laravel\Eloquent\Model;

class DailyAggregatedReport extends Model
{
	protected $connection = 'mongodb';

	protected $collection = 'daily_aggregated_reports';

	protected $fillable = [
		'date',
		'line_item_id',
		'venue_id',
		'screen_id',
		'impressions',
		'completes',
	];

	protected function casts(): array
	{
		return [
			'line_item_id' => 'integer',
			'venue_id' => 'integer',
			'screen_id' => 'integer',
			'impressions' => 'integer',
			'completes' => 'integer',
		];
	}
}
