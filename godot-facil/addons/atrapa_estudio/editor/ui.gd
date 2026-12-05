@tool
extends RefCounted
## Estilo grande y amigable para los paneles de "Crear juego".

const NARANJA := Color("#ff8a3d")
const VERDE := Color("#3aa86b")
const AZUL := Color("#4a7bd8")
const CREMA := Color("#fff7e6")
const ROSADO := Color("#ff2d7a")


static func s(valor: float) -> float:
	return valor * EditorInterface.get_editor_scale()


static func caja(color: Color, radio: float = 14.0) -> StyleBoxFlat:
	var e := StyleBoxFlat.new()
	e.bg_color = color
	e.set_corner_radius_all(int(s(radio)))
	e.content_margin_left = s(12)
	e.content_margin_right = s(12)
	e.content_margin_top = s(8)
	e.content_margin_bottom = s(8)
	return e


static func boton(texto: String, color: Color = NARANJA, alto: float = 56.0, letra: float = 18.0) -> Button:
	var b := Button.new()
	b.text = texto
	b.custom_minimum_size = Vector2(0, s(alto))
	b.add_theme_font_size_override("font_size", int(s(letra)))
	b.add_theme_color_override("font_color", Color.WHITE)
	b.add_theme_color_override("font_hover_color", Color.WHITE)
	b.add_theme_color_override("font_pressed_color", Color.WHITE)
	b.add_theme_stylebox_override("normal", caja(color))
	b.add_theme_stylebox_override("hover", caja(color.lightened(0.12)))
	b.add_theme_stylebox_override("pressed", caja(color.darkened(0.15)))
	b.add_theme_stylebox_override("focus", caja(color))
	b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return b


static func titulo(texto: String, letra: float = 24.0, color: Color = Color.WHITE) -> Label:
	var l := Label.new()
	l.text = texto
	l.add_theme_font_size_override("font_size", int(s(letra)))
	l.add_theme_color_override("font_color", color)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l


static func texto(contenido: String, letra: float = 15.0) -> Label:
	var l := Label.new()
	l.text = contenido
	l.add_theme_font_size_override("font_size", int(s(letra)))
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size = Vector2(s(120), 0)
	return l


static func tarjeta(color: Color = Color(1, 1, 1, 0.06)) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", caja(color, 16))
	return p


## Hace parpadear un control en rosado para mostrar "aquí está".
static func resaltar(control: Control) -> void:
	if control == null or not control.is_inside_tree():
		return
	var t := control.create_tween().set_loops(4)
	t.tween_property(control, "modulate", ROSADO, 0.25)
	t.tween_property(control, "modulate", Color.WHITE, 0.25)
	var scroll := control.get_parent()
	while scroll != null and not (scroll is ScrollContainer):
		scroll = scroll.get_parent()
	if scroll is ScrollContainer:
		(scroll as ScrollContainer).ensure_control_visible(control)
