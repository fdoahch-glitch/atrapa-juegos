extends Node2D
## Mundo 2D creado con Atrapa Juegos Studio.
## Cambia los valores en el Inspector (a la derecha en Godot) y pulsa F6 para probar este mundo.

@export_enum("Lateral fija", "Lateral que sigue al jugador", "Vista desde arriba") var camara: String = "Lateral que sigue al jugador"
@export var correr_solo := false ## El personaje avanza solo (estilo carrera infinita).
@export var velocidad := 320.0
@export var fuerza_salto := 760.0
@export var gravedad := 1800.0
@export var longitud := 5000.0 ## Distancia hasta la meta.
@export var obstaculos := 12
@export var coleccionables := 20
@export var nombre_coleccionable := "Monedas"
@export var vidas := 3
@export var perseguidor := false
@export var color_cielo := Color(0.6, 0.85, 1)
@export var color_suelo := Color(0.35, 0.65, 0.3)
@export var color_obstaculo := Color(0.85, 0.25, 0.25)
@export var color_coleccionable := Color(1, 0.85, 0.2)
@export var semilla := 1

var jugador: CharacterBody2D
var marcador: Label
var camara_2d: Camera2D
var inicio := Vector2.ZERO
var invencible := 0.0
var terminado := false
var toque_dir := 0.0
var toque_salto := false
var arriba := false
var suelo_y := 1000.0
var vel := 320.0


func _ready() -> void:
	RenderingServer.set_default_clear_color(color_cielo)
	arriba = camara == "Vista desde arriba"
	vel = velocidad * Juego.dificultad
	Juego.vidas = vidas
	var tam := get_viewport().get_visible_rect().size
	suelo_y = tam.y * 0.8
	var rng := RandomNumberGenerator.new()
	rng.seed = semilla
	if arriba:
		var lado := longitud * 0.5
		_bloque(Vector2(-40, -40), Vector2(lado + 80, 40), color_suelo, false)
		_bloque(Vector2(-40, lado), Vector2(lado + 80, 40), color_suelo, false)
		_bloque(Vector2(-40, 0), Vector2(40, lado), color_suelo, false)
		_bloque(Vector2(lado, 0), Vector2(40, lado), color_suelo, false)
		for i in obstaculos:
			_bloque(Vector2(rng.randf_range(200, lado - 100), rng.randf_range(200, lado - 100)), Vector2(70, 70), color_obstaculo, true)
		for i in coleccionables:
			_objeto(Vector2(rng.randf_range(60, lado - 60), rng.randf_range(60, lado - 60)), "coleccionable")
		_objeto(Vector2(lado - 100, lado - 100), "meta")
		inicio = Vector2(100, 100)
	else:
		_bloque(Vector2(-400, suelo_y), Vector2(longitud + 1200, 400), color_suelo, false)
		for i in obstaculos:
			var x := rng.randf_range(600, longitud - 200)
			_bloque(Vector2(x, suelo_y - 60), Vector2(60, 60), color_obstaculo, true)
		for i in coleccionables:
			_objeto(Vector2(rng.randf_range(400, longitud - 100), suelo_y - rng.randf_range(60, 300)), "coleccionable")
		_objeto(Vector2(longitud, suelo_y - 120), "meta")
		inicio = Vector2(150, suelo_y - 80)
	_crear_jugador()
	marcador = Juego.crear_hud(self)


func _bloque(pos: Vector2, tam: Vector2, color: Color, peligro: bool) -> void:
	var cuerpo: CollisionObject2D
	if peligro:
		var area := Area2D.new()
		area.body_entered.connect(_al_tocar.bind(area, "peligro"))
		cuerpo = area
	else:
		cuerpo = StaticBody2D.new()
	cuerpo.position = pos + tam / 2
	var forma := CollisionShape2D.new()
	var rect := RectangleShape2D.new()
	rect.size = tam
	forma.shape = rect
	cuerpo.add_child(forma)
	var dibujo := ColorRect.new()
	dibujo.color = color
	dibujo.size = tam
	dibujo.position = -tam / 2
	cuerpo.add_child(dibujo)
	add_child(cuerpo)


func _objeto(pos: Vector2, tipo: String) -> void:
	var area := Area2D.new()
	area.position = pos
	var forma := CollisionShape2D.new()
	var dibujo := ColorRect.new()
	if tipo == "meta":
		var rect := RectangleShape2D.new()
		rect.size = Vector2(40, 240)
		forma.shape = rect
		dibujo.color = Color.WHITE
		dibujo.size = Vector2(40, 240)
		dibujo.position = Vector2(-20, -120)
	else:
		var circulo := CircleShape2D.new()
		circulo.radius = 22
		forma.shape = circulo
		dibujo.color = color_coleccionable
		dibujo.size = Vector2(36, 36)
		dibujo.position = Vector2(-18, -18)
	area.add_child(forma)
	area.add_child(dibujo)
	area.body_entered.connect(_al_tocar.bind(area, tipo))
	add_child(area)


func _crear_jugador() -> void:
	jugador = CharacterBody2D.new()
	jugador.position = inicio
	var forma := CollisionShape2D.new()
	var rect := RectangleShape2D.new()
	rect.size = Vector2(56, 80)
	forma.shape = rect
	jugador.add_child(forma)
	var dibujo := ColorRect.new()
	dibujo.color = Juego.color_personaje()
	dibujo.size = Vector2(56, 80)
	dibujo.position = Vector2(-28, -40)
	jugador.add_child(dibujo)
	add_child(jugador)
	camara_2d = Camera2D.new()
	if camara == "Lateral fija":
		add_child(camara_2d)
		camara_2d.position = Vector2(get_viewport().get_visible_rect().size.x / 2, get_viewport().get_visible_rect().size.y / 2)
	else:
		jugador.add_child(camara_2d)
		camara_2d.position_smoothing_enabled = true
		if not arriba:
			camara_2d.offset = Vector2(200, -150)
	camara_2d.make_current()


func _al_tocar(cuerpo: Node2D, objeto: Area2D, tipo: String) -> void:
	if cuerpo != jugador or terminado:
		return
	if tipo == "coleccionable":
		Juego.recoger()
		objeto.queue_free()
	elif tipo == "meta":
		terminado = true
		Juego.ganar()
	elif tipo == "peligro":
		_golpe()


func _golpe() -> void:
	if invencible > 0:
		return
	Juego.vidas -= 1
	invencible = 1.5
	if Juego.vidas <= 0:
		terminado = true
		Juego.perder()


func _unhandled_input(evento: InputEvent) -> void:
	var toque := evento as InputEventScreenTouch
	if toque != null:
		var ancho := get_viewport().get_visible_rect().size.x
		if toque.pressed:
			if correr_solo or (toque.position.x > ancho / 3 and toque.position.x < ancho * 2 / 3):
				toque_salto = true
			else:
				toque_dir = -1.0 if toque.position.x < ancho / 3 else 1.0
		else:
			toque_dir = 0.0
	if evento.is_action_pressed("ui_cancel"):
		Juego.pausar()


func _physics_process(delta: float) -> void:
	if terminado:
		return
	invencible = maxf(invencible - delta, 0.0)
	jugador.modulate.a = 0.5 if invencible > 0 else 1.0
	if arriba:
		var dir := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
		jugador.velocity = dir * vel
	else:
		var dir_x := Input.get_axis("ui_left", "ui_right")
		if toque_dir != 0.0:
			dir_x = toque_dir
		if correr_solo:
			dir_x = 1.0
		jugador.velocity.x = dir_x * vel
		jugador.velocity.y += gravedad * delta
		var saltar := Input.is_action_just_pressed("ui_accept") or Input.is_action_just_pressed("ui_up") or toque_salto
		if saltar and jugador.is_on_floor():
			jugador.velocity.y = -fuerza_salto
		if jugador.position.y > suelo_y + 600:
			_golpe()
			jugador.position = inicio
			jugador.velocity = Vector2.ZERO
	toque_salto = false
	jugador.move_and_slide()
	if camara == "Lateral fija" and not arriba:
		camara_2d.position.x = maxf(camara_2d.position.x, jugador.position.x)
	marcador.text = "%s: %d   Vidas: %d" % [nombre_coleccionable, Juego.puntos, Juego.vidas]
