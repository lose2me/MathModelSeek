$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$UvDefaultIndex = "https://mirrors.cloud.tencent.com/pypi/simple"
$PythonVersion = "3.12"
$script:ChildPids = New-Object System.Collections.Generic.List[int]
$script:CleanupDone = $false

function Write-Step {
    param(
        [string]$Step,
        [string]$Message
    )

    Write-Host ("[{0}] {1}" -f $Step, $Message)
}

function Test-Command {
    param([string]$Name)

    return $null -ne (Get-Command $Name -ErrorAction SilentlyContinue)
}

function Invoke-Checked {
    param(
        [scriptblock]$Action,
        [string]$ErrorMessage
    )

    & $Action
    if ($LASTEXITCODE -ne 0) {
        throw $ErrorMessage
    }
}

function Stop-Children {
    if ($script:CleanupDone) {
        return
    }

    $script:CleanupDone = $true
    $uniquePids = $script:ChildPids | Select-Object -Unique
    foreach ($childPid in $uniquePids) {
        try {
            & taskkill.exe /PID $childPid /T /F *> $null
        } catch {
        }
    }
}

$null = Register-EngineEvent -SourceIdentifier PowerShell.Exiting -Action {
    $uniquePids = $global:MathModelSeekChildPids | Select-Object -Unique
    foreach ($childPid in $uniquePids) {
        try {
            & taskkill.exe /PID $childPid /T /F *> $null
        } catch {
        }
    }
}

$global:MathModelSeekChildPids = $script:ChildPids

function Start-ServiceWindow {
    param(
        [string]$Title,
        [string]$WorkingDirectory,
        [string]$CommandLine
    )

    $cmdLine = 'title {0} && cd /d "{1}" && {2}' -f $Title, $WorkingDirectory, $CommandLine
    $process = Start-Process -FilePath "cmd.exe" -ArgumentList "/d", "/c", $cmdLine -PassThru
    $script:ChildPids.Add($process.Id)
    return $process
}

function Test-Redis {
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $asyncResult = $client.BeginConnect("127.0.0.1", 6379, $null, $null)
        if (-not $asyncResult.AsyncWaitHandle.WaitOne(1000, $false)) {
            $client.Close()
            return $false
        }
        $client.EndConnect($asyncResult) | Out-Null
        $client.Close()
        return $true
    } catch {
        return $false
    }
}

try {
    Write-Step "1/5" "Checking prerequisites..."
    if (-not (Test-Command "uv")) {
        throw "uv was not found. Install uv first: https://docs.astral.sh/uv/"
    }

    if (-not (Test-Command "node")) {
        throw "Node.js 18+ was not found."
    }

    if (-not (Test-Command "pnpm")) {
        if (-not (Test-Command "corepack")) {
            throw "pnpm and corepack were not found."
        }

        Write-Step "1/5" "Preparing pnpm via corepack..."
        Invoke-Checked { corepack enable } "corepack enable failed."
        Invoke-Checked { corepack prepare pnpm@10.6.3 --activate } "pnpm installation failed."
    }

    $env:UV_DEFAULT_INDEX = $UvDefaultIndex

    Write-Step "2/5" ("Installing Python {0} via uv..." -f $PythonVersion)
    Push-Location (Join-Path $Root "backend")
    try {
        Invoke-Checked { uv python install $PythonVersion } ("Python {0} installation failed." -f $PythonVersion)

        Write-Step "3/5" "Syncing backend dependencies via Tencent mirror..."
        Invoke-Checked { uv sync --locked --python $PythonVersion } "Backend dependency installation failed."
    } finally {
        Pop-Location
    }

    Write-Step "4/5" "Syncing frontend dependencies..."
    Push-Location (Join-Path $Root "frontend")
    try {
        Invoke-Checked { pnpm install --frozen-lockfile } "Frontend dependency installation failed."
    } finally {
        Pop-Location
    }

    Write-Step "5/5" "Checking Redis on 127.0.0.1:6379..."
    if (-not (Test-Redis)) {
        Write-Warning "Redis was not detected on 127.0.0.1:6379. Backend will fall back to in-memory mode where supported."
    }

    Write-Host "Starting backend..."
    $backend = Start-ServiceWindow `
        -Title "MathModelSeek Backend" `
        -WorkingDirectory (Join-Path $Root "backend") `
        -CommandLine ('set "ENV=DEV" && set "REDIS_URL=redis://127.0.0.1:6379/0" && set "UV_DEFAULT_INDEX={0}" && uv run --python {1} uvicorn app.main:app --host 0.0.0.0 --port 8000 --ws-ping-interval 60 --ws-ping-timeout 120 --reload' -f $UvDefaultIndex, $PythonVersion)

    Write-Host "Starting frontend..."
    $frontend = Start-ServiceWindow `
        -Title "MathModelSeek Frontend" `
        -WorkingDirectory (Join-Path $Root "frontend") `
        -CommandLine "pnpm run dev"

    Write-Host ""
    Write-Host "Started:"
    Write-Host "  Frontend: http://localhost:5173"
    Write-Host "  Backend:  http://localhost:8000"
    Write-Host "Press Ctrl+C in this window to stop frontend and backend."
    Write-Host ""

    while ($true) {
        Start-Sleep -Seconds 1
        $backend.Refresh()
        $frontend.Refresh()

        if ($backend.HasExited -or $frontend.HasExited) {
            if ($backend.HasExited) {
                Write-Warning ("Backend process exited with code {0}." -f $backend.ExitCode)
            }
            if ($frontend.HasExited) {
                Write-Warning ("Frontend process exited with code {0}." -f $frontend.ExitCode)
            }
            break
        }
    }
} finally {
    Stop-Children
    Unregister-Event -SourceIdentifier PowerShell.Exiting -ErrorAction SilentlyContinue
}
