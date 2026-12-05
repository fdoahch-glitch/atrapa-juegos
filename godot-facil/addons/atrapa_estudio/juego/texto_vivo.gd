@tool
extends Label
## Texto que se actualiza solo en el juego. Usa {puntos}, {monedas} o {vidas} dentro del texto.


func _process(_delta: float) -> void:
	if Engine.is_editor_hint():
		return
	if not has_meta("plantilla"):
		set_meta("plantilla", text)
	var plantilla: String = get_meta("plantilla")
	text = plantilla.format({"puntos": Juego.puntos, "monedas": Juego.monedas, "vidas": Juego.vidas})
