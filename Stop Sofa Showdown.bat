@echo off
rem Double-click to stop any Sofa Showdown servers left running, e.g. from an old window
rem or a copy of the game in another folder that is still holding the game's port.
title Stop Sofa Showdown
powershell -NoProfile -ExecutionPolicy Bypass -Command "iex ((Get-Content -LiteralPath '%~f0' -Raw) -split ('#'+'POWERSHELL'+'#'))[1]"
echo.
pause
exit /b

#POWERSHELL#
$port = 8765
$ids = @()
# The server on the game's port, plus any serve.py started for that port.
$ids += Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess
$ids += Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'serve\.py' -and $_.CommandLine -match "\b$port\b" } | Select-Object -ExpandProperty ProcessId
$stopped = 0
foreach ($id in ($ids | Sort-Object -Unique)) {
  $p = Get-CimInstance Win32_Process -Filter "ProcessId=$id"
  if (-not $p) { continue }
  if ($p.Name -notmatch '^(python|pythonw|py)(\d|\.|w)*\.exe$') {
    Write-Host "Port $port is used by $($p.Name) (process $id), which isn't Sofa Showdown, so it was left running."
    continue
  }
  Write-Host "Stopping server (process $id): $($p.CommandLine)"
  Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
  $stopped++
}
if ($stopped -eq 0) { Write-Host 'No Sofa Showdown server was running.' }
else { Write-Host 'Done. You can start the game again with Start Sofa Showdown.bat.' }
