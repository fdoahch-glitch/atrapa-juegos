@tool
extends Node
## Busca una versión nueva del complemento en GitHub y la instala.

const REPO := "fdoahch-glitch/atrapa-juegos"
const API := "https://api.github.com/repos/" + REPO + "/releases/latest"
const ARCHIVO := "atrapa_estudio.zip"
const CARPETA := "res://addons/atrapa_estudio/"

signal aviso(texto: String)

var _http: HTTPRequest
var _descarga := ""


func _ready() -> void:
	_http = HTTPRequest.new()
	_http.max_redirects = 10
	add_child(_http)


static func version_actual() -> String:
	var cfg := ConfigFile.new()
	if cfg.load(CARPETA + "plugin.cfg") != OK:
		return "0"
	return str(cfg.get_value("plugin", "version", "0"))


static func es_mas_nueva(nueva: String, actual: String) -> bool:
	var a := nueva.trim_prefix("v").split(".")
	var b := actual.trim_prefix("v").split(".")
	for i in maxi(a.size(), b.size()):
		var x := a[i].to_int() if i < a.size() else 0
		var y := b[i].to_int() if i < b.size() else 0
		if x != y:
			return x > y
	return false


func buscar() -> void:
	if _http.get_http_client_status() != HTTPClient.STATUS_DISCONNECTED:
		return
	aviso.emit("Buscando una versión nueva…")
	if _http.request_completed.is_connected(_al_buscar):
		_http.request_completed.disconnect(_al_buscar)
	_http.request_completed.connect(_al_buscar, CONNECT_ONE_SHOT)
	var err := _http.request(API, ["User-Agent: CrearJuego-Godot", "Accept: application/vnd.github+json"])
	if err != OK:
		aviso.emit("No pude conectarme a internet. Revisa tu conexión.")


func _al_buscar(resultado: int, codigo: int, _cabeceras: PackedStringArray, cuerpo: PackedByteArray) -> void:
	if resultado != HTTPRequest.RESULT_SUCCESS or codigo != 200:
		aviso.emit("No pude revisar si hay versión nueva (código %d). Inténtalo más tarde." % codigo)
		return
	var datos: Variant = JSON.parse_string(cuerpo.get_string_from_utf8())
	if not (datos is Dictionary):
		aviso.emit("La respuesta de GitHub no se entendió.")
		return
	var nueva := str(datos.get("tag_name", ""))
	var actual := version_actual()
	if not es_mas_nueva(nueva, actual):
		aviso.emit("Ya tienes la versión más nueva (%s)." % actual)
		return
	var url := ""
	for a in datos.get("assets", []):
		if str(a.get("name", "")) == ARCHIVO:
			url = str(a.get("browser_download_url", ""))
	if url == "":
		aviso.emit("Hay una versión nueva (%s), pero no encontré el archivo para instalarla." % nueva)
		return
	_preguntar(nueva, actual, url, str(datos.get("body", "")))


func _preguntar(nueva: String, actual: String, url: String, notas: String) -> void:
	var d := ConfirmationDialog.new()
	d.title = "Hay una versión nueva"
	d.dialog_text = "Tienes la versión %s y salió la %s.\n\n%s\n\n¿La instalo? Godot se reiniciará (tu juego se guarda antes)." % [actual, nueva, notas.left(600)]
	d.ok_button_text = "Sí, actualizar"
	d.cancel_button_text = "Ahora no"
	EditorInterface.get_base_control().add_child(d)
	d.confirmed.connect(func() -> void:
		d.queue_free()
		_descargar(url))
	d.canceled.connect(d.queue_free)
	d.popup_centered()


func _descargar(url: String) -> void:
	aviso.emit("Descargando la versión nueva…")
	_descarga = OS.get_user_data_dir().path_join("crear_juego_actualizacion.zip")
	_http.download_file = _descarga
	_http.request_completed.connect(_al_descargar, CONNECT_ONE_SHOT)
	var err := _http.request(url, ["User-Agent: CrearJuego-Godot"])
	if err != OK:
		_http.download_file = ""
		aviso.emit("No pude empezar la descarga.")


func _al_descargar(resultado: int, codigo: int, _cabeceras: PackedStringArray, _cuerpo: PackedByteArray) -> void:
	_http.download_file = ""
	if resultado != HTTPRequest.RESULT_SUCCESS or codigo != 200:
		aviso.emit("La descarga falló (código %d). Inténtalo de nuevo." % codigo)
		return
	var zip := ZIPReader.new()
	if zip.open(_descarga) != OK:
		aviso.emit("El archivo descargado está dañado.")
		return
	var archivos := zip.get_files()
	if not archivos.has("atrapa_estudio/plugin.cfg"):
		zip.close()
		aviso.emit("El archivo descargado no es el complemento.")
		return
	for ruta in archivos:
		if not ruta.begins_with("atrapa_estudio/") or ruta.ends_with("/"):
			continue
		var destino := "res://addons/" + ruta
		DirAccess.make_dir_recursive_absolute(destino.get_base_dir())
		var f := FileAccess.open(destino, FileAccess.WRITE)
		if f == null:
			continue
		f.store_buffer(zip.read_file(ruta))
		f.close()
	zip.close()
	DirAccess.remove_absolute(_descarga)
	aviso.emit("¡Actualizado! Reiniciando Godot…")
	EditorInterface.restart_editor(true)
