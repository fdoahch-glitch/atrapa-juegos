@echo off
chcp 65001 >nul
title Actualizar Atrapa Juegos
cd /d "%~dp0"
echo.
echo  Descargando la version nueva de Atrapa Juegos...
echo  (tus juegos guardados no se borran)
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; [Net.ServicePointManager]::SecurityProtocol='Tls12'; $t=Join-Path $env:TEMP 'atrapa_act'; Remove-Item -Recurse -Force $t -ErrorAction SilentlyContinue; $null=New-Item -ItemType Directory $t; $z=Join-Path $t 'a.zip'; Invoke-WebRequest -Uri 'https://github.com/fdoahch-glitch/atrapa-juegos/raw/main/descargas/AtrapaJuegos.zip' -OutFile $z; Expand-Archive -Force $z $t; Copy-Item -Recurse -Force (Join-Path $t 'AtrapaJuegos\app\*') (Join-Path '%~dp0' 'app'); Copy-Item -Force (Join-Path $t 'AtrapaJuegos\*.bat') '%~dp0'; Copy-Item -Force (Join-Path $t 'AtrapaJuegos\LEEME.txt') '%~dp0'; Remove-Item -Recurse -Force $t"
if errorlevel 1 (
  echo  No se pudo actualizar. Revisa tu conexion a internet y vuelve a intentarlo.
  pause
  exit /b 1
)
echo  Listo. Abriendo Atrapa Juegos...
call "%~dp0Atrapa Juegos.bat"
exit /b 0
