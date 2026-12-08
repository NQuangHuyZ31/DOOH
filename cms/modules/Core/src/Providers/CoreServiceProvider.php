<?php

namespace Modules\Core\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Modules\Core\Console\Commands\PruneTmpUploadsCommand;
use Modules\Core\Support\ModuleRegistry;

class CoreServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $corePath = dirname(__DIR__, 2);
        $configFile = "{$corePath}/configs/modules.php";
        if (file_exists($configFile)) {
            $this->mergeConfigFrom($configFile, 'modules');
        }

        $metadataConfigFile = "{$corePath}/configs/metadata.php";
        if (file_exists($metadataConfigFile)) {
            $this->mergeConfigFrom($metadataConfigFile, 'metadata');
        }

        $this->app->scoped(ModuleRegistry::class, function () {
            return new ModuleRegistry(
                base_path('modules'),
                config('modules.disabled', [])
            );
        });

        $this->registerModuleProviders();
    }

    public function boot(): void
    {
        if (str_starts_with((string) config('app.url'), 'https://')) {
            URL::forceScheme('https');
        }

        $corePath = dirname(__DIR__, 2);    // cms/modules/Core
        $modulesPath = dirname(__DIR__, 3); // cms/modules

        // 1. Load Core views
        $viewsPath = "{$corePath}/resources/views";
        if (is_dir($viewsPath)) {
            $this->loadViewsFrom($viewsPath, 'core');
            $this->app['view']->addLocation($viewsPath);
        }

        // 2. Register modular Blade directives for entrypoints.json
        $this->registerBladeDirectives();
        $this->configureRateLimiting();

        // 3. Auto-discover migrations from all modules
        if (is_dir($modulesPath)) {
            foreach (scandir($modulesPath) as $module) {
                if ($module === '.' || $module === '..') {
                    continue;
                }
                $migrationDir = "{$modulesPath}/{$module}/database/migrations";
                if (is_dir($migrationDir)) {
                    $this->loadMigrationsFrom($migrationDir);
                }
            }
        }

        $this->app->terminating(function () {
            if ($this->app->bound(ModuleRegistry::class)) {
                $this->app->make(ModuleRegistry::class)->resetDomCache();
            }
        });

        if ($this->app->runningInConsole()) {
            $this->commands([PruneTmpUploadsCommand::class]);
            $this->callAfterResolving(Schedule::class, function (Schedule $schedule) {
                $schedule->command('core:prune-tmp-uploads --hours=24')->daily()->withoutOverlapping();
            });
        }
    }

    protected function registerBladeDirectives(): void
    {
        Blade::directive('moduleCss', function ($expression) {
            $expr = $expression ?: 'null';
            return "<?php echo app(\\Modules\\Core\\Support\\ModuleRegistry::class)->renderCss($expr); ?>";
        });

        Blade::directive('moduleJs', function ($expression) {
            $expr = $expression ?: 'null';
            return "<?php echo app(\\Modules\\Core\\Support\\ModuleRegistry::class)->renderJs($expr); ?>";
        });

        Blade::directive('moduleAssets', function ($expression) {
            $expr = $expression ?: 'null';
            return "<?php echo app(\\Modules\\Core\\Support\\ModuleRegistry::class)->renderAssets($expr); ?>";
        });
    }

    protected function configureRateLimiting(): void
    {
        RateLimiter::for('cms-api', function (Request $request) {
            $userId = $request->user()?->id ?? auth('sanctum')->id();
            $actorKey = $userId ? "user:{$userId}" : 'ip:' . $request->ip();
            $path = trim(strtolower($request->path()), '/');

            $isHeavy = str_contains($path, '/upload')
                || str_contains($path, '/export')
                || str_contains($path, '/parse-vast')
                || (str_contains($path, '/user/') && str_ends_with($path, '/reset-password'));

            $maxAttempts = $isHeavy
                ? (int) config('modules.rate_limit.heavy_per_minute', 20)
                : ($userId
                    ? (int) config('modules.rate_limit.auth_per_minute', 120)
                    : (int) config('modules.rate_limit.guest_per_minute', 60));

            return Limit::perMinute($maxAttempts)
                ->by(($isHeavy ? 'heavy:' : 'api:') . $actorKey)
                ->response(function (Request $req, array $headers) {
                    $retryAfter = (int) ($headers['Retry-After'] ?? 60);

                    return response()->json([
                        'status' => 'error',
                        'message' => "Too many requests. Please try again in {$retryAfter} seconds.",
                    ], 429, $headers);
                });
        });
    }

    protected function registerModuleProviders(): void
    {
        $modulesPath = dirname(__DIR__, 3); // cms/modules
        if (!is_dir($modulesPath)) {
            return;
        }

        foreach (scandir($modulesPath) as $module) {
            if ($module === '.' || $module === '..' || $module === 'Core') {
                continue;
            }

            $providerClass = "Modules\\{$module}\\Providers\\{$module}ServiceProvider";
            if (class_exists($providerClass)) {
                $this->app->register($providerClass);
            }
        }
    }
}
