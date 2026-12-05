extends Button
## Botón creado con Atrapa Juegos Studio.
## "accion" dice qué hace al presionarlo; "destino" es la escena a la que lleva.

@export_enum("ir", "continuar", "reintentar", "siguiente", "salir", "personaje", "dificultad") var accion: String = "ir"
@export_file("*.tscn") var destino: String = ""
@export var valor: String = ""


func _ready() -> void:
	pressed.connect(_al_presionar)


func _al_presionar() -> void:
	match accion:
		"continuar":
			Juego.continuar()
		"reintentar":
			Juego.reintentar()
		"siguiente":
			Juego.siguiente_mundo()
		"salir":
			get_tree().quit()
		"personaje":
			Juego.elegir_personaje(valor.to_int())
		"dificultad":
			Juego.elegir_dificultad(valor)
		_:
			Juego.ir(destino)
