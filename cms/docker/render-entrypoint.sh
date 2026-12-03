#!/usr/bin/env bash
set -e

export PORT="${PORT:-10000}"

envsubst '${PORT}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf

php artisan config:cache >/dev/null 2>&1 || true
php artisan view:cache >/dev/null 2>&1 || true
php artisan event:cache >/dev/null 2>&1 || true
php artisan storage:link --force >/dev/null 2>&1 || true

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
	php artisan migrate --force || true
fi

php-fpm -D

if [ "${RUN_SCHEDULER:-true}" = "true" ]; then
	(
		sleep 5
		while true; do
			php /var/www/html/artisan schedule:run --no-interaction || true
			sleep 60
		done
	) &
fi

exec nginx -g 'daemon off;'
