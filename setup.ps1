# One-command setup for Windows (PowerShell):
#   powershell -ExecutionPolicy Bypass -File setup.ps1
#   powershell -ExecutionPolicy Bypass -File setup.ps1 -WithBranded   # also real Edge and Chrome
#   powershell -ExecutionPolicy Bypass -File setup.ps1 -WithK6         # also k6, for load tests
#
# Required (installed automatically): Node.js 22.18+, project packages, test browsers.
# Optional (checked, and offered when possible): Git, VS Code Playwright extension.
param([switch]$WithBranded, [switch]$WithK6)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Write-Host '== playwright-ai-starter setup =='

function Test-Node {
  try {
    $v = (node -v).TrimStart('v').Split('.')
    return ([int]$v[0] -gt 22) -or ([int]$v[0] -eq 22 -and [int]$v[1] -ge 18)
  } catch { return $false }
}
function Refresh-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}
function Has($cmd) { return [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }

# 1. Node.js
$NodeInstalled = $false
if (-not (Test-Node)) {
  if (Has node) { Write-Host "  ! Found Node.js $(node -v), but 22.18+ is needed." }
  if (-not (Has winget)) { throw 'winget is not available. Install Node.js 22 LTS from https://nodejs.org, then run setup.ps1 again.' }
  Write-Host '-> Installing Node.js LTS...'
  winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
  $NodeInstalled = $true
  Refresh-Path
  if (-not (Test-Node)) { throw 'Node.js was installed but is not visible yet. Open a NEW PowerShell window and run setup.ps1 again.' }
}
Write-Host "  OK Node.js $(node -v)"

# 2. Packages + browsers
Write-Host '-> Installing project packages and test browsers (first time: a few minutes)...'
if (Test-Path package-lock.json) { npm ci } else { npm install }
npx playwright install chromium firefox webkit
Write-Host '  OK Project packages and test browsers'
if ($WithBranded) {
  Write-Host '-> Installing Microsoft Edge and Google Chrome...'
  npx playwright install msedge chrome
}

if ($WithK6) {
  Write-Host '-> Installing k6 for load tests...'
  npm run -s load:install
}

# 3. Optional tools
Write-Host 'Optional tools:'
if (Has git) { Write-Host "  OK $(git --version)" }
else {
  $answer = Read-Host '  Git not found (needed to clone and for commit checks). Install it now? (Y/n)'
  if ($answer -notmatch '^[Nn]') { winget install --id Git.Git -e --accept-source-agreements --accept-package-agreements; Refresh-Path }
}
if (Has code) {
  foreach ($ext in 'ms-playwright.playwright', 'dbaeumer.vscode-eslint', 'esbenp.prettier-vscode') { code --install-extension $ext | Out-Null }
  Write-Host '  OK VS Code extensions (Playwright, ESLint, Prettier)'
} else { Write-Host '  ! VS Code command line not found: install the Playwright extension from VS Code''s Extensions view.' }

# 4. Final check
node scripts/preflight.mjs
if ($LASTEXITCODE -ne 0) { exit 1 }
Write-Host '  OK Everything needed to run tests is installed.'
npm run -s doctor
if (-not (Test-Path .env)) {
  $answer = Read-Host 'Connect your own website now? (y/N)'
  if ($answer -match '^[Yy]') { npm run -s setup }
}
Write-Host '== Setup finished =='
if ($NodeInstalled) { node scripts/next-steps.mjs --restart-editor } else { node scripts/next-steps.mjs }
