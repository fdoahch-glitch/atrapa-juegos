"""Genera las escenas de piezas (.tscn) del complemento "Crear juego".
Uso: python3 herramientas/generar_piezas.py"""
import math, pathlib
raiz = pathlib.Path(__file__).resolve().parent.parent / "godot-facil/addons/atrapa_estudio/piezas"
raiz.mkdir(parents=True, exist_ok=True)
J = "res://addons/atrapa_estudio/juego/"


def col(h):
    h = h.lstrip("#")
    return "Color(%s, %s, %s, 1)" % tuple(round(int(h[i:i + 2], 16) / 255, 3) for i in (0, 2, 4))


def pv(puntos):
    return "PackedVector2Array(" + ", ".join(f"{x:.1f}, {y:.1f}" for x, y in puntos) + ")"


def circulo(r, n=20):
    return [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def estrella(r, n=5):
    return [((r if i % 2 == 0 else r * 0.45) * math.sin(math.pi * i / n), -(r if i % 2 == 0 else r * 0.45) * math.cos(math.pi * i / n)) for i in range(2 * n)]


def escena(nombre, nodos, subs=(), ext=()):
    partes = [f"[gd_scene load_steps={len(subs) + len(ext) + 1} format=3]"]
    partes += [f'[ext_resource type="{t}" path="{p}" id="{i}"]' for t, p, i in ext]
    partes += list(subs) + nodos
    (raiz / nombre).write_text("\n\n".join(partes) + "\n", encoding="utf-8")


# ---- 2D ----
def pieza2d(archivo, nombre, tipo, color, poligono, forma_sub, extra=""):
    escena(archivo, [
        f'[node name="{nombre}" type="Area2D"]\nscript = ExtResource("1_s")\ntipo = "{tipo}"\ncolor = {col(color)}{extra}',
        f'[node name="Cuerpo" type="Polygon2D" parent="."]\ncolor = {col(color)}\npolygon = {pv(poligono)}',
        '[node name="Dibujo" type="Sprite2D" parent="."]\nvisible = false',
        '[node name="Forma" type="CollisionShape2D" parent="."]\nshape = SubResource("forma")',
    ], subs=[forma_sub], ext=[("Script", J + "pieza_2d.gd", "1_s")])


pieza2d("moneda_2d.tscn", "Moneda", "moneda", "#ffd23a", estrella(30), '[sub_resource type="CircleShape2D" id="forma"]\nradius = 26.0')
pieza2d("obstaculo_2d.tscn", "Obstaculo", "obstaculo", "#d94040",
        [(-32, 32), (-20, -30), (-8, 32), (4, -30), (16, 32), (28, -30), (32, 32)],
        '[sub_resource type="RectangleShape2D" id="forma"]\nsize = Vector2(60, 56)')
pieza2d("meta_2d.tscn", "Meta", "meta", "#ffffff",
        [(-6, 60), (-6, -120), (60, -100), (6, -80), (6, 60)],
        '[sub_resource type="RectangleShape2D" id="forma"]\nsize = Vector2(60, 180)')
pieza2d("enemigo_2d.tscn", "Enemigo", "enemigo", "#7a3fa0", circulo(34, 12),
        '[sub_resource type="CircleShape2D" id="forma"]\nradius = 32.0')

escena("jugador_2d.tscn", [
    f'[node name="Jugador" type="CharacterBody2D"]\nscript = ExtResource("1_s")\ncolor = {col("#ff8a3d")}',
    f'[node name="Cuerpo" type="Polygon2D" parent="."]\ncolor = {col("#ff8a3d")}\npolygon = {pv([(-28, -40), (28, -40), (28, 40), (-28, 40)])}',
    '[node name="Dibujo" type="Sprite2D" parent="."]\nvisible = false',
    '[node name="Forma" type="CollisionShape2D" parent="."]\nshape = SubResource("forma")',
    '[node name="Camara" type="Camera2D" parent="."]\noffset = Vector2(200, -150)\nposition_smoothing_enabled = true',
], subs=['[sub_resource type="RectangleShape2D" id="forma"]\nsize = Vector2(56, 80)'], ext=[("Script", J + "jugador_2d.gd", "1_s")])

escena("plataforma_2d.tscn", [
    f'[node name="Plataforma" type="StaticBody2D"]\nscript = ExtResource("1_s")',
    f'[node name="Cuerpo" type="Polygon2D" parent="."]\ncolor = {col("#5aa64a")}\npolygon = {pv([(0, 0), (400, 0), (400, 60), (0, 60)])}',
    '[node name="Forma" type="CollisionShape2D" parent="."]\nposition = Vector2(200, 30)\nshape = SubResource("forma")',
], subs=['[sub_resource type="RectangleShape2D" id="forma"]\nsize = Vector2(400, 60)'], ext=[("Script", J + "plataforma_2d.gd", "1_s")])


# ---- 3D ----
def t3(y):
    return f"transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, {y}, 0)"


def pieza3d(archivo, nombre, tipo, color, malla, forma, y, de_pie=False):
    giro = f"transform = Transform3D(1, 0, 0, 0, 0, 1, 0, -1, 0, 0, {y}, 0)" if de_pie else t3(y)
    escena(archivo, [
        f'[node name="{nombre}" type="Area3D"]\nscript = ExtResource("1_s")\ntipo = "{tipo}"\ncolor = {col(color)}',
        f'[node name="Cuerpo" type="MeshInstance3D" parent="."]\n{giro}\nmesh = SubResource("malla")',
        f'[node name="Forma" type="CollisionShape3D" parent="."]\n{t3(y)}\nshape = SubResource("forma")',
    ], subs=[malla, forma], ext=[("Script", J + "pieza_3d.gd", "1_s")])


pieza3d("moneda_3d.tscn", "Moneda", "moneda", "#ffd23a", '[sub_resource type="CylinderMesh" id="malla"]\ntop_radius = 0.4\nbottom_radius = 0.4\nheight = 0.1',
        '[sub_resource type="SphereShape3D" id="forma"]\nradius = 0.5', "0.8", de_pie=True)
pieza3d("obstaculo_3d.tscn", "Obstaculo", "obstaculo", "#d94040", '[sub_resource type="BoxMesh" id="malla"]\nsize = Vector3(1.5, 1.5, 1.5)',
        '[sub_resource type="BoxShape3D" id="forma"]\nsize = Vector3(1.5, 1.5, 1.5)', "0.75")
pieza3d("meta_3d.tscn", "Meta", "meta", "#ffffff", '[sub_resource type="CylinderMesh" id="malla"]\ntop_radius = 1.0\nbottom_radius = 1.0\nheight = 0.2',
        '[sub_resource type="CylinderShape3D" id="forma"]\nradius = 1.0\nheight = 2.0', "0.1")
pieza3d("enemigo_3d.tscn", "Enemigo", "enemigo", "#7a3fa0", '[sub_resource type="SphereMesh" id="malla"]\nradius = 0.7\nheight = 1.4',
        '[sub_resource type="SphereShape3D" id="forma"]\nradius = 0.7', "0.7")

escena("jugador_3d.tscn", [
    f'[node name="Jugador" type="CharacterBody3D"]\nscript = ExtResource("1_s")\ncolor = {col("#ff8a3d")}',
    f'[node name="Cuerpo" type="MeshInstance3D" parent="."]\nmesh = SubResource("malla")',
    '[node name="Forma" type="CollisionShape3D" parent="."]\nshape = SubResource("forma")',
], subs=['[sub_resource type="CapsuleMesh" id="malla"]\nradius = 0.45\nheight = 1.6', '[sub_resource type="CapsuleShape3D" id="forma"]\nradius = 0.45\nheight = 1.6'],
    ext=[("Script", J + "jugador_3d.gd", "1_s")])

escena("plataforma_3d.tscn", [
    '[node name="Plataforma" type="StaticBody3D"]\nscript = ExtResource("1_s")',
    '[node name="Cuerpo" type="MeshInstance3D" parent="."]\nmesh = SubResource("malla")',
    '[node name="Forma" type="CollisionShape3D" parent="."]\nshape = SubResource("forma")',
], subs=['[sub_resource type="BoxMesh" id="malla"]\nsize = Vector3(10, 1, 10)', '[sub_resource type="BoxShape3D" id="forma"]\nsize = Vector3(10, 1, 10)'],
    ext=[("Script", J + "plataforma_3d.gd", "1_s")])

# ---- Interfaz (pantallas) ----
LLENA = "layout_mode = 3\nanchors_preset = 15\nanchor_right = 1.0\nanchor_bottom = 1.0\ngrow_horizontal = 2\ngrow_vertical = 2"
escena("fondo.tscn", [f'[node name="Fondo" type="ColorRect"]\n{LLENA}\nmouse_filter = 2\ncolor = {col("#bfe3ff")}'])
escena("titulo.tscn", [f'[node name="Titulo" type="Label"]\noffset_right = 640.0\noffset_bottom = 140.0\n'
                       f'theme_override_colors/font_color = {col("#222222")}\ntheme_override_font_sizes/font_size = 72\n'
                       'text = "Mi título"\nhorizontal_alignment = 1\nvertical_alignment = 1\nautowrap_mode = 3'])
escena("boton.tscn", [f'[node name="Boton" type="Button"]\noffset_right = 340.0\noffset_bottom = 110.0\n'
                      'theme_override_colors/font_color = Color(1, 1, 1, 1)\ntheme_override_colors/font_hover_color = Color(1, 1, 1, 1)\n'
                      'theme_override_font_sizes/font_size = 44\ntext = "Jugar"\nscript = ExtResource("1_s")'],
       ext=[("Script", J + "boton.gd", "1_s")])
escena("imagen.tscn", ['[node name="Imagen" type="TextureRect"]\noffset_right = 300.0\noffset_bottom = 300.0\nmouse_filter = 2\nexpand_mode = 1\nstretch_mode = 5'])
escena("marcador.tscn", [f'[node name="Marcador" type="Label"]\noffset_right = 500.0\noffset_bottom = 90.0\n'
                         f'theme_override_colors/font_color = {col("#222222")}\ntheme_override_font_sizes/font_size = 52\n'
                         'text = "Puntos: {puntos}"\nhorizontal_alignment = 1\nvertical_alignment = 1\nscript = ExtResource("1_s")'],
       ext=[("Script", J + "texto_vivo.gd", "1_s")])
print("piezas:", ", ".join(sorted(p.name for p in raiz.iterdir())))
