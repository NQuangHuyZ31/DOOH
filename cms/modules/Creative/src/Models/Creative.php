<?php

namespace Modules\Creative\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Modules\Core\Traits\Filterable;
use Modules\Core\Traits\HasOwner;
use Modules\User\Models\User;

class Creative extends Model
{
	use Filterable, HasOwner, SoftDeletes;

	protected $table = 'creatives';

	protected string $ownerColumn = 'user_id';

	protected $fillable = [
		'user_id',
		'approved_by',
		'approved_at',
		'name',
		'code',
		'type',
		'status',
		'media_url',
		'thumbnail_url',
		'width',
		'height',
		'aspect_ratio',
		'duration_seconds',
		'file_size_bytes',
		'mime_type',
		'rejection_reason',
		'metadata',
	];

	protected array $filterable = [
		'search' => ['name', 'code'],
		'type' => '=',
		'status' => '=',
		'aspect_ratio' => '=',
		'user_id' => '=',
	];

	protected $casts = [
		'width' => 'integer',
		'height' => 'integer',
		'duration_seconds' => 'integer',
		'file_size_bytes' => 'integer',
		'approved_at' => 'datetime',
		'deleted_at' => 'datetime',
		'metadata' => 'array',
	];

	public function creator(): BelongsTo
	{
		return $this->belongsTo(User::class, 'user_id');
	}

	public function approver(): BelongsTo
	{
		return $this->belongsTo(User::class, 'approved_by');
	}

	public function filterOrientation(Builder $query, mixed $value): void
	{
		$w = 'COALESCE(NULLIF(width, 0), 1920)';
		$h = 'COALESCE(NULLIF(height, 0), 1080)';

		match (strtolower(trim((string) $value))) {
			'square' => $query->whereRaw("{$w} >= {$h} * 0.92 AND {$h} >= {$w} * 0.92"),
			'ribbon' => $query->whereRaw("{$w} >= {$h} * 2.8"),
			'landscape' => $query->whereRaw("{$h} < {$w} * 0.92 AND {$w} < {$h} * 2.8"),
			'portrait' => $query->whereRaw("{$w} < {$h} * 0.92"),
			default => null,
		};
	}
}
