@echo off
chcp 65001 >nul
title Atrapa Juegos
cd /d "%~dp0"
rem Abre el programa en su propia ventana (Edge o Chrome en modo aplicacion, sin barra de direcciones).
for /f "usebackq delims=" %%u in (`powershell -NoProfile -Command "([uri]((Resolve-Path 'app\index.html').Path)).AbsoluteUri"`) do set "URL=%%u"
set "NAV="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "NAV=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined NAV if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "NAV=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined NAV if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "NAV=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined NAV if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "NAV=%LocalAppData%\Google\Chrome\Application\chrome.exe"

rem La primera vez crea un acceso directo "Atrapa Juegos" en el escritorio.
if not exist "%~dp0app\.acceso_creado" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\Atrapa Juegos.lnk'); $s.TargetPath='%~f0'; $s.WorkingDirectory='%~dp0'; $s.IconLocation='%~dp0app\icono.ico'; $s.WindowStyle=7; $s.Save()" >nul 2>&1
  echo.> "%~dp0app\.acceso_creado"
)

if defined NAV (
  start "" "%NAV%" --app="%URL%" --window-size=1400,900 --no-first-run --no-default-browser-check --user-data-dir="%LocalAppData%\AtrapaJuegos\navegador"
) else (
  start "" "%URL%"
)
exit /b 0
