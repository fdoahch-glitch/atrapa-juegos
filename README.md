# Atrapa Juegos Studio

> **Nuevo (recomendado): "Crear juego" dentro de Godot.** La carpeta [`godot-facil/`](godot-facil/LEEME.md) es un
> proyecto de Godot con un complemento que vuelve Godot fácil: pestaña "Crear juego", piezas para arrastrar,
> ajustes con deslizadores y Godito. **Descarga todo en uno (Windows):
> [CrearJuego.zip](https://github.com/fdoahch-glitch/atrapa-juegos/raw/main/descargas/CrearJuego.zip)** · pasos en [INSTALAR.md](INSTALAR.md).
> Lo de abajo es el prototipo web, que sigue funcionando.

Un creador de videojuegos muy fácil de usar (pensado para que hasta un niño lo entienda) que genera
**proyectos de Godot 4 reales**. Godot queda intacto: lo que creas aquí se abre en el editor oficial
de Godot con todas sus herramientas.

## Cómo se usa

1. Abre `index.html` en el navegador (Chrome, Edge o Firefox).
2. Responde las preguntas: tipo de juego, estilo (2D, 2.5D o 3D), dispositivo, orientación y tu idea.
3. Sigue la barra de etapas de arriba: **Idea → Pantallas → Personajes → Mundos → Probar → Exportar a Godot**.
   La etapa naranja es la que sigue.
4. **Asistente** (derecha): propone qué pantallas y mundos agregar según tu idea.
5. **🦖 Godito**: mira la pantalla en la que estás, te dice qué falta, te muestra dónde está cada
   herramienta («Sí, ¿dónde está?») o lo hace por ti («Hazlo por mí»).
6. **▶ Probar**: juega tu juego dentro del estudio, con sus pantallas, botones, pausa y mundos.
7. **📦 Exportar a Godot**: descarga un `.zip` con el proyecto Godot. Descomprímelo, abre Godot 4.3+,
   pulsa *Importar*, elige `project.godot` y pulsa F5.

Todo se guarda solo en el navegador. «Guardar proyecto.json» te da una copia, y la puedes abrir al inicio
con «Abrir proyecto.json».

**Modo avanzado** (arriba a la derecha) muestra posiciones exactas, tamaño de letra y qué nodo de Godot será
cada cosa.

## Qué genera en Godot

| En el estudio | En Godot |
|---|---|
| Lienzo de pantalla | Escena `pantallas/*.tscn` con un `Control` |
| Capa Fondo / Texto / Botón / Imagen | `ColorRect` / `Label` / `Button` / `TextureRect` |
| Botón «Al presionar ir a…» | Script `boton.gd` (ir a escena, continuar, reintentar, elegir personaje…) |
| Texto con `{puntos}`, `{monedas}`, `{vidas}` | Script `texto_vivo.gd` que se actualiza solo |
| Mundo 2D / 2.5D / 3D | `mundos/*.tscn` con `mundo_2d.gd` / `mundo_carriles.gd` / `mundo_3d.gd`; todos los ajustes en el Inspector |
| Personajes, pausa, vidas, puntos | Autoload `Juego` (`scripts/juego.gd`) |

## Para desarrolladores

- `app.js`: asistente inicial. `estudio.js`: lienzos, capas, Godito y etapas. `mundos.js`: editor de mundos y personajes.
  `probar.js`: modo Probar. `godot.js`: exportador y `.zip`.
- Las plantillas GDScript están en `plantillas_godot/`. Después de cambiarlas, ejecuta
  `python3 herramientas/empaquetar_plantillas.py` para regenerar `plantillas.js`.
- Pruebas (Playwright): `python3 -I tests/asistente.py`, `tests/capas.py`, `tests/godito.py`, `tests/completo.py`.
- `juegos-prueba/`: proyectos Godot abiertos para comparar.
- `godot-facil/addons/atrapa_estudio/`: el complemento de Godot. `editor/` son los paneles, `juego/` los scripts
  del juego y `piezas/` las escenas que se arrastran (se generan con `python3 herramientas/generar_piezas.py`).
  Revisión de sintaxis: `pip install gdtoolkit` y `gdparse` sobre los `.gd`.
