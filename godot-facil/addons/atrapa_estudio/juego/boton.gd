@tool
extends Button
## Botón de "Crear juego". "accion" dice qué hace al presionarlo.

@export_enum("ir", "continuar", "reintentar", "siguiente", "salir", "personaje", "dificultad") var accion: String = "ir"
@export_file("*.tscn") var destino: String = "" ## Escena a la que lleva (pantalla, mundo o personaje).
@export var valor: String = "" ## Para "dificultad": facil, normal o dificil.
@export var color: Color = Color(1, 0.54, 0.24):
	set(v):
		color = v
		_pintar()


func _ready() -> void:
	_pintar()
	if not Engine.is_editor_hint():
		pressed.connect(_al_presionar)


func _pintar() -> void:
	var estilo := StyleBoxFlat.new()
	estilo.bg_color = color
	estilo.set_corner_radius_all(26)
	var encima := estilo.duplicate() as StyleBoxFlat
	encima.bg_color = color.lightened(0.15)
	add_theme_stylebox_override("normal", estilo)
	add_theme_stylebox_override("focus", estilo)
	add_theme_stylebox_override("hover", encima)
	add_theme_stylebox_override("pressed", encima)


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
			Juego.elegir_personaje(destino)
		"dificultad":
			Juego.elegir_dificultad(valor)
		_:
			Juego.ir(destino)
