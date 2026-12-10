# DOOH Advertising Platform

A full-stack **Digital Out-Of-Home (DOOH)** advertising platform built as a monorepo separating the **Control Plane (Laravel CMS + React)** from the high-throughput **Data Plane (Node.js Tracking & Delivery API)**.

---

## Project Overview

The **DOOH Advertising Platform** is an end-to-end ad-serving, screen management, and Proof-of-Play analytics system for digital signage networks (shopping malls, airports, elevators, billboards, and retail LED displays).

It connects **Ad Operations / Administrators**, **Media Owners / Vendors**, and **Edge LED Players** into a single workflow:
1. **Inventory Onboarding**: Register physical venues and LED screens (with resolution, orientation, operating hours, GPS location, and secure device credentials).
2. **Creative Management**: Upload and automatically validate multi-format ad assets (Image, Video, HTML5, VAST) with moderation & batch approval workflows.
3. **Ad Delivery & Pacing**: Schedule campaigns and line items targeted to specific venues/screens with orientation matching, weight-based rotation, flight dates, daily caps, and lifetime target impressions.
4. **High-Throughput Playback & Tracking**: Edge players fetch sub-10ms Redis-cached playlists and fire lightweight `204 No Content` impression/completion beacons signed with AES-256-GCM tokens.
5. **Proof-of-Play & Analytics**: Raw playback beacons are deduplicated, IP-masked, buffered in Redis, and aggregated in MongoDB for real-time KPI dashboards, daily/hourly trends, spend estimation, and CSV exports.

### Core Features

- **Authentication & RBAC (`Auth`, `User`)**: Sanctum token auth, optional Email OTP verification, role-based (`super_admin`, `admin`, `operator`, `ads_ops`, `media_owner`) and direct per-user module permissions (including granular `user.permissions`, `creative.approve`, `simulator.control`), two-tier CMS API rate limiting (read/write), plus password reset links.
- **Media Owner & Vendor Management (`Vendor`)**: Manage partner companies, revenue share percentages, per-vendor API rate limits, SHA-256 hashed Partner Ingestion API keys (with regeneration), and 1-to-1 portal account linking.
- **Venue & LED Screen Hub (`Venue`)**: Manage physical locations, interactive map view, screen dimensions & auto-derived orientations (`landscape`, `portrait`, `square`, `ribbon`), HMAC-scoped screen secret keys, heartbeats, and automated offline screen detection.
- **Creative Library & Validation (`Creative`)**: Supports Image, Video, HTML5, and VAST tags (URL or XML) with aspect-ratio/orientation checks, duration validation, live preview modal, single & batch upload, and review/batch approval workflows.
- **Campaign Delivery & Pacing (`Delivery`)**: Manage advertising campaigns and line items with flight dates, CPM rates, daily & lifetime impression caps (enforced atomically in Redis Lua + synced from MongoDB), weighted round-robin campaign interleaving, and live Ad Loop playlist preview.
- **Analytics & Reporting (`Report`)**: Executive KPI cards with period-over-period growth, zero-filled Daily & Hourly (`00h–23h`) trend charts, interactive drill-down breakdown tables (`By Campaign`, `By Line Item`, `By Screen`) with synced server-side search, and Summary / Daily Detail CSV exports.
- **Proof-of-Play Logs (`Log`)**: Paginated MongoDB beacon audit trail (`imp` / `complete`) with multi-filter search (date range, event type, line item, screen, creative), `Asia/Ho_Chi_Minh` timestamps, and CSV export.
- **Interactive Web Simulator (`Simulator`)**: Built-in LED frame player that registers/syncs virtual screens, fetches live playlists from the Node Tracking API, filters VAST media by screen orientation, plays looped creatives, and fires real tracking beacons & heartbeats.
- **Edge & Partner API (`api/`)**: Pure `node:http` service with centralized `AuthGuard` (API Key, Screen Key, HMAC request signature, Redis fixed-window rate limiting), singleflight CMS cache-miss fallback, and crash-safe two-phase `LogFlushWorker`.

---

## Architecture Overview

```text
+-----------------------------------+        +---------------------------------------+
|       DOOH CMS (Control Plane)    |        |    Tracking API (Data Plane)          |
|  Laravel 11/12 + React 19 + AntD  |        |  Node.js 22/24 (pure node:http + TS)  |
|  Served via Nginx + PHP 8.3 FPM   | <----> |  AuthGuard, Playlist, Beacons, Worker |
+-----------------+-----------------+  HTTP  +------------------+--------------------+
                  |                                             |
        +---------+----------+                       +----------+----------+
        |                    |                       |                     |
        v                    v                       v                     v
   +---------+         +-----------+           +-----------+         +-----------+
   | MySQL 8 |         |  Redis 7  | <-------> |  Redis 7  |         | MongoDB 7 |
   | Entities|         |Cache Evict|           |Cache/Caps |         |PoP & Stats|
   +---------+         +-----------+           +-----------+         +-----------+
```

- **CMS (`cms/`)**: Manages users, RBAC, vendors/media owners, venues & LED screens, multi-format creatives (Image, Video, HTML5, VAST), campaigns & line items, analytics reports, Proof-of-Play logs, and an interactive Web LED Simulator.
- **Tracking API (`api/`)**: Serves sub-10ms cached playlists to edge players, enforces daily & lifetime impression caps atomically via Redis Lua, validates vendor/screen keys & HMAC signatures with Redis rate limiting, ingests `204 No Content` impression/complete beacons with deduplication, and flushes aggregated stats to MongoDB via `LogFlushWorker`.
- **Business Timezone**: Standardized to `Asia/Ho_Chi_Minh` across CMS, Node API, daily cap keys, and MongoDB daily/hourly reports.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **CMS Backend** | PHP 8.3, Laravel 11/12, Sanctum, Predis, `mongodb/laravel-mongodb` |
| **CMS Frontend** | React 19, TypeScript, Ant Design v5, Redux Toolkit, Laravel Mix (Webpack 5) |
| **Tracking API** | Node.js 22+, TypeScript, pure `node:http`, `ioredis`, `mongodb`, `esbuild` |
| **Databases** | MySQL 8 (relational entities), Redis 7 (cache, caps, rate limit, beacon buffer), MongoDB 7 (Proof-of-Play & daily aggregates) |
| **Containers** | Docker, Docker Compose, Nginx 1.27 Alpine, PHP 8.3 FPM |

---

## Repository Structure

```text
DOOH/
├── cms/                            # Laravel + React Modular CMS
│   ├── modules/
│   │   ├── Core/                   # Shared layout, Table, RemoteSearchSelect, hooks, BaseRepository, Filterable
│   │   ├── Auth/                   # Sanctum login, Email OTP, token management
│   │   ├── User/                   # Users, Roles, Permissions (RBAC + direct mode)
│   │   ├── Vendor/                 # Media Owners, API ingestion keys, revenue share
│   │   ├── Venue/                  # Venues, LED Screens, Map view, offline-screen cron
│   │   ├── Creative/               # Image/Video/HTML5/VAST upload, validation, batch approval
│   │   ├── Delivery/               # Campaigns, Line Items, Playlist engine, lifetime cap sync cron
│   │   ├── Report/                 # KPI overview, Daily/Hourly trends, synced breakdown search, CSV export
│   │   ├── Log/                    # MongoDB Proof-of-Play viewer & CSV export
│   │   ├── Simulator/              # Web LED screen mockup, VAST orientation filter, live beacon testing
│   │   └── Docs/                   # Built-in system & API documentation hub
│   ├── tests/                      # Centralized PHPUnit Feature & Unit tests (264 tests)
│   ├── docker/nginx.conf           # Nginx FastCGI + static storage config
│   └── Dockerfile                  # 3-stage build (Node frontend -> PHP-FPM -> Nginx)
├── api/                            # Node.js Tracking & Delivery API
│   ├── database/                   # Redis & MongoDB clients, cache helpers
│   ├── src/modules/
│   │   ├── Core/                   # Pure node:http router, AES-256-GCM token crypto, config, health
│   │   ├── Auth/                   # Central AuthGuard, HMAC/key verification, Redis rate limiter
│   │   ├── Delivery/               # Playlist endpoint, Redis cache, CMS singleflight fallback, cap checks
│   │   ├── Log/                    # 204 beacons, IP masking, dedup, LogFlushWorker -> MongoDB
│   │   └── Venue/                  # Partner screen registration, batch register, config, heartbeat
│   └── Dockerfile                  # Multi-stage Node 22 Alpine build (dist/server.mjs)
├── docs/                           # Architecture, backend, frontend, database, and API docs
├── logstash/                       # Logstash pipeline & config for Redis -> API bulk beacon ingestion
└── docker-compose.yml              # Full stack: mysql, redis, cms, nginx, cms-scheduler, api, logstash
```

---

## Option 1: Quick Start with Docker (Recommended)

### Prerequisites
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (with Docker Compose v2)
- A MongoDB 7 instance (MongoDB Atlas URI or local MongoDB)

### Step 1: Clone the repository
```bash
git clone https://github.com/NQuangHuyZ31/DOOH.git
cd DOOH
```

### Step 2: Configure environment files
Copy the example `.env` files for both `cms` and `api`:

```bash
cp cms/.env.example cms/.env
cp api/.env.example api/.env
```

Update the shared secrets and MongoDB connection in **both** files:

| Variable | `cms/.env` | `api/.env` | Notes |
|---|---|---|---|
| `APP_KEY` | Generated via `php artisan key:generate` | 64-char hex (32 bytes) | Required (fail-fast) for CMS HMAC & API AES-256-GCM tokens |
| `APP_TIMEZONE` | `Asia/Ho_Chi_Minh` | `Asia/Ho_Chi_Minh` | Keep identical |
| `CMS_INTERNAL_SECRET` / `INTERNAL_SECRET` | `CMS_INTERNAL_SECRET=<same>` | `INTERNAL_SECRET=<same>` | Internal cache-miss fallback auth |
| `DOOH_SCREEN_MASTER_SECRET` / `SCREEN_MASTER_SECRET` | `DOOH_SCREEN_MASTER_SECRET=<same>` | `SCREEN_MASTER_SECRET=<same>` | Screen scoped key signing |
| `MONGODB_URI` | `mongodb+srv://...` or `mongodb://host.docker.internal:27017/dooh_tracking` | Same URI | Shared MongoDB instance |
| `MONGODB_DATABASE` / `MONGODB_DB` | `MONGODB_DATABASE=dooh_tracking` | `MONGODB_DB=dooh_tracking` | Same DB name |
| `ALLOWED_ORIGINS` | — | `*` or comma-separated origins | CORS allowlist for Tracking API |
| `LOGSTASH_ENABLED` | — | `true` (default) / `false` | `true`: Logstash drains Redis & bulk-ingests via API; `false`: disables bulk endpoint so `LogFlushWorker` can run |
| `LOG_FLUSH_WORKER_ENABLED` | — | `false` (default) / `true` | Built-in Node flush worker; only runs when `LOGSTASH_ENABLED=false` and `LOG_FLUSH_WORKER_ENABLED=true` |

> **Note:** `docker-compose.yml` automatically injects `DB_HOST=mysql`, `REDIS_HOST=redis`, and `CMS_BASE_URL=http://nginx` inside containers. Default MySQL root password is `secret` (override via shell or root `.env` with `DB_PASSWORD`).

### Step 3: Build images and start containers
Building sequentially avoids RAM spikes on Windows/WSL2 Docker Desktop:

```bash
docker compose build api
docker compose build cms
docker compose build nginx
docker compose up -d
```

### Step 4: Initialize database (first run only)
```bash
docker compose exec cms php artisan key:generate --force
docker compose exec cms php artisan migrate --force
docker compose exec cms php artisan db:seed --force
```

### Step 5: Verify running services
- **CMS Admin UI**: [http://localhost:8000](http://localhost:8000)
- **Tracking API Health**: [http://localhost:3000/health](http://localhost:3000/health)
- **MySQL**: `127.0.0.1:3306` (`root` / `secret`, DB: `dooh`)
- **Redis**: `127.0.0.1:6379`

Useful Docker inspection commands:
```bash
docker compose ps                                  # Check container status
docker compose logs -f api cms cms-scheduler       # Tail live logs
docker compose exec redis redis-cli --scan         # Inspect cached Redis keys
docker compose down                                # Stop stack (keeps volumes)
```

---

## Option 2: Local Development Setup (Without Docker)

### Prerequisites
- **PHP 8.3+** with extensions: `pdo_mysql`, `mongodb`, `gd`, `exif`, `zip`, `bcmath`, `mbstring`, `openssl`
- **Composer 2+**
- **Node.js 22+** & **npm**
- Running **MySQL 8**, **Redis 7**, and **MongoDB 7**

### Step 1: Clone the repository
```bash
git clone https://github.com/NQuangHuyZ31/DOOH.git
cd DOOH
```

### Step 2: Setup CMS (`cms/`)
```bash
cd cms
cp .env.example .env
```

Edit `cms/.env` to point to your local MySQL, Redis (`REDIS_HOST=127.0.0.1`, `REDIS_PORT=6379`), and MongoDB (`MONGODB_URI`, `MONGODB_DATABASE`), then run:

```bash
composer install
php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan storage:link

npm install --ignore-scripts
npm run mix
```

Start the CMS server (and optionally the scheduler in a second terminal):
```bash
php artisan serve --port=8000
# Second terminal (for offline screen detection & lifetime cap sync):
php artisan schedule:work
```

### Step 3: Setup Tracking API (`api/`)
Open a new terminal from the repo root:

```bash
cd api
cp .env.example .env
```

Edit `api/.env` so `CMS_BASE_URL=http://127.0.0.1:8000`, `APP_KEY` (64-char hex), `INTERNAL_SECRET`, `SCREEN_MASTER_SECRET`, `REDIS_HOST=127.0.0.1`, and `MONGODB_URI` match `cms/.env`. For local beacon flushing without Logstash, set `LOGSTASH_ENABLED=false` and `LOG_FLUSH_WORKER_ENABLED=true` (keep `LOGSTASH_ENABLED=true` when running the `logstash` Docker service). Then run:

```bash
npm install
npm run dev       # Development watch mode (tsx)
# Or production bundle:
npm run build && npm start
```

---

## Scheduled Jobs & Background Workers

| Process | Schedule / Interval | Purpose |
|---|---|---|
| `php artisan venue:mark-offline-screens` | Every 1 minute | Marks screens without a heartbeat for > 5 minutes as `offline` |
| `php artisan delivery:sync-impressions` | Every 5 minutes | Syncs MongoDB `daily_aggregated_reports` totals into MySQL `line_items` and enforces lifetime caps |
| `Logstash` (`dooh-logstash` container) | Continuous (`LOGSTASH_ENABLED=true`) | Drains Redis beacon buffer and bulk-ingests into Tracking API -> MongoDB `tracking_logs` & `daily_aggregated_reports` |
| `LogFlushWorker` (inside `api/`) | Every 5 seconds (`LOGSTASH_ENABLED=false` & `LOG_FLUSH_WORKER_ENABLED=true`) | Built-in fallback worker that drains Redis beacon buffer directly into MongoDB when Logstash is disabled |

---

## Quality Gates & Testing

### CMS Frontend (`cms/`)
```bash
npm run check-types          # TypeScript strict check (tsc --noEmit)
npm run mix                  # Build all 11 production module bundles
npm run mix:<module>         # Build a single module (e.g. mix:report, mix:venue)
```

### CMS Backend (`cms/`)
```bash
php artisan test                        # Full test suite (264 tests)
php artisan test --filter ReportService # Run targeted test class
```

### Tracking API (`api/`)
```bash
npm run build                # Type-check + esbuild bundle -> dist/server.mjs
npm test                     # Full unit & HTTP integration suite (48 tests)
```
