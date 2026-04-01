#Requires -Version 5.1
<#
.SYNOPSIS
    Setup script for AWS Security Findings Viewer on Windows.

.DESCRIPTION
    Checks for required dependencies (Node.js 18+, Git), installs them if
    missing using winget, then runs npm install to prepare the application.

.EXAMPLE
    .\setup.ps1
    .\setup.ps1 -SkipInstall     # check only, don't auto-install
    .\setup.ps1 -Launch          # launch dev server after setup
#>

[CmdletBinding()]
param(
    [switch]$SkipInstall,
    [switch]$Launch
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# ─── Helpers ─────────────────────────────────────────────────────────────────

function Write-Header {
    param([string]$Text)
    Write-Host ""
    Write-Host "  $Text" -ForegroundColor Cyan
    Write-Host ("  " + ("─" * ($Text.Length))) -ForegroundColor DarkCyan
}

function Write-Ok   { param([string]$Msg) Write-Host "  [OK]  $Msg" -ForegroundColor Green }
function Write-Warn { param([string]$Msg) Write-Host "  [!!]  $Msg" -ForegroundColor Yellow }
function Write-Fail { param([string]$Msg) Write-Host "  [XX]  $Msg" -ForegroundColor Red }
function Write-Info { param([string]$Msg) Write-Host "  [..]  $Msg" -ForegroundColor Gray }

function Test-WingetAvailable {
    try { $null = Get-Command winget -ErrorAction Stop; return $true }
    catch { return $false }
}

function Get-NodeVersion {
    try {
        $raw = & node --version 2>$null
        if ($raw -match "v(\d+)\.(\d+)\.(\d+)") {
            return [PSCustomObject]@{ Major = [int]$Matches[1]; Minor = [int]$Matches[2]; Full = $raw.Trim() }
        }
    } catch {}
    return $null
}

function Install-WithWinget {
    param([string]$PackageId, [string]$DisplayName)
    Write-Info "Installing $DisplayName via winget..."
    winget install --id $PackageId --silent --accept-package-agreements --accept-source-agreements
    if ($LASTEXITCODE -ne 0) {
        throw "winget install failed for $DisplayName (exit $LASTEXITCODE)"
    }
    Write-Ok "$DisplayName installed."
}

# ─── Banner ───────────────────────────────────────────────────────────────────

Write-Host ""
Write-Host "  ╔══════════════════════════════════════════════════╗" -ForegroundColor DarkCyan
Write-Host "  ║   AWS Security Findings Viewer — Windows Setup  ║" -ForegroundColor Cyan
Write-Host "  ╚══════════════════════════════════════════════════╝" -ForegroundColor DarkCyan
Write-Host ""

# ─── 1. Execution Policy ─────────────────────────────────────────────────────

Write-Header "Checking PowerShell Execution Policy"
$policy = Get-ExecutionPolicy -Scope CurrentUser
if ($policy -eq "Restricted") {
    Write-Warn "Execution policy is Restricted. Attempting to set to RemoteSigned for current user..."
    Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force
    Write-Ok "Execution policy updated to RemoteSigned (current user only)."
} else {
    Write-Ok "Execution policy is '$policy' — OK."
}

# ─── 2. Node.js ──────────────────────────────────────────────────────────────

Write-Header "Checking Node.js (required: v18+)"
$node = Get-NodeVersion
$nodeOk = $false

if ($node -and $node.Major -ge 18) {
    Write-Ok "Node.js $($node.Full) is installed and meets the minimum requirement."
    $nodeOk = $true
} elseif ($node) {
    Write-Warn "Node.js $($node.Full) is installed but version 18+ is required."
    if (-not $SkipInstall) {
        if (Test-WingetAvailable) {
            Install-WithWinget "OpenJS.NodeJS.LTS" "Node.js LTS"
            # Refresh PATH
            $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" +
                        [System.Environment]::GetEnvironmentVariable("Path","User")
            $node = Get-NodeVersion
            if ($node -and $node.Major -ge 18) {
                Write-Ok "Node.js $($node.Full) ready."
                $nodeOk = $true
            } else {
                Write-Fail "Node.js upgrade may require a terminal restart. Please restart PowerShell and re-run this script."
                exit 1
            }
        } else {
            Write-Fail "winget not available. Please upgrade Node.js manually from https://nodejs.org/en/download"
            exit 1
        }
    } else {
        Write-Fail "Node.js version is insufficient. Run without -SkipInstall to auto-upgrade, or visit https://nodejs.org"
        exit 1
    }
} else {
    Write-Warn "Node.js is not installed."
    if ($SkipInstall) {
        Write-Fail "Node.js required. Visit https://nodejs.org/en/download to install, then re-run this script."
        exit 1
    }
    if (Test-WingetAvailable) {
        Install-WithWinget "OpenJS.NodeJS.LTS" "Node.js LTS"
        # Refresh PATH
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" +
                    [System.Environment]::GetEnvironmentVariable("Path","User")
        $node = Get-NodeVersion
        if ($node -and $node.Major -ge 18) {
            Write-Ok "Node.js $($node.Full) is ready."
            $nodeOk = $true
        } else {
            Write-Warn "Node.js was installed but PATH update requires a terminal restart."
            Write-Warn "Please restart this PowerShell window and run setup.ps1 again."
            exit 0
        }
    } else {
        Write-Fail "winget is not available on this system."
        Write-Host ""
        Write-Host "  Please install Node.js 18+ manually:" -ForegroundColor Yellow
        Write-Host "  https://nodejs.org/en/download" -ForegroundColor Cyan
        exit 1
    }
}

# ─── 3. npm ───────────────────────────────────────────────────────────────────

Write-Header "Checking npm"
try {
    $npmVer = (& npm --version 2>$null).Trim()
    Write-Ok "npm $npmVer is available."
} catch {
    Write-Fail "npm not found. It should come bundled with Node.js. Try restarting your terminal."
    exit 1
}

# ─── 4. Git (optional but recommended) ───────────────────────────────────────

Write-Header "Checking Git"
try {
    $gitVer = (& git --version 2>$null).Trim()
    Write-Ok "$gitVer is available."
} catch {
    Write-Warn "Git is not installed (not required to run the app)."
    if (-not $SkipInstall -and (Test-WingetAvailable)) {
        $installGit = Read-Host "  Install Git? [y/N]"
        if ($installGit -eq 'y' -or $installGit -eq 'Y') {
            Install-WithWinget "Git.Git" "Git"
        }
    }
}

# ─── 5. AWS CLI (check only — app uses SDK directly) ─────────────────────────

Write-Header "Checking AWS CLI and credential files"
$awsConfigDir = Join-Path $env:USERPROFILE ".aws"
$awsConfigFile = Join-Path $awsConfigDir "config"
$awsCredsFile  = Join-Path $awsConfigDir "credentials"

$hasConfig = Test-Path $awsConfigFile
$hasCreds  = Test-Path $awsCredsFile

if ($hasConfig -or $hasCreds) {
    Write-Ok "AWS credential files found in $awsConfigDir"
    if ($hasConfig) {
        $profileCount = (Select-String -Path $awsConfigFile -Pattern "^\[" -AllMatches).Matches.Count
        Write-Info "~/.aws/config contains $profileCount profile section(s)."
    }
} else {
    Write-Warn "No AWS credential files found at $awsConfigDir"
    Write-Host ""
    Write-Host "  The app reads your existing AWS CLI profiles from:" -ForegroundColor Yellow
    Write-Host "    • $awsConfigFile" -ForegroundColor Gray
    Write-Host "    • $awsCredsFile" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  To configure profiles, run one of:" -ForegroundColor Yellow
    Write-Host "    aws configure                        # static key/secret" -ForegroundColor Gray
    Write-Host "    aws configure sso                    # SSO / Identity Center" -ForegroundColor Gray
    Write-Host "    aws configure --profile my-profile   # named profile" -ForegroundColor Gray
    Write-Host ""
}

# ─── 6. Install npm dependencies ─────────────────────────────────────────────

Write-Header "Installing npm dependencies"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$packageJson = Join-Path $scriptDir "package.json"

if (-not (Test-Path $packageJson)) {
    Write-Fail "package.json not found in $scriptDir"
    Write-Fail "Make sure you are running this script from the project root directory."
    exit 1
}

Write-Info "Running npm install in $scriptDir ..."
Push-Location $scriptDir
try {
    & npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed (exit code $LASTEXITCODE)" }
    Write-Ok "npm install completed successfully."
} finally {
    Pop-Location
}

# ─── 7. Summary ──────────────────────────────────────────────────────────────

Write-Host ""
Write-Host "  ╔══════════════════════════════════════════════════╗" -ForegroundColor DarkGreen
Write-Host "  ║            Setup complete!                       ║" -ForegroundColor Green
Write-Host "  ╚══════════════════════════════════════════════════╝" -ForegroundColor DarkGreen
Write-Host ""
Write-Host "  Next steps:" -ForegroundColor Cyan
Write-Host "    npm run dev       Launch the app in development mode" -ForegroundColor White
Write-Host "    npm run build     Build installable packages (release/)" -ForegroundColor White
Write-Host ""

if ($Launch) {
    Write-Info "Launching development server..."
    Push-Location $scriptDir
    & npm run dev
    Pop-Location
}
