@tool
extends EditorPlugin
## "Crear juego": una forma fácil de hacer videojuegos dentro de Godot.
## Agrega la pestaña "Crear juego" (arriba, al centro), el panel "Piezas" (izquierda) y a Godito (derecha).

const Inicio := preload("editor/inicio.gd")
const PanelPiezas := preload("editor/panel.gd")
const Godito := preload("editor/godito.gd")
const AUTOLOAD := "res://addons/atrapa_estudio/juego/juego.gd"

var inicio: Control
var panel: Control
var godito: Control


func _enter_tree() -> void:
	if not ProjectSettings.has_setting("autoload/Juego"):
		add_autoload_singleton("Juego", AUTOLOAD)
	inicio = Inicio.new()
	inicio.set("plugin", self)
	EditorInterface.get_editor_main_screen().add_child(inicio)
	inicio.hide()
	panel = PanelPiezas.new()
	panel.set("plugin", self)
	add_control_to_dock(DOCK_SLOT_LEFT_UR, panel)
	godito = Godito.new()
	godito.set("plugin", self)
	godito.set("panel", panel)
	add_control_to_dock(DOCK_SLOT_RIGHT_UL, godito)
	scene_changed.connect(_al_cambiar_escena)
	EditorInterface.get_selection().selection_changed.connect(_al_seleccionar)
	_abrir_inicio.call_deferred()


func _exit_tree() -> void:
	if scene_changed.is_connected(_al_cambiar_escena):
		scene_changed.disconnect(_al_cambiar_escena)
	var seleccion := EditorInterface.get_selection()
	if seleccion.selection_changed.is_connected(_al_seleccionar):
		seleccion.selection_changed.disconnect(_al_seleccionar)
	if panel != null:
		remove_control_from_docks(panel)
		panel.queue_free()
	if godito != null:
		remove_control_from_docks(godito)
		godito.queue_free()
	if inicio != null:
		inicio.queue_free()


func _has_main_screen() -> bool:
	return true


func _make_visible(visible: bool) -> void:
	if inicio != null:
		inicio.visible = visible


func _get_plugin_name() -> String:
	return "Crear juego"


func _get_plugin_icon() -> Texture2D:
	return EditorInterface.get_editor_theme().get_icon("Favorites", "EditorIcons")


func _abrir_inicio() -> void:
	EditorInterface.set_main_screen_editor("Crear juego")


func _al_cambiar_escena(_raiz: Node) -> void:
	if panel != null:
		panel.call("refrescar")
	if godito != null:
		godito.call("decir", "")


func _al_seleccionar() -> void:
	if panel != null:
		panel.call_deferred("mostrar_ajustes")


## Mensaje de Godito desde otras partes del complemento.
func decir(texto: String) -> void:
	if godito != null:
		godito.call("decir", texto)
