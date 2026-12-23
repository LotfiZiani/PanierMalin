# Registers a Windows Task Scheduler job that runs every Monday at 06:00
# to purge last week's expired catalogues/promotions and load the new week.
$projectRoot = Split-Path -Parent $PSScriptRoot
$nodeExe = "$env:LOCALAPPDATA\Programs\nodejs-portable\node-v22.24.0-win-x64\node.exe"
if (-not (Test-Path $nodeExe)) { $nodeExe = "node.exe" }

$action = New-ScheduledTaskAction -Execute $nodeExe -Argument "`"$projectRoot\scripts\weekly-catalog-sync.mjs`" FR" -WorkingDirectory $projectRoot
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday -At 6:00am
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries

Register-ScheduledTask `
  -TaskName "PanierMalin-Weekly-Catalog-Sync" `
  -Action $action `
  -Trigger $trigger `
  -Settings $settings `
  -Description "Deletes expired weekly supermarket catalogues & promotions and refreshes the new week for PanierMalin." `
  -Force

Write-Host "Scheduled task 'PanierMalin-Weekly-Catalog-Sync' installed (Every Monday 06:00)."
