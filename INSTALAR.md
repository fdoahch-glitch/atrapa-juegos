# Cómo instalar y probar "Crear juego"

## Instalar en Windows (una sola descarga)
1. Descarga **CrearJuego.zip**:
   https://github.com/fdoahch-glitch/atrapa-juegos/raw/main/descargas/CrearJuego.zip
2. Descomprímelo (clic derecho → "Extraer todo").
3. Entra a la carpeta **CrearJuego** y haz doble clic en **Crear juego.bat**.
4. La primera vez descarga Godot 4.7.2 (unos 86 MB, solo una vez). Después se abre solo.
   Si Windows dice "Windows protegió su PC", pulsa "Más información" → "Ejecutar de todas formas".
5. Se abre la pestaña **Crear juego**: responde las preguntas y pulsa **¡Crear mi juego!**
6. Pulsa **▶ Jugar mi juego**. Flechas para moverte, Espacio para saltar, Esc para pausar.

Cada vez que quieras volver a crear, haz doble clic en **Crear juego.bat**.

**Linux:** en la carpeta CrearJuego ejecuta `sh crear_juego.sh`.
**Mac:** descarga Godot desde https://godotengine.org/download, ábrelo, pulsa **Importar** y elige
`CrearJuego/godot-facil/project.godot`.

## Probar más cosas
- Toca **Mundo 1** y arrastra piezas desde el panel **Piezas** (izquierda) al mundo.
- Selecciona una pieza y cámbiala en **Ajustes fáciles** (velocidad, salto, color, tu dibujo).
- Mira a **Godito** (derecha): te dice qué falta. Prueba "¿Dónde está?" y "Hazlo por mí".

## Actualizar
En la pestaña **Crear juego**, abajo, pulsa **Buscar actualización**. Si hay una versión nueva, te pregunta,
la descarga, la instala y reinicia Godot. Tus pantallas y mundos no se tocan.

## Si algo falla
Si Godot muestra un mensaje en rojo (abajo, en "Salida"), sácale una captura y envíala.

## Ya tengo un proyecto de Godot
Descarga **atrapa_estudio.zip**
(https://github.com/fdoahch-glitch/atrapa-juegos/raw/main/descargas/atrapa_estudio.zip), descomprímelo dentro de la carpeta `addons` de tu proyecto
(queda `addons/atrapa_estudio`) y actívalo en **Proyecto → Configuración del proyecto → Plugins**.
