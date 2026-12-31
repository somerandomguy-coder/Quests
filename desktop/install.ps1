# Builds Quests, copies it to desktop\bin and puts a shortcut on the Desktop.
# Run it again after changing the code. Your quests aren't touched.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
cargo build --release
if ($LASTEXITCODE -ne 0) { throw 'The build failed. The installed version is unchanged.' }

New-Item -ItemType Directory -Force bin | Out-Null
try { Copy-Item target\release\quests.exe bin\Quests.exe -Force }
catch { throw 'Close Quests first, then run this again.' }

$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Quests.lnk'))
$shortcut.TargetPath = Join-Path $PSScriptRoot 'bin\Quests.exe'
$shortcut.WorkingDirectory = Join-Path $PSScriptRoot 'bin'
$shortcut.Description = 'Your mission board'
$shortcut.Save()
Write-Host 'Done. Open Quests from the Desktop.'
