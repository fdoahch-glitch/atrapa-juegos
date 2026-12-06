@echo off
chcp 65001 >nul
title Crear juego
cd /d "%~dp0"
set "MOTOR=%~dp0motor"
set "GODOT=%MOTOR%\Godot.exe"
set "VERSION=4.7.2"
if exist "%GODOT%" goto abrir

echo.
echo  ==============================================
echo   CREAR JUEGO - primera vez
echo   Descargando Godot %VERSION%, unos 86 MB.
echo   Esto se hace una sola vez. Espera un poco...
echo  ==============================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; [Net.ServicePointManager]::SecurityProtocol='Tls12'; $m='%MOTOR%'; $v='%VERSION%'; $null=New-Item -ItemType Directory -Force $m; $z=Join-Path $m 'godot.zip'; Invoke-WebRequest -Uri ('https://github.com/godotengine/godot/releases/download/'+$v+'-stable/Godot_v'+$v+'-stable_win64.exe.zip') -OutFile $z; Expand-Archive -Force $z $m; Remove-Item $z; Move-Item -Force (Join-Path $m ('Godot_v'+$v+'-stable_win64.exe')) (Join-Path $m 'Godot.exe'); Move-Item -Force (Join-Path $m ('Godot_v'+$v+'-stable_win64_console.exe')) (Join-Path $m 'Godot_consola.exe'); $null=New-Item -ItemType File -Force (Join-Path $m '._sc_')"
if exist "%GODOT%" goto abrir
echo.
echo  No se pudo descargar Godot. Revisa tu conexion a internet y vuelve a intentarlo.
pause
exit /b 1

:abrir
start "" "%GODOT%" --path "%~dp0godot-facil" --editor
exit /b 0
