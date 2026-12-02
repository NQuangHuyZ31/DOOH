# Stage 1: Build modular React + TypeScript bundles
FROM node:22-alpine AS frontend

WORKDIR /app

COPY package.json package-lock.json webpack.mix.js tsconfig.json ./
COPY scripts ./scripts
COPY build ./build
RUN npm ci --ignore-scripts

COPY modules ./modules
COPY public ./public
RUN npm run mix

# Stage 2: PHP 8.3 FPM runtime
FROM php:8.3-fpm AS app

ENV TZ=Asia/Ho_Chi_Minh

RUN apt-get update && apt-get install -y --no-install-recommends \
		git \
		unzip \
		pkg-config \
		libssl-dev \
		libzip-dev \
		libpng-dev \
		libjpeg62-turbo-dev \
		libfreetype6-dev \
		tzdata \
	&& docker-php-ext-configure gd --with-freetype --with-jpeg \
	&& docker-php-ext-install -j$(nproc) pdo_mysql gd exif zip bcmath pcntl opcache \
	&& pecl install mongodb \
	&& docker-php-ext-enable mongodb \
	&& rm -rf /var/lib/apt/lists/*

RUN { \
		echo "date.timezone=Asia/Ho_Chi_Minh"; \
		echo "upload_max_filesize=200M"; \
		echo "post_max_size=210M"; \
		echo "memory_limit=512M"; \
		echo "max_execution_time=120"; \
	} > /usr/local/etc/php/conf.d/dooh.ini

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY . .
COPY --from=frontend /app/public/modules ./public/modules
COPY --from=frontend /app/public/mix-manifest.json ./public/mix-manifest.json
COPY --from=frontend /app/public/entrypoints.json ./public/entrypoints.json

RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
	&& composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader \
	&& chown -R www-data:www-data storage bootstrap/cache \
	&& chmod -R 775 storage bootstrap/cache

EXPOSE 9000

CMD ["php-fpm"]

# Stage 3: Nginx static & FastCGI web server
FROM nginx:1.27-alpine AS web

ENV TZ=Asia/Ho_Chi_Minh

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=app /var/www/html/public /var/www/html/public

EXPOSE 80
