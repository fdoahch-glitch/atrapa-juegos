extends Label
## Texto que se actualiza solo. Usa {puntos}, {monedas}, {vidas} o {personaje} dentro del texto.

@export_multiline var plantilla: String = "Puntos: {puntos}"


func _process(_delta: float) -> void:
	text = plantilla.format({
		"puntos": Juego.puntos,
		"monedas": Juego.monedas,
		"vidas": Juego.vidas,
		"personaje": Juego.nombre_personaje(),
	})
