$ErrorActionPreference = "Stop"

$workspaceRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Join-Path $workspaceRoot "myproject"
$venvPython = Join-Path $projectRoot ".venv\Scripts\python.exe"
$sitePackages = Join-Path $workspaceRoot "myenv\Lib\site-packages"
$envFile = Join-Path $workspaceRoot ".env"

if (-not (Test-Path (Join-Path $projectRoot "manage.py"))) {
    throw "Could not find myproject\manage.py. Run this script from the project workspace."
}

if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $name, $val = $line.Split("=", 2)
            $name = $name.Trim()
            $val = $val.Trim().Trim('"').Trim("'")
            if ($name -and -not (Test-Path "Env:$name")) {
                Set-Item -Path "Env:$name" -Value $val
            }
        }
    }
}

$pythonExe = if (Test-Path $venvPython) { $venvPython } else { "python" }

# The checked-in virtual-environment launcher may point to a Python installation
# that is not present on another machine. The system Python can still use the
# project's installed packages through PYTHONPATH.
if ($pythonExe -eq "python" -and (Test-Path $sitePackages)) {
    $env:PYTHONPATH = "$sitePackages;$($env:PYTHONPATH)"
}

# Local development must stay on HTTP. Production HTTPS settings would make
# Django redirect to an HTTPS endpoint that runserver does not provide.
$env:DEBUG = "True"
$env:SECURE_SSL_REDIRECT = "False"
$env:SESSION_COOKIE_SECURE = "False"
$env:CSRF_COOKIE_SECURE = "False"
if (-not $env:DB_ENGINE) { $env:DB_ENGINE = "sqlite" }
if (-not $env:ALLOWED_HOSTS) { $env:ALLOWED_HOSTS = "127.0.0.1,localhost" }
if (-not $env:DJANGO_SECRET_KEY) { $env:DJANGO_SECRET_KEY = "local-development-only-key-change-me" }
if (-not $env:ENABLE_SEED_DATA) { $env:ENABLE_SEED_DATA = "True" }

Set-Location $projectRoot

Write-Host "Applying database migrations..." -ForegroundColor Cyan
& $pythonExe manage.py migrate

Write-Host "Starting Solstice Travel at http://127.0.0.1:8000/" -ForegroundColor Green
Write-Host "Keep this window open. Press Ctrl+C to stop the server." -ForegroundColor DarkGray
& $pythonExe manage.py runserver 127.0.0.1:8000
