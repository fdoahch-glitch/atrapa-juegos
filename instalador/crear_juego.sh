#!/bin/sh
# Crear juego para Linux: descarga Godot la primera vez y abre el proyecto.
cd "$(dirname "$0")" || exit 1
VERSION=4.7.2
GODOT="motor/Godot"
if [ ! -x "$GODOT" ]; then
  echo "Primera vez: descargando Godot $VERSION (unos 80 MB)..."
  mkdir -p motor
  curl -L -o motor/godot.zip "https://github.com/godotengine/godot/releases/download/$VERSION-stable/Godot_v$VERSION-stable_linux.x86_64.zip" || exit 1
  unzip -o motor/godot.zip -d motor && rm motor/godot.zip
  mv "motor/Godot_v$VERSION-stable_linux.x86_64" "$GODOT" && chmod +x "$GODOT"
  touch motor/._sc_
fi
exec "$GODOT" --path godot-facil --editor
