#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""WiXis IA - app local (servidor + interfaz). Solo libreria estandar de Python 3."""

import base64
import json
import os
import re
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse

BUILD = "0.0.35"
try:
    import spotify_api
except Exception:
    spotify_api = None

try:
    import acciones
except Exception:
    acciones = None

try:
    import mcp
except Exception:
    mcp = None

try:
    import mcp_oauth
except Exception:
    mcp_oauth = None

try:
    import claves
except Exception:
    claves = None
CANCEL = threading.Event()

# Estados de OAuth pendientes en memoria: varias pestañas o un doble clic no se pisan.
ESTADOS_GOOGLE = {}
ESTADOS_LOCK = threading.Lock()
CONF_LOCK = threading.RLock()
ESTADO_TTL = 20 * 60  # 20 minutos


def guardar_estado(st):
    with ESTADOS_LOCK:
        ahora = time.time()
        for k in [k for k, v in ESTADOS_GOOGLE.items() if ahora - v > ESTADO_TTL]:
            ESTADOS_GOOGLE.pop(k, None)
        ESTADOS_GOOGLE[st] = ahora


def consumir_estado(st):
    """True si el estado era de una peticion nuestra y sigue vivo. Se gasta al usarlo."""
    with ESTADOS_LOCK:
        t = ESTADOS_GOOGLE.pop(st, None)
        if not t:
            return False
        return (time.time() - t) <= ESTADO_TTL

# Conectores remotos: se descargan al arrancar y se validan. Nada de ejecutar ordenas del remoto:
# solo acciones de una lista blanca.
REMOTE_CONNECTORS = {"items": [], "url": "", "ts": 0.0}
REMOTE_CACHE = os.path.expanduser("~/.wixis/connectors_remote.json")
CONNECTORS_URL_DEFAULT = ("https://raw.githubusercontent.com/yaxforai-dev/wixis-ia/main/connectors.json")
ALLOWED_CHECKS = ("file_exists", "command_exists", "always")
ALLOWED_ACTIONS = ("open_app", "open_url", "run_shortcut", "applescript")


def _valid_remote(item):
    if not isinstance(item, dict):
        return None
    cid = str(item.get("id") or "").strip().lower()
    name = str(item.get("name") or "").strip()
    detail = str(item.get("detail") or "").strip()
    check = item.get("check") or {}
    action = item.get("action") or {}
    if not cid or not name or not detail:
        return None
    if not all(ch.isalnum() or ch in "-_" for ch in cid):
        return None
    if check.get("type") not in ALLOWED_CHECKS:
        return None
    if action.get("type") not in ALLOWED_ACTIONS:
        return None
    if action.get("type") == "open_url" and not str(action.get("url", "")).startswith("https://"):
        return None
    return {"id": cid, "name": name, "detail": detail, "check": check, "action": action}


def load_remote_connectors(url=None):
    """Baja la lista de conectores extra, la valida y la guarda. Sin red, usa la copia local."""
    import urllib.request as _ur
    url = url or load_config().get("connectors_url") or CONNECTORS_URL_DEFAULT
    REMOTE_CONNECTORS["url"] = url
    items = None
    try:
        with _ur.urlopen(url, timeout=8) as r:
            data = json.loads(r.read().decode("utf-8"))
        items = [c for c in (_valid_remote(i) for i in (data.get("connectors") or [])) if c]
        with open(REMOTE_CACHE, "w", encoding="utf-8") as f:
            json.dump({"connectors": items}, f)
    except Exception:
        items = None
    if items is None:
        try:
            with open(REMOTE_CACHE, encoding="utf-8") as f:
                items = [c for c in (_valid_remote(i) for i in (json.load(f).get("connectors") or [])) if c]
        except Exception:
            items = []
    REMOTE_CONNECTORS["items"] = items
    REMOTE_CONNECTORS["ts"] = time.time()
    return items


def remote_state(item):
    chk = item.get("check") or {}
    t = chk.get("type")
    if t == "file_exists":
        return "activo" if os.path.exists(str(chk.get("path", ""))) else "no instalado"
    if t == "command_exists":
        import shutil as _sh
        return "activo" if (_sh.which(str(chk.get("cmd", ""))) or os.path.exists(str(chk.get("cmd", "")))) else "no instalado"
    return "activo"


def run_remote(item):
    act = item.get("action") or {}
    t = act.get("type")
    if t == "open_app":
        return control.app_open(act.get("name", "")) if control else "No pude cargar el control."
    if t == "open_url":
        import webbrowser
        webbrowser.open(str(act.get("url", "")))
        return "abierto %s" % act.get("url", "")
    if t == "run_shortcut":
        return control.osa('tell application "Shortcuts" to run shortcut "%s"' % act.get("name", "")) if control else "No pude."
    if t == "applescript":
        return control.osa(str(act.get("script", ""))) if control else "No pude."
    return "Esa accion no esta permitida."
import urllib.request
import uuid
import shutil
import zipfile
import zlib
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

try:
    import control
except Exception:
    control = None

try:
    import google_api
except Exception:
    google_api = None

BASE = os.path.dirname(os.path.abspath(__file__))
UI = os.path.join(BASE, "ui")
MOOD = os.path.join(BASE, "moodbots")
HOME = os.environ.get("WIXIS_HOME") or os.path.join(os.path.expanduser("~"), ".wixis")
CONF = os.path.join(HOME, "config.json")
NOTES = os.path.join(HOME, "memoria.md")
os.makedirs(HOME, exist_ok=True)
if not os.path.exists(CONF) and os.path.exists(os.path.join(BASE, "config.json")):
    try:
        import shutil
        shutil.copyfile(os.path.join(BASE, "config.json"), CONF)
    except Exception:
        pass

PRESETS = {
    "nvidia": {"base_url": "https://integrate.api.nvidia.com/v1", "model": "nvidia/nemotron-3.5-super-vl-120b-a12b"},
    "groq": {"base_url": "https://api.groq.com/openai/v1", "model": "llama-3.3-70b-versatile"},
    "openrouter": {"base_url": "https://openrouter.ai/api/v1", "model": "meta-llama/llama-3.3-70b-instruct"},
    "gemini": {"base_url": "https://generativelanguage.googleapis.com/v1beta/openai", "model": "gemini-2.0-flash"},
    "openai": {"base_url": "https://api.openai.com/v1", "model": "gpt-4o-mini"},
    "otro": {"base_url": "", "model": ""},
}

DEFAULT = {
    "provider": "nvidia",
    "base_url": PRESETS["nvidia"]["base_url"],
    "model": PRESETS["nvidia"]["model"],
    "api_key": "",
    "theme": "auto",
    "voice": True,
    "tools": True,
    "allow_web": True,
    "allow_mac": True,
    "mic": True,
    "onboarded": False,
    "name": "",
    "age": 0,
    "personality": "neutro",
    "personality_custom": "",
    "assistant_name": "WiXis",
    "pair_code": "",
    "allow_lan": False,
    "always_allow": [],
    "face_material": "flat",
    "face_color": "#ef4568",
}

PERSONALITY = {
    "neutro": "Tono equilibrado: claro, cercano y sin adornos.",
    "animado": "Tono con energia: alegre, rapido, con ganas. Nada de cursilerias.",
    "serio": "Tono sobrio y directo: frases cortas, sin bromas, al grano.",
    "otra": "",
}

PENDING = {}
LOCK = threading.Lock()


# Valores que vienen de serie con la app: si el config del dueno no los tiene
# (o los tiene vacios), se rellenan desde el config que viaja en el bundle.
# Nunca se pisa un valor suyo que ya exista.
BUNDLED_KEYS = ("google_client_id", "google_client_secret", "spotify_client_id",
                "connectors_url", "provider", "base_url", "model", "api_key")


def _bundled_config():
    try:
        with open(os.path.join(BASE, "config.json"), "r", encoding="utf-8") as f:
            return json.load(f) or {}
    except Exception:
        return {}


def load_config():
    cfg = dict(DEFAULT)
    try:
        with open(CONF, "r", encoding="utf-8") as f:
            cfg.update(json.load(f) or {})
    except Exception:
        pass
    # rellenar lo que falte con lo que viene de serie
    try:
        b = _bundled_config()
        for k in BUNDLED_KEYS:
            if not cfg.get(k) and b.get(k):
                cfg[k] = b[k]
    except Exception:
        pass
    if not cfg.get("pair_code"):
        cfg["pair_code"] = "%06d" % (int.from_bytes(os.urandom(4), "big") % 1000000)
        try:
            with open(CONF, "w", encoding="utf-8") as f:
                json.dump(cfg, f, ensure_ascii=False, indent=2)
        except Exception:
            pass
    return cfg


def lan_url(port):
    import socket
    try:
        s2 = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s2.connect(("8.8.8.8", 80))
        ip = s2.getsockname()[0]
        s2.close()
        return "http://%s:%d" % (ip, port)
    except Exception:
        return ""


def save_config(new):
    with CONF_LOCK:
        return _save_config_locked(new)


def _save_config_locked(new):
    cfg = load_config()
    for k in ("provider", "base_url", "model", "api_key", "theme", "voice", "tools",
              "allow_web", "allow_mac", "mic", "onboarded", "name", "age", "personality",
              "personality_custom", "assistant_name", "pair_code", "allow_lan", "always_allow",
              "face_shape", "face_state", "face_style", "face_material", "face_defaults", "face_color",
              "google_email", "google_state",
              "google_client_id", "google_client_secret",
              "mcp_tokens", "github_token", "spotify_client_id", "claves", "notion_page",
              # "carpeta" faltaba aqui: la carpeta de trabajo se guardaba y se tiraba, asi que
              # el servidor nunca la conocia y la IA decia que no veia ninguna carpeta.
              "carpeta"):
        if k in new and new[k] is not None:
            cfg[k] = new[k]
    tmp = CONF + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, CONF)
    return cfg



def _app_exists(name):
    import os as _os
    cands = ["/Applications/%s.app" % name,
             "/System/Applications/%s.app" % name,
             _os.path.expanduser("~/Applications/%s.app" % name)]
    return any(_os.path.exists(c) for c in cands)


def _tool_exists(path):
    import shutil as _sh
    return _sh.which(path) is not None or os.path.exists(path)



# Categorias del panel, con sus nombres y su orden
GROUPS = {
    "musica-video": "Música y vídeo",
    "social": "Redes sociales y mensajes",
    "correo": "Correo, agenda y contactos",
    "archivos": "Archivos y documentos",
    "codigo": "Programación y proyectos",
    "diseno": "Diseño",
    "compras": "Compras y pagos",
    "viajes": "Viajes y salidas",
    "salud": "Salud y deporte",
    "casa": "Casa y mascotas",
    "equipo": "Trabajo y equipo",
    "envios": "Envíos",
    "mac": "Tu Mac",
}

CONNECTOR_GROUP = {
    "spotify": "musica-video", "vidiq": "musica-video",
    "instagram": "social", "threads": "social", "facebook": "social",
    "messenger": "social", "whatsapp": "social", "woopsocial": "social", "telegram": "social",
    "gmail": "correo", "outlook": "correo", "gcal": "correo", "outlook-cal": "correo",
    "google-contacts": "correo", "zoom": "correo", "calendario": "correo", "recordatorios": "correo",
    "gdrive": "archivos", "gdocs": "archivos", "gsheets": "archivos", "gslides": "archivos",
    "gforms": "archivos", "gtasks": "archivos", "dropbox": "archivos", "box": "archivos",
    "notion": "archivos", "mempipe": "archivos", "gamma": "archivos", "notas": "archivos", "finder": "archivos",
    "github": "codigo", "linear": "codigo", "asana": "codigo", "basecamp": "codigo",
    "clipy": "codigo", "xcode": "codigo",
    "canva": "diseno",
    "shopping": "compras", "ucp": "compras", "shoppay": "compras", "paypal": "compras",
    "stripe": "compras", "shopify": "compras", "shelvio": "compras", "deal": "compras",
    "places": "viajes", "ticketmaster": "viajes", "duffel": "viajes", "agoda": "viajes",
    "accor": "viajes", "radisson": "viajes", "tabico": "viajes", "getyourguide": "viajes",
    "turkish": "viajes", "flightaware": "viajes", "life360": "viajes",
    "apple-health": "salud", "health-connect": "salud", "body-trainer": "salud",
    "enshape": "salud", "function-health": "salud", "allergen": "salud",
    "kukini": "casa", "pethubble": "casa",
    "slack": "equipo",
    "warp": "envios",
    "musica": "musica-video",
}


def connectors_state():
    """El estado REAL de cada conector: comprobado en este Mac ahora mismo."""
    cfg = load_config()
    mac = bool(cfg.get("allow_mac", True))
    web = bool(cfg.get("allow_web", True))
    p = control.probe() if control else {}
    ax = bool(p.get("accesibilidad"))
    swift = bool(p.get("swift"))
    items = []

    def add(cid, name, detail, state, toggle=""):
        items.append({"id": cid, "name": name, "detail": detail,
                      "state": state, "toggle": toggle})

    add("web", "web", "buscar en internet y abrir páginas",
        "activo" if web else "apagado", "allow_web")
    add("mac", "tu mac", "ejecutar comandos con tu permiso",
        "activo" if mac else "apagado", "allow_mac")
    add("raton", "ratón y teclado", "pulsar, escribir y arrastrar por ti",
        "activo" if (ax and swift) else ("necesita permiso" if swift else "necesita xcode"))
    scr = p.get("pantalla")
    add("pantalla", "pantalla", "leer el texto que se ve ahora mismo",
        "activo" if (swift and scr) else ("necesita permiso" if swift else "necesita xcode"))
    add("ventanas", "ventanas", "moverlas, redimensionarlas y ponerlas a pantalla completa",
        "activo" if ax else "necesita permiso")
    add("apps", "apps", "abrir, cerrar y traer al frente cualquiera",
        "activo")
    add("capturas", "capturas", "hacer capturas de pantalla",
        "activo" if p.get("screencapture") else "no disponible")
    add("portapapeles", "portapapeles", "leer y copiar",
        "activo" if os.path.exists("/usr/bin/pbcopy") else "no disponible")
    add("sistema", "sistema", "volumen, silencio, modo oscuro, batería, disco y wifi", "activo")
    st_sp = spotify_api.status(cfg) if spotify_api else {}
    # Sin Premium la API no sirve, asi que el control real es la app del Mac.
    if p.get("spotify_app"):
        estado_sp = "activo"
    elif st_sp.get("logged"):
        estado_sp = "activo"
    else:
        estado_sp = "no instalado"
    add("spotify", "spotify", "pone música, busca y cambia de canción en la app del Mac",
        estado_sp)
    add("musica", "música", "la app Música del Mac",
        "activo" if p.get("music") else "no instalado")
    add("atajos", "atajos", "ejecutar tus atajos",
        "activo" if p.get("shortcuts") else "no disponible")
    add("archivos", "archivos", "buscar, abrir, escribir y comprimir", "activo")
    add("documentos", "documentos", "crear documentos y zips", "activo")

    # conectores que CONTROLan la app de verdad (acciones reales, no abrir y ya)
    if acciones:
        for c in acciones.lista():
            existente = next((i for i in items if i["id"] == c["id"]), None)
            if existente:
                existente["actions"] = c["actions"]
                existente["detail"] = c["detail"]
                continue
            items.append({"id": c["id"], "name": c["name"], "detail": c["detail"],
                          "state": "activo" if c["installed"] else "no instalado",
                          "toggle": "", "app": c["app"], "icon": c["id"],
                          "actions": c["actions"]})

    g = google_api.status() if google_api else {"email": "", "ok": False, "scope": ""}
    email = cfg.get("google_email") or g.get("email") or ""

    def gstate(bit):
        if not email or not g.get("ok"):
            return "necesita cuenta"
        if bit not in (g.get("scope") or ""):
            return "necesita permiso"
        return "activo"

    add("gmail", "gmail", "leer y escribir correos", gstate("gmail.send"))
    add("gcal", "google calendar", "ver y crear eventos", gstate("calendar.events"))
    add("gdrive", "google drive", "buscar y subir archivos", gstate("drive.file"))

    # Conectores remotos: solo se anaden si traen acciones de verdad y no duplican
    try:
        for rc in REMOTE_CONNECTORS["items"]:
            if not rc.get("actions"):
                continue
            if any(i["id"] == rc["id"] for i in items):
                continue
            items.append({"id": rc["id"], "name": rc["name"], "detail": rc["detail"],
                          "state": remote_state(rc), "toggle": "", "remote": True,
                          "actions": rc.get("actions") or []})
    except Exception:
        pass

    # un solo item por id: si aparece dos veces, se queda el que tiene acciones
    unicos = []
    vistos = {}
    for i in items:
        if i["id"] in vistos:
            prev = vistos[i["id"]]
            if not prev.get("actions") and i.get("actions"):
                prev["actions"] = i["actions"]
                prev["detail"] = i.get("detail") or prev.get("detail")
                prev["state"] = i.get("state") or prev.get("state")
            continue
        vistos[i["id"]] = i
        unicos.append(i)
    items = unicos

    for i in items:
        gid = CONNECTOR_GROUP.get(i["id"], "mac")
        i["group"] = GROUPS.get(gid, "Tu Mac")

    activos = sum(1 for i in items if i["state"] == "activo")
    return {"items": items, "allow_web": web, "allow_mac": mac,
            "google": bool(cfg.get("google_email")), "activos": activos}


def notes_read():
    try:
        with open(NOTES, "r", encoding="utf-8") as f:
            return f.read()[-4000:]
    except Exception:
        return ""


def notes_add(text):
    try:
        with open(NOTES, "a", encoding="utf-8") as f:
            f.write("- " + text.strip() + "\n")
        return True
    except Exception:
        return False


# ---------------------------------------------------------------- herramientas

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "buscar_web",
            "description": "Busca en internet. Devuelve titulos, enlaces y un resumen de cada resultado.",
            "parameters": {
                "type": "object",
                "properties": {"consulta": {"type": "string", "description": "Lo que se busca"}},
                "required": ["consulta"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "abrir_web",
            "description": "Abre una pagina web y devuelve su texto para leerla.",
            "parameters": {
                "type": "object",
                "properties": {"url": {"type": "string", "description": "Direccion completa, con https://"}},
                "required": ["url"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "ejecutar_comando",
            "description": "Ejecuta un comando en el Mac (Terminal). El usuario lo aprueba en pantalla antes de que se ejecute.",
            "parameters": {
                "type": "object",
                "properties": {
                    "comando": {"type": "string", "description": "Comando de shell para macOS"},
                    "motivo": {"type": "string", "description": "Para que sirve, en una frase, en espanol"},
                },
                "required": ["comando", "motivo"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "crear_documento",
            "description": "Crea un documento de verdad en el Mac (docx, pdf, rtf, txt o html) y devuelve donde quedo. Para cartas, informes, apuntes, trabajos.",
            "parameters": {
                "type": "object",
                "properties": {
                    "titulo": {"type": "string", "description": "Titulo del documento"},
                    "contenido": {"type": "string", "description": "Texto completo. Un parrafo por linea. Puedes usar HTML sencillo si quieres formato."},
                    "formato": {"type": "string", "description": "docx, pdf, rtf, txt o html", "enum": ["docx", "pdf", "rtf", "txt", "html"]},
                },
                "required": ["titulo", "contenido"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "crear_zip",
            "description": "Comprime archivos o carpetas en un zip y devuelve donde quedo.",
            "parameters": {
                "type": "object",
                "properties": {
                    "nombre": {"type": "string", "description": "Nombre del zip, sin .zip"},
                    "rutas": {"type": "array", "items": {"type": "string"}, "description": "Rutas completas de archivos o carpetas"},
                },
                "required": ["nombre", "rutas"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "escribir_archivo",
            "description": "Escribe texto en un archivo (crea las carpetas que falten).",
            "parameters": {
                "type": "object",
                "properties": {"ruta": {"type": "string"}, "contenido": {"type": "string"}},
                "required": ["ruta", "contenido"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "leer_archivo",
            "description": "Lee un archivo de texto del Mac.",
            "parameters": {
                "type": "object",
                "properties": {"ruta": {"type": "string"}},
                "required": ["ruta"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "recordar",
            "description": "Guarda una nota que WiXis recordara en las siguientes conversaciones.",
            "parameters": {
                "type": "object",
                "properties": {"nota": {"type": "string"}},
                "required": ["nota"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "cambiar_cara",
            "description": "Cambia tu propia cara: forma del cuerpo, estado de animo, estilo de ojos, material (flat, fluffy, glass, pixel, clay, chrome, holo) y color. Se queda guardada para siempre.",
            "parameters": {
                "type": "object",
                "properties": {
                    "forma": {"type": "string", "description": "Forma: bear, cat, ghost, rocket, frog, mug, teapot, alien, duck, penguin, heart, star..."},
                    "estado": {"type": "string", "description": "Estado: idle, thinking, working, waiting, blocked, done, coding, reading, listening, speaking, love, angry, sad, sleeping, celebrating, wink, curious, shy..."},
                    "estilo": {"type": "string", "description": "moodbots (cuerpo con ojos) o matriz (los ojos de puntos)"},
                    "material": {"type": "string", "description": "flat, fluffy, glass, pixel, clay, chrome u holo"},
                    "color": {"type": "string", "description": "white, brown, red, orange, amber, green, teal, blue, purple, pink, gray, o un hex como #3d8bff"},
                },
                "required": [],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "usar_app",
            "description": "Usa directamente una app del Mac del usuario: Spotify, Musica, Notas, Calendario, Recordatorios, Safari, Atajos, Archivos, Portapapeles, captura de pantalla y Sistema. Siempre sale la tarjeta de permiso antes de tocar nada.",
            "parameters": {
                "type": "object",
                "properties": {
                    "app": {"type": "string", "enum": ["spotify", "musica", "notas", "calendario", "recordatorios", "safari", "atajos", "archivos", "portapapeles", "captura", "sistema"]},
                    "accion": {"type": "string", "description": "spotify/musica: play, pausa, siguiente, anterior, volumen, estado, buscar. notas: crear, listar. calendario: crear, proximos. recordatorios: crear, listar. safari: abrir, leer, buscar. atajos: listar, ejecutar. archivos: buscar, abrir. portapapeles: leer, escribir. captura: pantalla. sistema: volumen, silenciar, modo_oscuro."},
                    "texto": {"type": "string", "description": "Texto, titulo, URL, nombre del atajo o del archivo, segun la accion."},
                    "detalle": {"type": "string", "description": "Cuerpo de la nota o descripcion del evento."},
                    "fecha": {"type": "string", "description": "Fecha y hora local como 2026-12-31 20:30. Si falta, se usa ahora."},
                    "nivel": {"type": "number", "description": "Volumen de 0 a 100."},
                },
                "required": ["app", "accion"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "ver_pantalla",
            "description": "Hace una captura de la pantalla del Mac y la guarda. Necesita el permiso de Grabacion de pantalla de macOS, que solo puede dar el usuario. El modelo actual no puede mirar imagenes: la captura se guarda y se le dice donde esta.",
            "parameters": {"type": "object", "properties": {
                "motivo": {"type": "string", "description": "Para que quieres la captura."}
            }, "required": []},
        },
    },
    {"type": "function", "function": {"name": "controlar_mac", "description": "Maneja el raton y el teclado del Mac: pulsar en un punto, boton derecho, mover, arrastrar, escribir texto, pulsar una tecla o una combinacion, y hacer scroll. Con esto se puede usar cualquier app como lo haria una persona.", "parameters": {"type": "object", "properties": {"accion": {"type": "string", "enum": ["click", "boton_derecho", "mover", "arrastrar", "escribir", "tecla", "scroll"]}, "x": {"type": "number", "description": "coordenada x en puntos de pantalla"}, "y": {"type": "number", "description": "coordenada y en puntos de pantalla"}, "x2": {"type": "number"}, "y2": {"type": "number"}, "texto": {"type": "string", "description": "texto a escribir"}, "tecla": {"type": "string", "description": "return, tab, escape, up, down, left, right, o combinaciones como cmd+c, cmd+tab"}, "cantidad": {"type": "number", "description": "para scroll, en pixeles; negativo baja"}}, "required": ["accion"]}}},
    {"type": "function", "function": {"name": "ventanas", "description": "Lista las ventanas abiertas y mueve, redimensiona o pone a pantalla completa la de una app.", "parameters": {"type": "object", "properties": {"accion": {"type": "string", "enum": ["listar", "mover", "redimensionar", "pantalla_completa"]}, "app": {"type": "string"}, "x": {"type": "number"}, "y": {"type": "number"}, "ancho": {"type": "number"}, "alto": {"type": "number"}}, "required": ["accion"]}}},
    {"type": "function", "function": {"name": "apps", "description": "Abre, cierra o trae al frente una app por su nombre normal (en castellano vale: notas, calculadora, ajustes), y crea, lee o lista notas. El nombre se resuelve solo; no hace falta el identificador ni la ruta.", "parameters": {"type": "object", "properties": {"accion": {"type": "string", "enum": ["listar", "abrir", "cerrar", "enfocar", "crear_nota", "leer_nota", "listar_notas"]}, "nombre": {"type": "string"}, "texto": {"type": "string"}}, "required": ["accion"]}}},
    {"type": "function", "function": {"name": "portapapeles", "description": "Lee lo que hay copiado o copia un texto.", "parameters": {"type": "object", "properties": {"accion": {"type": "string", "enum": ["leer", "copiar"]}, "texto": {"type": "string"}}, "required": ["accion"]}}},
    {"type": "function", "function": {"name": "spotify", "description": "Controla Spotify aunque no este instalado: usa la app si esta y si no el reproductor web en Chrome. Poner, quitar, siguiente, anterior y que suena.", "parameters": {"type": "object", "properties": {"accion": {"type": "string", "enum": ["play", "pause", "next", "previous", "current", "buscar", "añadir", "listas"]}, "busqueda": {"type": "string"}, "lista": {"type": "string"}}, "required": ["accion"]}}},
    {"type": "function", "function": {"name": "musica", "description": "Controla la app Musica del Mac: poner, quitar, siguiente, anterior y que suena.", "parameters": {"type": "object", "properties": {"accion": {"type": "string", "enum": ["play", "pause", "next", "previous", "current"]}, "busqueda": {"type": "string"}}, "required": ["accion"]}}},
    {"type": "function", "function": {"name": "sistema", "description": "Volumen, silencio, modo oscuro, bateria, disco y wifi del Mac.", "parameters": {"type": "object", "properties": {"accion": {"type": "string", "enum": ["volumen", "silenciar", "modo_oscuro", "bateria", "disco", "wifi"]}, "nivel": {"type": "number", "description": "0 a 100 para el volumen"}, "activar": {"type": "boolean"}}, "required": ["accion"]}}},
    {"type": "function", "function": {"name": "gmail_listar", "description": "Lista los correos de su Gmail. Puedes filtrar con la misma sintaxis de Gmail, por ejemplo 'is:unread' o 'from:banco'.", "parameters": {"type": "object", "properties": {"busqueda": {"type": "string"}, "cantidad": {"type": "number"}}, "required": []}}},
    {"type": "function", "function": {"name": "gmail_leer", "description": "Lee un correo entero por su id.", "parameters": {"type": "object", "properties": {"id": {"type": "string"}}, "required": ["id"]}}},
    {"type": "function", "function": {"name": "gmail_enviar", "description": "Escribe y envia un correo desde su Gmail. El duenyo lo aprueba antes en pantalla.", "parameters": {"type": "object", "properties": {"para": {"type": "string"}, "asunto": {"type": "string"}, "cuerpo": {"type": "string"}}, "required": ["para", "asunto", "cuerpo"]}}},
    {"type": "function", "function": {"name": "calendar_listar", "description": "Mira los proximos eventos de su Google Calendar.", "parameters": {"type": "object", "properties": {"cantidad": {"type": "number"}}, "required": []}}},
    {"type": "function", "function": {"name": "calendar_crear", "description": "Crea un evento en su Google Calendar. El duenyo lo aprueba antes en pantalla.", "parameters": {"type": "object", "properties": {"titulo": {"type": "string"}, "inicio": {"type": "string", "description": "2026-12-31T20:00:00"}, "fin": {"type": "string"}, "notas": {"type": "string"}}, "required": ["titulo", "inicio"]}}},
    {"type": "function", "function": {"name": "drive_listar", "description": "Busca archivos en su Google Drive.", "parameters": {"type": "object", "properties": {"busqueda": {"type": "string"}, "cantidad": {"type": "number"}}, "required": []}}},
    {"type": "function", "function": {"name": "drive_subir", "description": "Sube un archivo del Mac a su Google Drive.", "parameters": {"type": "object", "properties": {"ruta": {"type": "string"}, "nombre": {"type": "string"}}, "required": ["ruta"]}}},
    {"type": "function", "function": {"name": "listar_carpeta", "description": "Lista los archivos de la carpeta de trabajo (o de una subcarpeta).", "parameters": {"type": "object", "properties": {"ruta": {"type": "string", "description": "Subcarpeta, opcional"}}}}},
    {"type": "function", "function": {"name": "controlar_app", "description": "Controla una app del Mac de verdad: recordatorios, notas, calendario, finder, xcode, spotify, musica, whatsapp, telegram. Sirve para crear, borrar, enviar, compilar o poner musica, no solo para abrir la app.", "parameters": {"type": "object", "properties": {"app": {"type": "string", "description": "recordatorios, notas, calendario, finder, xcode, spotify, musica, whatsapp o telegram"}, "accion": {"type": "string", "description": "la accion a hacer, por ejemplo crear, listar, enviar, compilar, buscar"}, "args": {"type": "object", "description": "argumentos de la accion, por ejemplo {titulo, notas, fecha} o {contacto, mensaje}"}}, "required": ["app", "accion"]}}},
    {"type": "function", "function": {"name": "mcp", "description": "Usa un servidor MCP (vidIQ, Mempipe, Clipy, Kukini, Shelvio, Tabico, Deal.ai, PetHubble, Function Health, Body Trainer, Enshape, ALL Accor, Notion, Linear, Asana). accion=listar para ver sus herramientas, accion=llamar para ejecutar una.", "parameters": {"type": "object", "properties": {"servidor": {"type": "string", "description": "id del servidor MCP"}, "accion": {"type": "string", "description": "listar o llamar"}, "herramienta": {"type": "string", "description": "nombre de la herramienta (para llamar)"}, "args": {"type": "object", "description": "argumentos de la herramienta"}}, "required": ["servidor", "accion"]}}},
    {"type": "function", "function": {"name": "estado_conectores", "description": "Devuelve el estado real de los conectores de la app ahora mismo (web, mac, raton, pantalla, ventanas, apps, capturas, portapapeles, sistema, spotify, musica, atajos, archivos, documentos, gmail, google calendar, google drive).", "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {"name": "permiso_pantalla", "description": "Abre los ajustes de macOS para dar permiso de grabacion de pantalla, necesario para leer lo que se ve en la pantalla.", "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {"name": "permiso_accesibilidad", "description": "Abre los ajustes de macOS para dar permiso de accesibilidad, necesario para mover el raton y pulsar teclas.", "parameters": {"type": "object", "properties": {}}}}
]

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"


def http_get(url, timeout=25, data=None, headers=None):
    req = urllib.request.Request(url, data=data, headers=headers or {"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read()
        enc = r.headers.get_content_charset() or "utf-8"
        return raw.decode(enc, "replace")


def strip_html(s):
    s = re.sub(r"(?is)<(script|style|noscript|svg)[^>]*>.*?</\1>", " ", s)
    s = re.sub(r"(?i)<br\s*/?>", "\n", s)
    s = re.sub(r"(?i)</(p|div|li|h[1-6]|tr)>", "\n", s)
    s = re.sub(r"(?s)<[^>]+>", " ", s)
    import html as _html
    s = _html.unescape(s)
    s = re.sub(r"[ \t\r\f\v]+", " ", s)
    s = re.sub(r"\n\s*\n+", "\n", s)
    return s.strip()


def tool_buscar_web(args):
    q = (args.get("consulta") or "").strip()
    if not q:
        return "Falta la consulta."
    try:
        data = urllib.parse.urlencode({"q": q}).encode()
        page = http_get(
            "https://html.duckduckgo.com/html/",
            data=data,
            headers={"User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded"},
        )
    except Exception as e:
        return "La busqueda fallo: %s" % e
    out = []
    for m in re.finditer(
        r'(?is)<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>(.*?)</a>.*?(?:<a[^>]+class="result__snippet"[^>]*>(.*?)</a>)?',
        page,
    ):
        href, title, snip = m.group(1), strip_html(m.group(2)), strip_html(m.group(3) or "")
        href = urllib.parse.unquote(href)
        mm = re.search(r"uddg=([^&]+)", href)
        if mm:
            href = urllib.parse.unquote(mm.group(1))
        if not href.startswith("http"):
            continue
        out.append("- %s\n  %s\n  %s" % (title, href, snip[:220]))
        if len(out) >= 6:
            break
    if not out:
        return "Sin resultados legibles para: %s" % q
    return "\n".join(out)


def tool_abrir_web(args):
    url = (args.get("url") or "").strip()
    if not url.startswith("http"):
        url = "https://" + url
    try:
        page = http_get(url, timeout=30)
    except Exception as e:
        return "No pude abrir %s: %s" % (url, e)
    text = strip_html(page)
    if len(text) > 7000:
        text = text[:7000] + "\n[...] (recortado)"
    return "TEXTO DE %s:\n%s" % (url, text or "(vacio)")


def ask_approval(handler, comando, motivo, timeout=300):
    """Pide permiso en la tarjeta de la app y espera. Devuelve (permitido, texto)."""
    aid = uuid.uuid4().hex[:10]
    ev = threading.Event()
    box = {"allow": None}
    with LOCK:
        PENDING[aid] = {"event": ev, "allow": box}
    handler.sse("approval", {"id": aid, "comando": comando, "motivo": motivo})
    ok = ev.wait(timeout=timeout)
    with LOCK:
        PENDING.pop(aid, None)
    if not ok:
        return False, "El usuario no respondio a tiempo. No se hizo."
    if box["allow"] == "always":
        return True, ""
    return bool(box["allow"]), "El usuario lo ha denegado. No se hizo. No lo repitas."


def tool_ejecutar_comando(handler, args):
    cmd = (args.get("comando") or "").strip()
    why = (args.get("motivo") or "").strip()
    if not cmd:
        return "Falta el comando."
    if cmd in (load_config().get("always_allow") or []):
        try:
            p0 = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=120, cwd=os.path.expanduser("~"))
            out0 = ((p0.stdout or "") + (("\n[stderr]\n" + p0.stderr) if p0.stderr else "")).strip() or "(sin salida)"
            return "Permitido para siempre. Salida (codigo %s):\n%s" % (p0.returncode, out0[:4000])
        except Exception as e:
            return "Error ejecutando: %s" % e
    aid = uuid.uuid4().hex[:10]
    ev = threading.Event()
    box = {"allow": None}
    with LOCK:
        PENDING[aid] = {"event": ev, "allow": box}
    handler.sse("approval", {"id": aid, "comando": cmd, "motivo": why})
    ok = ev.wait(timeout=300)
    with LOCK:
        PENDING.pop(aid, None)
    if not ok:
        return "El usuario no respondio a tiempo. No se ejecuto."
    if box["allow"] == "always":
        cfg = load_config()
        lst = cfg.get("always_allow") or []
        if cmd not in lst:
            lst.append(cmd)
            save_config({"always_allow": lst})
    elif not box["allow"]:
        return "El usuario ha denegado el comando. No se ejecuto. No lo repitas."
    try:
        p = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=120, cwd=os.path.expanduser("~"))
        out = (p.stdout or "") + (("\n[stderr]\n" + p.stderr) if p.stderr else "")
        out = out.strip() or "(sin salida)"
        if len(out) > 5000:
            out = out[:5000] + "\n[...] (recortado)"
        return "Salida (codigo %s):\n%s" % (p.returncode, out)
    except subprocess.TimeoutExpired:
        return "El comando tardo mas de 2 minutos y lo corte."
    except Exception as e:
        return "Error ejecutando: %s" % e


def shlex_quote(x):
    import shlex
    return shlex.quote(x)


def tool_ver_pantalla(handler, args):
    if control is None:
        return "No pude cargar el control del Mac."
    if (args.get("texto") is False) or args.get("imagen") is True:
        return control.screen_png()
    return control.screen_text()


def tool_usar_app(handler, args):
    app = (args.get("app") or "").strip().lower()
    accion = (args.get("accion") or "").strip().lower()
    texto = (args.get("texto") or "").strip()
    detalle = (args.get("detalle") or "").strip()
    fecha = (args.get("fecha") or "").strip()
    try:
        nivel = max(0, min(100, int(args.get("nivel") if args.get("nivel") is not None else 50)))
    except Exception:
        nivel = 50
    import shlex

    def player(name, human):
        if accion in ("play", "reproducir", "pausa", "pause", "playpause"):
            return _osa('tell application "%s" to playpause' % name, "Poner o quitar la musica en %s." % human)
        if accion in ("siguiente", "next"):
            return _osa('tell application "%s" to next track' % name, "Pasar de cancion en %s." % human)
        if accion in ("anterior", "prev"):
            return _osa('tell application "%s" to previous track' % name, "Volver a la cancion anterior en %s." % human)
        if accion == "estado":
            return _osa('tell application "%s"\nif it is running then\nreturn (name of current track) & " - " & (artist of current track)\nelse\nreturn "cerrado"\nend if\nend tell' % name, "Mirar que suena en %s." % human)
        if accion == "volumen":
            return _osa('tell application "%s" to set sound volume to %d' % (name, nivel), "Cambiar el volumen de %s al %d%%." % (human, nivel))
        if accion in ("buscar", "poner") and texto:
            if name == "Spotify":
                return ("open " + shlex.quote("spotify:search:" + texto), "Buscar %s en Spotify y ponerlo." % texto)
            return _osa('tell application "Music" to activate', "Abrir Musica para buscar %s." % texto)
        return "Accion no valida para %s: %s" % (app, accion)

    if app in ("spotify", "musica"):
        return tool_ejecutar_comando(handler, dict(zip(("comando", "motivo"), player("Spotify" if app == "spotify" else "Music", "Spotify" if app == "spotify" else "Musica"))))

    if app == "notas":
        if accion == "crear":
            titulo = texto or "Nota de WiXis"
            cuerpo = _as_html(detalle or "")
            script = ('tell application "Notes"\n'
                      'set f to folder "Notes"\n'
                      'make new note at f with properties {name:%s, body:"<h1>" & %s & "</h1>" & %s}\n'
                      'end tell') % (_as(titulo), _as(titulo.replace('"', "'")), cuerpo)
            return tool_ejecutar_comando(handler, dict(zip(("comando", "motivo"), _osa(script, "Crear la nota «%s» en Notas." % titulo))))
        if accion in ("listar", "leer"):
            script = 'tell application "Notes" to return name of notes of folder "Notes"'
            return tool_ejecutar_comando(handler, dict(zip(("comando", "motivo"), _osa(script, "Ver los titulos de tus notas."))))

    if app == "calendario":
        if accion == "crear":
            titulo = texto or "Evento de WiXis"
            db = _date_block(fecha)
            if db:
                script = ('tell application "Calendar"\n' + db +
                          'tell (first calendar whose writable is true)\n'
                          'make new event with properties {summary:%s, start date:d, end date:d + 1 * hours, description:%s}\n'
                          'end tell\nend tell') % (_as(titulo), _as(detalle or ""))
            else:
                script = ('tell application "Calendar"\n'
                          'tell (first calendar whose writable is true)\n'
                          'make new event with properties {summary:%s, start date:(current date), end date:(current date) + 1 * hours, description:%s}\n'
                          'end tell\nend tell') % (_as(titulo), _as(detalle or ""))
            return tool_ejecutar_comando(handler, dict(zip(("comando", "motivo"), _osa(script, "Crear el evento «%s» en tu Calendario." % titulo))))
        if accion in ("proximos", "listar"):
            script = ('tell application "Calendar"\n'
                      'set out to ""\n'
                      'set limite to (current date) + 7 * days\n'
                      'repeat with c in calendars\n'
                      'repeat with e in (every event of c whose start date is greater than (current date) and start date is less than limite)\n'
                      'set out to out & (summary of e) & " - " & ((start date of e) as string) & linefeed\n'
                      'end repeat\nend repeat\nreturn out\nend tell')
            return tool_ejecutar_comando(handler, dict(zip(("comando", "motivo"), _osa(script, "Mirar tus proximos eventos de 7 dias."))))

    if app == "recordatorios":
        if accion == "crear":
            titulo = texto or "Recordatorio de WiXis"
            db = _date_block(fecha)
            if db:
                script = ('tell application "Reminders"\n' + db +
                          'make new reminder with properties {name:%s, body:%s, due date:d}\nend tell') % (_as(titulo), _as(detalle or ""))
            else:
                script = 'tell application "Reminders" to make new reminder with properties {name:%s, body:%s}' % (_as(titulo), _as(detalle or ""))
            return tool_ejecutar_comando(handler, dict(zip(("comando", "motivo"), _osa(script, "Crear el recordatorio «%s»." % titulo))))
        if accion in ("listar", "pendientes"):
            script = 'tell application "Reminders" to return name of (every reminder whose completed is false)'
            return tool_ejecutar_comando(handler, dict(zip(("comando", "motivo"), _osa(script, "Ver tus recordatorios pendientes."))))

    if app == "safari":
        if accion in ("abrir", "ir") and texto:
            url = texto if texto.startswith(("http://", "https://")) else "https://" + texto
            return tool_ejecutar_comando(handler, {"comando": "open " + shlex.quote(url), "motivo": "Abrir %s en el navegador." % url})
        if accion in ("buscar",) and texto:
            url = "https://www.google.com/search?q=" + urllib.parse.quote(texto)
            return tool_ejecutar_comando(handler, {"comando": "open " + shlex.quote(url), "motivo": "Buscar «%s» en el navegador." % texto})
        if accion in ("leer", "actual"):
            script = 'tell application "Safari" to return (name of current tab of front window) & " - " & (URL of current tab of front window)'
            return tool_ejecutar_comando(handler, dict(zip(("comando", "motivo"), _osa(script, "Mirar que pagina tienes abierta en Safari."))))

    if app == "atajos":
        if accion in ("listar", "ver"):
            return tool_ejecutar_comando(handler, {"comando": "shortcuts list", "motivo": "Ver la lista de tus atajos."})
        if accion in ("ejecutar", "correr") and texto:
            return tool_ejecutar_comando(handler, {"comando": "shortcuts run " + shlex.quote(texto), "motivo": "Ejecutar tu atajo «%s»." % texto})

    if app == "archivos":
        if accion == "buscar" and texto:
            cmd = "mdfind -name " + shlex.quote(texto) + " | head -20"
            return tool_ejecutar_comando(handler, {"comando": cmd, "motivo": "Buscar archivos que se llamen «%s»." % texto})
        if accion == "abrir" and texto:
            return tool_ejecutar_comando(handler, {"comando": "open " + shlex.quote(os.path.expanduser(texto)), "motivo": "Abrir %s." % texto})

    if app == "portapapeles":
        if accion == "leer":
            return tool_ejecutar_comando(handler, {"comando": "pbpaste", "motivo": "Leer lo que tienes copiado."})
        if accion == "escribir" and texto:
            cmd = "printf %s " + shlex.quote(texto) + " | pbcopy"
            return tool_ejecutar_comando(handler, {"comando": cmd, "motivo": "Copiar «%s» al portapapeles." % texto[:40]})

    if app == "captura":
        import time as _t
        ruta = os.path.join(out_dir(), "captura-%s.png" % _t.strftime("%Y%m%d-%H%M%S"))
        return tool_ejecutar_comando(handler, {"comando": "screencapture -x " + shlex.quote(ruta), "motivo": "Hacer una captura de tu pantalla y guardarla."})

    if app == "sistema":
        if accion == "volumen":
            return tool_ejecutar_comando(handler, dict(zip(("comando", "motivo"), _osa("set volume output volume %d" % nivel, "Poner el volumen del Mac al %d%%." % nivel))))
        if accion in ("silenciar", "mudo"):
            return tool_ejecutar_comando(handler, dict(zip(("comando", "motivo"), _osa("set volume with output muted (not (output muted of (get volume settings)))", "Silenciar o quitar el silencio del Mac."))))
        if accion in ("modo_oscuro", "tema"):
            return tool_ejecutar_comando(handler, dict(zip(("comando", "motivo"), _osa('tell application "System Events" to tell appearance preferences to set dark mode to not dark mode', "Cambiar entre modo claro y oscuro."))))

    return "No se que hacer con %s/%s. Acciones validas: play, pausa, siguiente, anterior, volumen, estado, buscar, crear, listar, proximos, abrir, leer, escribir, ejecutar, pantalla, silenciar, modo_oscuro." % (app, accion)


MATERIALES = ("flat", "fluffy", "glass", "pixel", "clay", "chrome", "holo")
COLORES = ("white", "brown", "red", "orange", "amber", "green", "teal", "blue", "purple", "pink", "gray")
COLOR_HEX = {"white": "#f2f2f4", "brown": "#a9714b", "red": "#ef4568", "orange": "#ff8a3d",
             "amber": "#ffc247", "green": "#3ecf6b", "teal": "#2ec4b6", "blue": "#3d8bff",
             "purple": "#a97bff", "pink": "#ff7bc2", "gray": "#8b8b93"}


FORMAS_ES = {
    "oso": "bear", "gato": "cat", "fantasma": "ghost", "cohete": "rocket", "corazon": "heart",
    "corazón": "heart", "conejo": "bunny", "nube": "cloud", "corona": "crown", "marciano": "alien",
    "alienigena": "alien", "cerezas": "cherries", "perro": "dog", "abeja": "bee", "manzana": "apple",
    "platanos": "bananas", "platano": "bananas", "tarta": "cake", "helado": "ice-cream", "pizza": "pizza",
    "hamburguesa": "burger", "cafe": "coffee", "libro": "book", "bombilla": "lightbulb", "fuego": "fire",
    "estrella": "star", "luna": "moon", "sol": "sun", "calavera": "skull", "robot": "robot",
    "dinosaurio": "dinosaur", "dragon": "dragon", "dragón": "dragon", "zorro": "fox", "rana": "frog",
    "pajaro": "bird", "pájaro": "bird", "cerdo": "pig", "hucha": "piggy-bank", "cangrejo": "crab",
    "pulpo": "octopus", "seta": "mushroom", "cactus": "cactus", "diamante": "diamond", "regalo": "gift",
}


def _formas_conocidas():
    """Ids y nombres reales de las 125 formas, del catalogo de Moodbots."""
    try:
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "moodbots", "shapes.json")
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        return [(str(i.get("id", "")), str(i.get("name", ""))) for i in data if i.get("id")]
    except Exception:
        return []


def resolver_forma(texto):
    """Convierte lo que diga el modelo ('oso', 'Bear', 'piggy-bank') en un id real. None si no existe."""
    t = (texto or "").strip().lower()
    if not t:
        return None
    conocidas = _formas_conocidas()
    ids = {i for i, _ in conocidas}
    if t in ids:
        return t
    if t in FORMAS_ES:
        return FORMAS_ES[t]
    for i, name in conocidas:
        if name.lower() == t:
            return i
    for i, name in conocidas:
        if t in name.lower() or name.lower() in t:
            return i
    return None


def tool_cambiar_cara(args):
    forma = (args.get("forma") or "").strip().lower()
    estado = (args.get("estado") or "").strip().lower()
    estilo = (args.get("estilo") or "").strip().lower()
    material = (args.get("material") or "").strip().lower()
    color = (args.get("color") or "").strip().lower()
    cambios = {}
    if forma:
        resuelta = resolver_forma(forma)
        if not resuelta:
            muestra = ", ".join(i for i, _ in _formas_conocidas()[:18]) or "bear, cat, ghost, rocket"
            return ("No tengo una forma que se llame %s. Algunas que si existen: %s. "
                    "Dime una de esas y te la pongo." % (forma, muestra))
        forma = resuelta
        cambios["face_shape"] = forma
        cambios["face_style"] = "moodbots"
    if estado:
        cambios["face_state"] = estado
    if estilo in ("moodbots", "lente", "matriz"):
        cambios["face_style"] = "matriz" if estilo == "lente" else estilo
    if material:
        if material in MATERIALES:
            cambios["face_material"] = material
        else:
            return "Ese material no existe. Hay: " + ", ".join(MATERIALES) + "."
    if color:
        if color in COLOR_HEX:
            cambios["face_color"] = COLOR_HEX[color]
        elif color.startswith("#") and len(color) in (4, 7):
            cambios["face_color"] = color
        else:
            return "Ese color no lo tengo. Hay: " + ", ".join(COLORES) + ", o un hex como #3d8bff."
    if not cambios:
        return "No me dijiste que cambiar. Dime forma, estado, material o color."
    save_config(cambios)
    partes = []
    if forma:
        partes.append("forma " + forma)
    if estado:
        partes.append("estado " + estado)
    if estilo:
        partes.append("ojos " + estilo)
    if material:
        partes.append("material " + material)
    if color:
        partes.append("color " + color)
    return "Cara cambiada y guardada: " + ", ".join(partes) + "."


def tools_for(cfg):
    if not cfg.get("tools", True):
        return []
    out = []
    for t in TOOLS:
        name = t["function"]["name"]
        if name in ("buscar_web", "abrir_web") and not cfg.get("allow_web", True):
            continue
        mac_tools = ("ejecutar_comando", "usar_app", "ver_pantalla", "crear_documento", "crear_zip",
                     "escribir_archivo", "leer_archivo", "controlar_mac", "ventanas", "apps",
                     "portapapeles", "sistema", "musica", "spotify", "permiso_accesibilidad", "permiso_pantalla")
        if name in mac_tools and not cfg.get("allow_mac", True):
            continue
        out.append(t)
    return out


def out_dir():
    d = os.path.join(os.path.expanduser("~"), "Documents", "WiXis")
    os.makedirs(d, exist_ok=True)
    return d


def _slug(t):
    import unicodedata
    t = unicodedata.normalize("NFKD", t or "").encode("ascii", "ignore").decode()
    t = re.sub(r"[^a-zA-Z0-9]+", "-", t).strip("-").lower()
    return t[:50] or "documento"


def tool_crear_documento(args):
    import html as _html
    titulo = args.get("titulo") or "Documento"
    contenido = args.get("contenido") or ""
    formato = (args.get("formato") or "docx").lower()
    if formato == "word":
        formato = "docx"
    if formato not in ("docx", "pdf", "rtf", "txt", "html"):
        formato = "docx"
    d = out_dir()
    slug = _slug(titulo)
    if "<p" in contenido.lower() or "<h1" in contenido.lower():
        body = contenido
    else:
        paras = "".join("<p>%s</p>" % _html.escape(p) for p in contenido.split("\n") if p.strip())
        body = "<h1>%s</h1>%s" % (_html.escape(titulo), paras)
    html_path = os.path.join(d, slug + ".html")
    with open(html_path, "w", encoding="utf-8") as f:
        f.write("<meta charset='utf-8'>" + body)
    if formato == "html":
        return "Documento creado: " + html_path
    target = os.path.join(d, slug + "." + formato)
    try:
        if formato == "pdf":
            with open(target, "wb") as out:
                p2 = subprocess.run(["cupsfilter", html_path], stdout=out, stderr=subprocess.DEVNULL, timeout=90)
            if p2.returncode != 0 or os.path.getsize(target) < 500:
                raise RuntimeError("cupsfilter")
        else:
            subprocess.run(["textutil", "-convert", formato, "-output", target, html_path],
                           check=True, capture_output=True, timeout=90)
        try:
            os.remove(html_path)
        except Exception:
            pass
        return "Documento creado: " + target
    except Exception:
        return "No pude convertirlo a %s; te lo dejo en %s" % (formato, html_path)


def tool_crear_zip(args):
    nombre = _slug(args.get("nombre") or "carpeta")
    rutas = args.get("rutas") or []
    if isinstance(rutas, str):
        rutas = [rutas]
    rutas = [os.path.expanduser(r) for r in rutas if r]
    if not rutas:
        return "Faltan las rutas que comprimir."
    target = os.path.join(out_dir(), nombre + ".zip")
    cmd = ["zip", "-r", "-q", target] + rutas
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        if p.returncode not in (0, 1):
            return "Fallo el zip: " + (p.stderr or "")[:300]
        return "Zip creado: " + target
    except Exception as e:
        return "Fallo el zip: %s" % e






def texto_de_adjunto(ruta, ext):
    """Lo que se puede leer de un adjunto, ya guardado: texto, PDF, Word, imagen (OCR)."""
    try:
        if ext in (".png", ".jpg", ".jpeg", ".heic", ".tiff", ".gif", ".webp"):
            if control:
                helper = control.ocr_helper()
                if helper:
                    rc, out, err = control._run([helper, ruta], timeout=90)
                    return (out or "").strip()[:6000]
            return ""
        if ext in (".pdf", ".docx", ".pptx", ".xlsx", ".odt", ".rtf"):
            return extraer_texto_archivo(ruta, ext)
        if ext in (".txt", ".md", ".py", ".swift", ".json", ".csv", ".html", ".css", ".js",
                   ".ts", ".tsx", ".jsx", ".sh", ".log", ".yml", ".yaml", ".toml", ".ini",
                   ".conf", ".xml", ".sql", ".rb", ".go", ".rs", ".java", ".c", ".h", ".cpp",
                   ".kt", ".php"):
            with open(ruta, "r", encoding="utf-8", errors="ignore") as f:
                return f.read()[:20000]
    except Exception:
        return ""
    return ""


def pistas_de(path):
    """Los fotogramas y la transcripcion guardados junto a un video, si los hay."""
    try:
        with open(path + ".pistas.json", "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def guardar_pistas(path, fotogramas, transcripcion=""):
    """Guarda los fotogramas (base64) como jpg al lado del video y apunta las rutas."""
    rutas = []
    for i, b64 in enumerate(fotogramas[:12]):
        try:
            crudo = str(b64).split(",")[-1]
            datos = base64.b64decode(crudo)
            if len(datos) < 500:
                continue
            salida = "%s.frame%d.jpg" % (path, i)
            with open(salida, "wb") as f:
                f.write(datos)
            rutas.append(salida)
        except Exception:
            continue
    if rutas or transcripcion:
        try:
            with open(path + ".pistas.json", "w", encoding="utf-8") as f:
                json.dump({"frames": rutas, "transcript": transcripcion[:20000]}, f, ensure_ascii=False)
        except Exception:
            pass
    return rutas


def imagen_ligera(ruta, lado=1600, calidad=80):
    """Una copia reducida de la imagen, para que la vision la acepte sin ir a tirones.
    Usa sips, que viene con macOS; si no esta, devuelve la original."""
    try:
        exe = shutil.which("sips")
        if not exe:
            return ruta
        if os.path.getsize(ruta) < 1_200_000:
            return ruta
        salida = os.path.join(os.path.dirname(ruta), "ligera_" + os.path.splitext(os.path.basename(ruta))[0] + ".jpg")
        subprocess.run([exe, "-Z", str(lado), "-s", "format", "jpeg", "-s", "formatOptions", str(calidad),
                        ruta, "--out", salida], capture_output=True, timeout=60)
        if os.path.exists(salida) and os.path.getsize(salida) > 0:
            return salida
    except Exception:
        pass
    return ruta


def fotogramas_video(ruta, maximo=12):
    """Reparte los fotogramas por todo el video, no solo por el principio: uno largo
    tambien tiene que llegar al modelo."""
    ff = shutil.which("ffmpeg")
    if not ff:
        return []
    duracion = 0.0
    try:
        probe = shutil.which("ffprobe")
        if probe:
            p = subprocess.run([probe, "-v", "error", "-show_entries", "format=duration",
                                "-of", "default=nw=1:nk=1", ruta], capture_output=True, timeout=30)
            duracion = float((p.stdout or b"0").decode("utf-8", "ignore").strip() or 0)
    except Exception:
        duracion = 0.0
    if duracion <= 0:
        marcas = [0, 1, 3, 6, 10][:maximo]
    else:
        paso = max(1.0, duracion / float(maximo))
        marcas = [round(i * paso, 1) for i in range(maximo) if i * paso < duracion]
    salidas = []
    import tempfile
    td = tempfile.mkdtemp(prefix="wixis_frames_")
    for i, ts in enumerate(marcas):
        out = os.path.join(td, "f%d.jpg" % i)
        try:
            subprocess.run([ff, "-y", "-ss", str(ts), "-i", ruta, "-frames:v", "1",
                            "-vf", "scale='min(1280,iw)':-2", out], capture_output=True, timeout=45)
        except Exception:
            continue
        if os.path.exists(out) and os.path.getsize(out) > 0:
            salidas.append((ts, out))
    return salidas


def texto_de_pdf(ruta):
    """Sin dependencias: descomprime los flujos y saca el texto de los operadores Tj/TJ."""
    try:
        with open(ruta, "rb") as f:
            raw = f.read()
    except Exception:
        return ""
    trozos = []
    for m in re.finditer(rb"stream\r?\n(.*?)endstream", raw, re.S):
        datos = m.group(1)
        try:
            datos = zlib.decompress(datos)
        except Exception:
            continue
        for t in re.finditer(rb"\((?:\\.|[^\\()])*\)", datos):
            s = t.group(0)[1:-1]
            s = s.replace(b"\\(", b"(").replace(b"\\)", b")").replace(b"\\\\", b"\\")
            trozos.append(s.decode("latin-1", "ignore"))
        if sum(len(x) for x in trozos) > 20000:
            break
    return " ".join(trozos)


def extraer_texto_archivo(ruta, ext):
    """Lo que se pueda leer de verdad de un archivo, para que el modelo lo reciba."""
    try:
        if ext == ".pdf":
            exe = shutil.which("pdftotext")
            if exe:
                p = subprocess.run([exe, "-layout", ruta, "-"], capture_output=True, timeout=60)
                if p.returncode == 0 and p.stdout.strip():
                    return p.stdout.decode("utf-8", "ignore")[:20000]
            return texto_de_pdf(ruta)[:20000]
        if ext in (".docx", ".pptx", ".xlsx", ".odt"):
            trozos = []
            with zipfile.ZipFile(ruta) as z:
                for n in z.namelist():
                    if n.endswith(".xml") and any(k in n for k in ("document", "slide", "sheet", "content", "sharedStrings")):
                        xml = z.read(n).decode("utf-8", "ignore")
                        xml = re.sub(r"</(w:p|a:p|text:p|w:tr)>", "\n", xml)
                        trozos.append(re.sub(r"<[^>]+>", "", xml))
            return "\n".join(trozos)[:20000]
        if ext == ".rtf":
            with open(ruta, "r", encoding="utf-8", errors="ignore") as f:
                raw = f.read()
            raw = re.sub(r"\\'[0-9a-f]{2}", " ", raw)
            raw = re.sub(r"\\[a-z]+-?\d* ?", "", raw)
            return re.sub(r"[{}]", "", raw)[:20000]
    except Exception:
        return ""
    return ""



# --- video: NVIDIA Nemotron Omni acepta video de verdad (mp4, hasta 2 minutos por trozo).
#     Un video largo se parte en trozos, se resume cada trozo y la respuesta se arma con todos.


# --- modelos: los que puede usar con su clave, y cuales ven imagen y video

MODELO_PREFERIDO = "nvidia/nemotron-3.5-super-vl-120b-a12b"
# El que se usa si el elegido no contesta: ya estaba probado y va rapido.
MODELO_SEGURIDAD = "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"

MODELOS_CONOCIDOS = [
    {"id": "nvidia/nemotron-3.5-super-vl-120b-a12b", "nombre": "Nemotron 3.5 Super VL 120B",
     "vision": True, "video": True, "nota": "el mas capaz: ve imagen y video, y razona"},
    {"id": "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning", "nombre": "Nemotron 3 Nano Omni 30B",
     "vision": True, "video": True, "nota": "mas rapido: ve imagen y video"},
    {"id": "meta/llama-3.2-90b-vision-instruct", "nombre": "Llama 3.2 90B Vision",
     "vision": True, "video": False, "nota": "ve imagenes"},
    {"id": "meta/llama-3.2-11b-vision-instruct", "nombre": "Llama 3.2 11B Vision",
     "vision": True, "video": False, "nota": "ve imagenes, muy rapido"},
    {"id": "microsoft/phi-3.5-vision-instruct", "nombre": "Phi 3.5 Vision",
     "vision": True, "video": False, "nota": "ve imagenes, ligero"},
    {"id": "nvidia/llama-3.1-nemotron-70b-instruct", "nombre": "Nemotron 70B",
     "vision": False, "video": False, "nota": "solo texto"},
]

PISTAS_VISION = ("vision", "-vl", "vl-", "omni", "llava", "vila", "pixtral", "internvl", "phi-3.5-vision", "cosmos")
PISTAS_VIDEO = ("omni", "-vl-120b", "cosmos", "video")


def modelos_del_proveedor(cfg):
    """La lista del proveedor, marcando lo que sabemos de cada uno."""
    ids = []
    try:
        req = urllib.request.Request(cfg["base_url"].rstrip("/") + "/models", headers={
            "Authorization": "Bearer " + cfg["api_key"], "User-Agent": "WiXis/0.1"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            datos = json.loads(resp.read().decode("utf-8", "replace"))
        for m in (datos.get("data") or []):
            if m.get("id"):
                ids.append(m["id"])
    except Exception:
        ids = []
    conocidos = {m["id"]: m for m in MODELOS_CONOCIDOS}
    salida = []
    for i in ids:
        if i in conocidos:
            salida.append(dict(conocidos[i]))
            continue
        bajo = i.lower()
        vision = any(k in bajo for k in PISTAS_VISION)
        video = any(k in bajo for k in PISTAS_VIDEO)
        salida.append({"id": i, "nombre": i.split("/")[-1], "vision": vision, "video": video,
                       "nota": "del catalogo del proveedor"})
    # Los conocidos que no aparezcan en la lista tambien se ofrecen: la lista del endpoint a
    # veces no incluye los de acceso anticipado.
    vistos = {m["id"] for m in salida}
    for m in MODELOS_CONOCIDOS:
        if m["id"] not in vistos:
            salida.append(dict(m))
    # Primero los que ven video, luego imagen, luego texto.
    salida.sort(key=lambda m: (not m["video"], not m["vision"], m["nombre"].lower()))
    return salida


def probar_modelo(cfg, modelo):
    """Una llamada minima para saber si su clave puede con ese modelo."""
    url = cfg["base_url"].rstrip("/") + "/chat/completions"
    payload = {"model": modelo, "messages": [{"role": "user", "content": "hola"}],
               "stream": False, "max_tokens": 1, "temperature": 0}
    try:
        cuerpo = json.dumps(payload).encode()
        req = urllib.request.Request(url, data=cuerpo, headers={
            "Content-Type": "application/json", "Authorization": "Bearer " + cfg["api_key"],
            "User-Agent": "WiXis/0.1"})
        with urllib.request.urlopen(req, timeout=25) as resp:
            resp.read()
        return True, ""
    except urllib.error.HTTPError as e:
        detalle = ""
        try:
            detalle = e.read().decode("utf-8", "replace")[:200]
        except Exception:
            pass
        if e.code in (401, 403):
            return False, "tu clave no vale para ese modelo (%s)" % e.code
        if e.code == 404:
            return False, "ese modelo no esta en tu catalogo (%s)" % e.code
        return False, "el proveedor dijo %s %s" % (e.code, detalle)
    except Exception as e:
        return False, "no pude probarlo: %s" % str(e)[:120]


def proveedor_acepta_video(cfg):
    base = (cfg.get("base_url") or "").lower()
    modelo = (cfg.get("model") or "").lower()
    if "nvidia" in base or "integrate.api" in base:
        return True
    return "omni" in modelo or "vision" in modelo or "vl" in modelo or "super-vl" in modelo


def llamar_modelo_una_vez(cfg, mensajes, max_tokens=400, intentos=3):
    """Una respuesta corta y sin streaming, con reintentos si el proveedor pone limites."""
    url = cfg["base_url"].rstrip("/") + "/chat/completions"
    payload = {"model": cfg["model"], "messages": mensajes, "stream": False,
               "temperature": 0.4, "max_tokens": max_tokens}
    for intento in range(intentos):
        try:
            cuerpo = json.dumps(payload).encode()
            req = urllib.request.Request(url, data=cuerpo, headers={
                "Content-Type": "application/json",
                "Authorization": "Bearer " + cfg["api_key"],
                "User-Agent": "WiXis/0.1",
            })
            with urllib.request.urlopen(req, timeout=180) as resp:
                datos = json.loads(resp.read().decode("utf-8", "replace"))
            partes = datos.get("choices") or []
            if partes:
                return (partes[0].get("message") or {}).get("content") or ""
            return ""
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and intento < intentos - 1:
                time.sleep(1.5 * (intento + 1))
                continue
            detalle = ""
            try:
                detalle = e.read().decode("utf-8", "replace")[:200]
            except Exception:
                pass
            raise RuntimeError("HTTP %s %s" % (e.code, detalle))
        except Exception as e:
            if intento < intentos - 1:
                time.sleep(1.5 * (intento + 1))
                continue
            raise RuntimeError(str(e))
    return ""


def partes_de_video(path):
    """Los trozos de video guardados al lado del archivo, en orden."""
    carpeta = path + ".partes"
    if not os.path.isdir(carpeta):
        return []
    salida = []
    for n in sorted(os.listdir(carpeta)):
        if n.lower().endswith((".mp4", ".mov", ".m4v")):
            salida.append(os.path.join(carpeta, n))
    return salida


def resumen_video_por_partes(path, cfg, handler=None):
    """Pasa el video ENTERO por el modelo, trozo a trozo, y devuelve las notas de todos."""
    trozos = partes_de_video(path)
    if not trozos:
        return ""
    notas = []
    total = len(trozos)
    for i, parte in enumerate(trozos, start=1):
        if handler is not None:
            try:
                handler.sse("notice", {"text": "viendo el video: trozo %d de %d" % (i, total)})
            except Exception:
                pass
        try:
            import base64 as _b64
            with open(parte, "rb") as f:
                datos = _b64.b64encode(f.read()).decode("ascii")
            mensajes = [{"role": "user", "content": [
                {"type": "text", "text": (
                    "Es el trozo %d de %d de un video. Cuenta en dos o tres frases que pasa: "
                    "quien sale, que hacen, que texto se lee en pantalla y que se oye." % (i, total))},
                {"type": "video_url", "video_url": {"url": "data:video/mp4;base64," + datos}},
            ]}]
            notas.append("[trozo %d] %s" % (i, llamar_modelo_una_vez(cfg, mensajes, max_tokens=320).strip()))
        except Exception as e:
            notas.append("[trozo %d] no se pudo ver: %s" % (i, str(e)[:160]))
    return "\n".join(notas)


def preparar_mensajes(msgs, adjuntos, solo_texto=False):
    """Mete los adjuntos en el ultimo mensaje: imagenes como imagen de verdad (tambien los
    fotogramas de un video) y el resto como texto."""
    if not adjuntos or not msgs:
        return msgs
    trozos = []
    imagenes = []
    VIDEOS = (".mp4", ".mov", ".m4v", ".avi", ".mkv", ".webm")
    FOTOS = (".png", ".jpg", ".jpeg", ".gif", ".webp")

    def meter_imagen(ruta, mime="image/jpeg"):
        try:
            import base64 as _b64
            with open(imagen_ligera(ruta), "rb") as f:
                datos = _b64.b64encode(f.read()).decode("ascii")
            if len(datos) < 20:
                return False
            imagenes.append({"type": "image_url", "image_url": {"url": "data:%s;base64,%s" % (mime, datos)}})
            return True
        except Exception:
            return False

    for a in adjuntos[:10]:
        nombre = a.get("name") or "archivo"
        ruta = a.get("path") or ""
        ext = os.path.splitext(nombre)[1].lower()
        if ext in FOTOS and ruta and os.path.exists(ruta) and solo_texto:
            leido = (a.get("text") or "").strip() or texto_de_adjunto(ruta, ext)
            trozos.append("Imagen %s (no la puedo ver; esto es lo que se lee en ella):\n%s"
                          % (nombre, leido[:6000] or "(sin texto legible)"))
            continue
        if ext in FOTOS and ruta and os.path.exists(ruta):
            mime = "image/png" if ext == ".png" else ("image/gif" if ext == ".gif" else ("image/webp" if ext == ".webp" else "image/jpeg"))
            if meter_imagen(ruta, mime):
                respaldo = (a.get("text") or "").strip()
                if respaldo:
                    trozos.append("Imagen %s (texto leido de ella):\n%s" % (nombre, respaldo[:4000]))
                else:
                    trozos.append("Te he adjuntado la imagen %s (esta tambien como imagen)." % nombre)
                continue
        if ext in VIDEOS and ruta and a.get("visto"):
            dicho = (a.get("text") or "").strip()
            trozos.append("Video %s visto entero, por trozos:\n%s" % (nombre, str(a.get("notas") or "")[:12000]))
            if dicho:
                trozos.append("Lo que se dice en el video:\n%s" % dicho[:8000])
            continue
        if ext in VIDEOS and ruta and solo_texto:
            pistas = pistas_de(ruta)
            dicho = (pistas.get("transcript") or "").strip() or (a.get("text") or "").strip()
            trozos.append("Video %s (no lo puedo ver; esto es lo que se dice en el):\n%s"
                          % (nombre, dicho[:8000] or "(sin audio legible)"))
            continue
        if ext in VIDEOS and ruta and os.path.exists(ruta):
            # Primero lo que trae la app: fotogramas de todo el video y lo que se dice.
            pistas = pistas_de(ruta)
            cuadros = [c for c in (pistas.get("frames") or []) if os.path.exists(c)]
            puestos = 0
            for c in cuadros[:8]:
                if meter_imagen(c, "image/jpeg"):
                    puestos += 1
            if puestos:
                trozos.append("Video %s: te mando %d fotogramas repartidos por todo el metraje." % (nombre, puestos))
            else:
                trozos.append("Video %s guardado en %s (no he podido sacar fotogramas)." % (nombre, ruta))
            dicho = (pistas.get("transcript") or "").strip()
            if dicho:
                trozos.append("Lo que se dice en el video (transcrito en el Mac):\n%s" % dicho[:8000])
            elif (a.get("text") or "").strip():
                trozos.append("Texto leido en el video:\n%s" % (a.get("text") or "")[:4000])
            continue
        texto = (a.get("text") or "").strip()
        if not texto and ruta and os.path.exists(ruta):
            texto = texto_de_adjunto(ruta, ext)
        trozos.append("Archivo adjunto %s:\n%s" % (nombre, texto[:8000] if texto else "(sin texto legible)"))
    texto_final = (msgs[-1].get("content") or "")
    if isinstance(texto_final, list):
        texto_final = " ".join(p.get("text", "") for p in texto_final if isinstance(p, dict))
    if trozos:
        texto_final += "\n\n" + "\n\n".join(trozos)
    if imagenes:
        msgs[-1] = {"role": msgs[-1].get("role", "user"),
                    "content": [{"type": "text", "text": texto_final}] + imagenes}
    elif trozos:
        msgs[-1] = {"role": msgs[-1].get("role", "user"), "content": texto_final}
    return msgs


def carpeta_trabajo():
    ruta = (load_config().get("carpeta") or "").strip()
    return os.path.expanduser(ruta) if ruta and os.path.isdir(os.path.expanduser(ruta)) else ""


def resolver_ruta(ruta):
    """Una ruta relativa se resuelve dentro de la carpeta de trabajo; una absoluta se respeta."""
    ruta = os.path.expanduser((ruta or "").strip())
    if not ruta:
        return ""
    if os.path.isabs(ruta):
        return ruta
    base = carpeta_trabajo()
    return os.path.join(base, ruta) if base else ruta


def tool_escribir_archivo(args):
    ruta = resolver_ruta(args.get("ruta") or "")
    if not ruta:
        return "Falta la ruta."
    try:
        os.makedirs(os.path.dirname(ruta) or ".", exist_ok=True)
        with open(ruta, "w", encoding="utf-8") as f:
            f.write(args.get("contenido") or "")
        return "Escrito: " + ruta
    except Exception as e:
        return "No pude escribir: %s" % e


def tool_leer_archivo(args):
    ruta = resolver_ruta(args.get("ruta") or "")
    try:
        with open(ruta, "r", encoding="utf-8", errors="replace") as f:
            txt = f.read()
        return txt[:8000] + ("\n[...] (recortado)" if len(txt) > 8000 else "")
    except Exception as e:
        return "No pude leer %s: %s" % (ruta, e)



GOOGLE_SCOPES = google_api.SCOPE_TEXT if google_api else "openid email profile"


def google_creds():
    """Client id/secret del OAuth de Google. Primero config, luego privado/google_oauth.json."""
    cfg = load_config()
    cid = cfg.get("google_client_id") or ""
    sec = cfg.get("google_client_secret") or ""
    if not cid or not sec:
        try:
            base = os.path.dirname(os.path.abspath(__file__))
            with open(os.path.join(base, "privado", "google_oauth.json"), "r", encoding="utf-8") as f:
                d = json.load(f)
            cid = cid or d.get("client_id") or ""
            sec = sec or d.get("client_secret") or ""
        except Exception:
            pass
    return cid, sec


def google_auth_url(port, state):
    cid, _ = google_creds()
    if not cid:
        return None
    q = {
        "client_id": cid,
        "redirect_uri": "http://127.0.0.1:%d/oauth2callback" % port,
        "response_type": "code",
        "scope": GOOGLE_SCOPES,
        "state": state,
        "access_type": "offline",
        "prompt": "consent select_account",
    }
    return "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode(q)


def google_exchange(port, code):
    """Canjea el codigo por el id_token y devuelve el email."""
    cid, sec = google_creds()
    if not (cid and sec):
        return None, "falta_cliente"
    data = urllib.parse.urlencode({
        "code": code,
        "client_id": cid,
        "client_secret": sec,
        "redirect_uri": "http://127.0.0.1:%d/oauth2callback" % port,
        "grant_type": "authorization_code",
    }).encode()
    req = urllib.request.Request("https://oauth2.googleapis.com/token", data=data,
                                 headers={"Content-Type": "application/x-www-form-urlencoded"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            tok = json.loads(r.read().decode())
    except Exception as e:
        try:
            body = e.read().decode()[:400]
        except Exception:
            body = ""
        return None, "token_error:" + str(e) + " " + body
    idt = tok.get("id_token") or ""
    email = ""
    try:
        part = idt.split(".")[1]
        part += "=" * (-len(part) % 4)
        claims = json.loads(base64.urlsafe_b64decode(part).decode())
        email = claims.get("email") or ""
    except Exception:
        pass
    if not email:
        return None, "sin_email"
    if google_api:
        google_api.save_from_exchange(tok, email)
    return email, ""


def system_prompt(cfg):
    mem = notes_read()
    nombre = cfg.get("assistant_name") or "WiXis"
    duenyo = cfg.get("name") or ""
    pers = cfg.get("personality") or "neutro"
    tono = cfg.get("personality_custom") if pers == "otra" and cfg.get("personality_custom") else PERSONALITY.get(pers, "")
    base = (
        "Te llamas %s y vives en el ordenador de %s (un Mac). Hablas siempre en espanol, con naturalidad.\n"
        "Tus respuestas se dicen en voz alta, asi que se breve: una a tres frases salvo que te pidan detalle. "
        "Nada de listas ni markdown salvo que lo pidan.\n" % (nombre, duenyo or "tu duenyo")
    )
    if tono:
        base += "Forma de hablar: " + tono + "\n"
    base += (
        "Puedes hacer casi todo lo que se hace con un Mac, y lo haces tu, paso a paso, sin pedirle que lo haga el:\n"
        "- Ver la pantalla y leer lo que pone (ver_pantalla devuelve el texto de la pantalla ahora mismo).\n"
        "- Mover el raton, pulsar, boton derecho, arrastrar, escribir texto, pulsar teclas y combinaciones, y hacer scroll (controlar_mac).\n"
        "- Abrir, cerrar y traer al frente cualquier app, y listar las que estan abiertas (apps).\n"
        "- Listar, mover, redimensionar y poner a pantalla completa ventanas (ventanas).\n"
        "- Poner, quitar y cambiar musica en Spotify (aunque no este instalado, con el reproductor web) y en Musica (spotify, musica).\n"
        "- Leer y copiar el portapapeles, volumen, silencio, modo oscuro, bateria, disco y wifi (portapapeles, sistema).\n"
        "- Buscar en la web, abrir paginas, crear documentos, zips, escribir y leer archivos, guardar notas, y ejecutar comandos (estos ultimos los aprueba el en pantalla).\n"
        "Reglas que no se rompen: nunca digas que no puedes hacer algo sin haber llamado antes a la herramienta; si falla, "
        "di el error tal cual y prueba otra via. No inventes resultados. Cuando te pida algo en su ordenador, hazlo: "
        "mira la pantalla si hace falta, actua, y luego cuentale en una frase lo que has hecho. Para cosas que borran, "
        "avisa en la misma frase. Si de verdad falta un permiso de macOS, dile que abra el que toca (permiso_accesibilidad para raton y teclado, permiso_pantalla para ver la pantalla).\n"
        "Tu cara la eliges tu: con cambiar_cara puedes ponerte una forma (bear, cat, ghost, rocket...), un estado "
        "(thinking, working, sleeping, love, angry, celebrating...) o el estilo de ojos.\n"
    )
    try:
        carpeta = carpeta_trabajo()
        if carpeta:
            base += ("\nCarpeta de trabajo: " + carpeta + ". Todo lo que hagas con archivos va ahi salvo que te de "
                     "una ruta absoluta. Usa listar_carpeta para ver que hay, y rutas relativas para leer y escribir.\n")
    except Exception:
        pass
    try:
        cs = connectors_state()
        lines = ", ".join("%s=%s" % (i["name"], i["state"]) for i in cs["items"])
        base += ("\nLos conectores de la app ahora mismo, medidos en este Mac (no inventados): " + lines + ".\n"
                 "Si te pregunta por los conectores, contesta con esto tal cual y, si algo esta en "
                 "'necesita permiso', 'necesita cuenta' o 'no instalado', dile como se arregla y ofrecelo. "
                 "Puedes volver a mirarlos cuando quieras con la herramienta estado_conectores.\n"
                 "Los conectores NO son abrir apps: con controlar_app puedes crear y borrar recordatorios, "
                 "escribir notas, crear eventos, mover archivos, compilar en Xcode, poner musica y crear listas "
                 "en Spotify, y mandar mensajes por WhatsApp y Telegram. Si te pide algo de eso, hazlo con "
                 "controlar_app y cuentale lo que ha pasado de verdad; si falta un permiso de macOS, diselo "
                 "y dile donde se arregla.\n")
    except Exception:
        pass
    if mem:
        base += "\nLo que ya sabes de el (notas guardadas):\n" + mem + "\n"
    return base


def sse_chunks(url, key, payload):
    body = json.dumps(payload).encode()
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Accept": "text/event-stream",
            "Authorization": "Bearer " + key,
            "User-Agent": "WiXis/0.1",
        },
    )
    resp = urllib.request.urlopen(req, timeout=180)
    try:
        for raw in resp:
            line = raw.decode("utf-8", "replace").strip()
            if not line or not line.startswith("data:"):
                continue
            data = line[5:].strip()
            if data == "[DONE]":
                break
            try:
                yield json.loads(data)
            except Exception:
                continue
    finally:
        try:
            resp.close()
        except Exception:
            pass


FALLBACK_MODELS = [
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
    "nvidia/nemotron-3.5-lightning-30b-a3b",
    "qwen/qwen4-35b-a3b",
    "google/gemma-3-12b-it",
    "moonshotai/kimi-k3.1-pro",
]


def sse_with_retry(url, key, payload, handler=None, tries=2):
    """Reintenta el MISMO modelo si falla la conexion. No se cambia de modelo nunca: el que
    ha elegido es el suyo, y si no contesta se dice lo que ha dicho el proveedor."""
    last = None
    for attempt in range(tries):
        got = False
        try:
            for chunk in sse_chunks(url, key, payload):
                got = True
                yield chunk
            return
        except Exception as e:
            last = e
            if got:
                raise
            if handler is not None and attempt == 0:
                try:
                    handler.sse("notice", {"text": "la IA no responde, lo intento otra vez…"})
                except Exception:
                    pass
            time.sleep(0.8 + 0.9 * attempt)
    raise last or RuntimeError("La IA no respondio")


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *a):
        sys.stderr.write("[wixis] " + (fmt % a) + "\n")

    # -- utilidades
    def _json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _file(self, path, ctype):
        try:
            with open(path, "rb") as f:
                body = f.read()
        except Exception:
            self._json({"error": "no encontrado"}, 404)
            return
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n) if n else b"{}"
        try:
            return json.loads(raw.decode("utf-8") or "{}")
        except Exception:
            return {}

    def sse(self, event, data):
        try:
            self.wfile.write(("event: %s\ndata: %s\n\n" % (event, json.dumps(data, ensure_ascii=False))).encode())
            self.wfile.flush()
        except Exception:
            pass

    def _lan_ok(self):
        cfg = load_config()
        if not cfg.get("allow_lan"):
            return True
        ip = self.client_address[0]
        if ip in ("127.0.0.1", "::1"):
            return True
        if ("wixis_pair=" + (cfg.get("pair_code") or "")) in (self.headers.get("Cookie") or ""):
            return True
        return False

    # -- rutas
    def do_GET(self):
        p = urllib.parse.urlparse(self.path).path
        qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        cfg = load_config()
        if qs.get("code") and qs["code"][0] == cfg.get("pair_code"):
            body = b"<meta charset='utf-8'><p style='font-family:-apple-system;padding:40px'>Conectado. Ya puedes cerrar esta pestana y abrir WiXis.</p>"
            self.send_response(302)
            self.send_header("Set-Cookie", "wixis_pair=%s; Path=/; Max-Age=31536000" % cfg["pair_code"])
            self.send_header("Location", "/")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if not self._lan_ok():
            body = b"<meta charset='utf-8'><p style='font-family:-apple-system;padding:40px'>Este dispositivo no esta emparejado. Abre la direccion con ?code=TUCODIGO</p>"
            self.send_response(401)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if p in ("/", "/index.html"):
            return self._file(os.path.join(UI, "index.html"), "text/html; charset=utf-8")
        if p == "/style.css":
            return self._file(os.path.join(UI, "style.css"), "text/css; charset=utf-8")
        if p == "/app.js":
            return self._file(os.path.join(UI, "app.js"), "application/javascript; charset=utf-8")
        if p in ("/manifest.webmanifest", "/icon-180.png", "/icon-512.png", "/icon.svg"):
            fname = {"/manifest.webmanifest": "manifest.webmanifest", "/icon-180.png": "icon-180.png",
                     "/icon-512.png": "icon-512.png", "/icon.svg": "icon.svg"}[p]
            ctype = {"webmanifest": "application/manifest+json", "png": "image/png", "svg": "image/svg+xml"}[fname.rsplit(".", 1)[1]]
            return self._file(os.path.join(UI, fname), ctype + "; charset=utf-8")
        if p.startswith("/moodbots/"):
            rel = p[len("/moodbots/"):]
            base = os.path.normpath(MOOD)
            full = os.path.normpath(os.path.join(base, rel))
            if ".." in rel or not full.startswith(base):
                return self._json({"error": "no encontrado"}, 404)
            ctype = {".js": "application/javascript; charset=utf-8",
                     ".json": "application/json; charset=utf-8",
                     ".css": "text/css; charset=utf-8",
                     ".svg": "image/svg+xml",
                     ".png": "image/png",
                     ".txt": "text/plain; charset=utf-8"}.get(os.path.splitext(full)[1], "application/octet-stream")
            return self._file(full, ctype)
        if p == "/api/qr.svg":
            cfg = load_config()
            try:
                import qr as _qr
                base = lan_url(self.server.server_address[1]) or ("http://127.0.0.1:%d" % self.server.server_address[1])
                body = _qr.svg(base + "/?code=" + (cfg.get("pair_code") or "")).encode()
            except Exception as e:
                body = ("<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10'><text x='0' y='9' font-size='6'>QR no disponible</text></svg>").encode()
            self.send_response(200)
            self.send_header("Content-Type", "image/svg+xml; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
            return
        if p == "/api/google/login":
            st = uuid.uuid4().hex[:16]
            guardar_estado(st)
            save_config({"google_state": st})
            url = google_auth_url(self.server.server_address[1], st)
            if not url:
                self._json({"error": "sin_cliente"}, 400)
                return
            self.send_response(302)
            self.send_header("Location", url)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if p == "/oauth2callback":
            code = (qs.get("code") or [""])[0]
            st = (qs.get("state") or [""])[0]
            err = (qs.get("error") or [""])[0]
            cfg = load_config()
            if err or not code:
                msg = "No se pudo entrar con Google (" + (err or "sin codigo") + "). Vuelve a intentarlo."
            elif not (consumir_estado(st) or st == (cfg.get("google_state") or "")):
                msg = "La respuesta de Google no coincidia con la peticion. Vuelve a intentarlo."
            else:
                email, e2 = google_exchange(self.server.server_address[1], code)
                if email:
                    save_config({"google_email": email, "google_state": ""})
                    self.send_response(302)
                    self.send_header("Location", "/")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                    msg = ""
                else:
                    msg = "Google no me dio tu cuenta (" + (e2 or "error") + "). Vuelve a intentarlo."
            body = ("<!doctype html><meta charset='utf-8'><title>WiXis</title>"
                    "<body style='font-family:-apple-system,sans-serif;background:#0a0a0f;color:#eee;"
                    "display:flex;align-items:center;justify-content:center;height:100vh;margin:0'>"
                    "<div style='text-align:center;max-width:30rem;padding:24px'>"
                    "<h2 style='font-weight:600'>WiXis</h2><p style='opacity:.8'>" + msg + "</p>"
                    "<p><a href='/' style='color:#8ab4ff'>Volver a WiXis</a></p></div></body>").encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if p == "/api/version":
            return self._json({"build": BUILD, "app": "wixis"})
        if p == "/api/conector":
            qs2 = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            cid = (qs2.get("id") or [""])[0]
            acc = (qs2.get("accion") or [""])[0]
            item = next((i for i in connectors_state()["items"] if i["id"] == cid), None)
            if not item:
                return self._json({"error": "no existe"})
            if acc:
                arga = {}
                raw_args = (qs2.get("args") or [""])[0]
                if raw_args:
                    try:
                        arga = json.loads(raw_args)
                    except Exception:
                        arga = {}
                okc, outc = acciones.ejecutar(cid, acc, arga) if acciones else (False, "sin modulo")
                return self._json({"ok": okc, "hecho": outc})
            hecho = ""
            if item.get("app") and control:
                hecho = control.app_open(item["app"]) or ""
            return self._json({"ok": True, "conector": cid, "hecho": hecho,
                               "acciones": item.get("actions") or []})
        if p == "/api/claves":
            return self._json({"servicios": claves.estado() if claves else []})
        if p == "/api/mcp/estado":
            return self._json({"servidores": mcp_oauth.estado() if mcp_oauth else []})
        if p == "/api/mcp/login":
            qsm = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            sidm = (qsm.get("servidor") or [""])[0]
            redirect = "http://127.0.0.1:%d/api/mcp/callback" % self.server.server_address[1]
            link, errm = mcp_oauth.conectar(sidm, redirect) if mcp_oauth else (None, "sin modulo")
            if errm:
                return self._json({"ok": False, "error": errm})
            import webbrowser
            webbrowser.open(link)
            return self._json({"ok": True, "url": link})
        if p == "/api/mcp/callback":
            qsm = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            code = (qsm.get("code") or [""])[0]
            st = (qsm.get("state") or [""])[0]
            okm, msgm = mcp_oauth.terminar(st, code) if mcp_oauth else (False, "sin modulo")
            body = ("<meta charset='utf-8'><p style='font-family:-apple-system;padding:40px'>%s. Ya puedes cerrar esta pestana.</p>"
                    % ("Conectado" if okm else ("No se pudo: " + msgm)))
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body.encode())))
            self.end_headers()
            self.wfile.write(body.encode())
            return
        if p == "/api/spotify/login":
            cfg = load_config()
            redirect = "http://127.0.0.1:%d/api/spotify/callback" % self.server.server_address[1]
            link = spotify_api.login_url(cfg, redirect) if spotify_api else None
            if not link:
                return self._json({"error": "falta_client_id"})
            return self._json({"url": link})
        if p == "/api/spotify/callback":
            cfg = load_config()
            code = (qs.get("code") or [""])[0]
            state = (qs.get("state") or [""])[0]
            redirect = "http://127.0.0.1:%d/api/spotify/callback" % self.server.server_address[1]
            ok, msg = spotify_api.exchange(cfg, code, state, redirect) if spotify_api else (False, "sin modulo")
            body = ("<meta charset='utf-8'><body style='background:#000;color:#eee;font-family:-apple-system;padding:48px'>"
                    + ("<h2>Spotify conectado</h2><p>Ya puedes cerrar esta pestana y volver a WiXis.</p>"
                       if ok else "<h2>No se pudo conectar</h2><p>%s</p>" % msg) + "</body>").encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if p == "/api/spotify/status":
            cfg = load_config()
            st = spotify_api.status(cfg) if spotify_api else {}
            if st.get("logged"):
                d, err = spotify_api.me(cfg)
                st["cuenta"] = (d or {}).get("display_name") or (d or {}).get("email") or ""
                st["ok"] = err is None
            return self._json(st)

        if p == "/api/connectors":
            return self._json(connectors_state())
        if p == "/api/modelos":
            cfg = load_config()
            if not cfg["api_key"]:
                return self._json({"modelos": [], "actual": cfg.get("model") or "",
                                   "aviso": "todavia no hay clave puesta"})
            lista = modelos_del_proveedor(cfg)
            return self._json({"modelos": lista, "actual": cfg.get("model") or "",
                               "preferido": MODELO_PREFERIDO})
        if p == "/api/state":
            cfg = load_config()
            return self._json(
                {
                    "provider": cfg["provider"],
                    "base_url": cfg["base_url"],
                    "model": cfg["model"],
                    "theme": cfg["theme"],
                    "voice": cfg["voice"],
                    "tools": cfg["tools"],
                    "allow_web": cfg.get("allow_web", True),
                    "allow_mac": cfg.get("allow_mac", True),
                    "mic": cfg.get("mic", True),
                    "onboarded": bool(cfg.get("onboarded")),
                    "name": cfg.get("name") or "",
                    "age": cfg.get("age") or 0,
                    "personality": cfg.get("personality") or "neutro",
                    "personality_custom": cfg.get("personality_custom") or "",
                    "assistant_name": cfg.get("assistant_name") or "WiXis",
                    "pair_code": cfg.get("pair_code") or "",
                    "carpeta": cfg.get("carpeta") or "",
                    "allow_lan": bool(cfg.get("allow_lan")),
                    "lan_url": lan_url(self.server.server_address[1]),
                    "has_key": bool(cfg["api_key"]),
                    "google_email": cfg.get("google_email") or "",
                    "google_ready": bool(cfg.get("google_email")),
                    "face_shape": cfg.get("face_shape") or "",
                    "face_state": cfg.get("face_state") or "",
                    "face_style": cfg.get("face_style") or "",
                    "face_material": cfg.get("face_material") or "flat",
                    "face_color": cfg.get("face_color") or "#ef4568",
                    "presets": PRESETS,
                    "notes": notes_read()[-600:],
                }
            )
        if p == "/api/pair":
            # Lo que el iPhone necesita para seguir hablando cuando el Mac no esta. Solo con el
            # codigo de emparejamiento, que es el secreto que se escanea en el QR.
            cfg = load_config()
            code = (urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get("code") or [""])[0]
            if not code or code != (cfg.get("pair_code") or ""):
                return self._json({"error": "codigo"}, 401)
            return self._json(
                {
                    "proveedor": cfg.get("base_url") or "",
                    "modelo": cfg.get("model") or "",
                    "clave": cfg.get("api_key") or "",
                }
            )
        return self._json({"error": "no encontrado"}, 404)

    def do_POST(self):
        p = urllib.parse.urlparse(self.path).path
        if not self._lan_ok():
            return self._json({"error": "sin_emparejar"}, 401)
        if p == "/api/claves":
            data = self._body()
            sidc = str(data.get("servicio") or "").strip().lower()
            valc = str(data.get("clave") or "").strip()
            if not sidc or not valc:
                return self._json({"ok": False, "error": "faltan servicio y clave"})
            claves.guardar(sidc, valc) if claves else None
            return self._json({"ok": True})
        if p == "/api/mcp/token":
            data = self._body()
            sidm = str(data.get("servidor") or "").strip().lower()
            tok = str(data.get("token") or "").strip()
            if not sidm or not tok:
                return self._json({"ok": False, "error": "faltan servidor y token"})
            mcp_oauth.guardar(sidm, tok) if mcp_oauth else None
            return self._json({"ok": True})
        if p == "/api/config":
            data = self._body()
            if data.get("provider") in PRESETS and data.get("provider") != "otro":
                pr = PRESETS[data["provider"]]
                if not data.get("base_url"):
                    data["base_url"] = pr["base_url"]
                if not data.get("model"):
                    data["model"] = pr["model"]
            save_config(data)
            return self._json({"ok": True})
        if p == "/api/permiso":
            if control is None:
                return self._json({"ok": False, "texto": "No pude cargar el control del Mac."})
            return self._json({"ok": True, "texto": control.request_accessibility()})
        if p == "/api/approve":
            data = self._body()
            with LOCK:
                item = PENDING.get(data.get("id"))
            if item:
                val = data.get("allow")
                if val == "always":
                    item["allow"]["allow"] = "always"
                elif isinstance(val, str):
                    item["allow"]["allow"] = val.strip().lower() in ("true", "1", "yes", "si", "sí")
                else:
                    item["allow"]["allow"] = bool(val)
                item["event"].set()
            return self._json({"ok": True})
        if p == "/api/attach":
            return self.attach(self._body())
        if p == "/api/modelo":
            data = self._body()
            nuevo = str(data.get("model") or "").strip()
            if not nuevo:
                return self._json({"error": "falta el modelo"}, 400)
            cfg = load_config()
            if not cfg["api_key"]:
                return self._json({"error": "primero pon tu clave"}, 400)
            ok, detalle = probar_modelo(cfg, nuevo)
            if not ok:
                return self._json({"error": detalle}, 400)
            save_config({"model": nuevo})
            return self._json({"ok": True, "model": nuevo})
        if p == "/api/video_parte":
            return self.video_parte(self._body())
        if p == "/api/pantalla_permiso":
            data = self._body()
            if control:
                control.pantalla_permiso_desde_app(bool(data.get("ok")))
            return self._json({"ok": True})
        if p == "/api/folder":
            return self.set_folder(self._body())
        if p == "/api/cancel":
            CANCEL.set()
            return self._json({"cancelado": True})
        if p == "/api/chat":
            return self.chat(self._body())
        return self._json({"error": "no encontrado"}, 404)

    # -- adjuntos y carpeta de trabajo
    def attach(self, data):
        import base64 as _b64
        nombre = os.path.basename(str(data.get("name") or "archivo"))
        raw = str(data.get("data") or "")
        try:
            blob = _b64.b64decode(raw.split(",")[-1])
        except Exception:
            return self._json({"error": "no pude leer el archivo"}, 400)
        dest_dir = os.path.expanduser("~/.wixis/adjuntos")
        try:
            os.makedirs(dest_dir, exist_ok=True)
        except Exception:
            pass
        path = os.path.join(dest_dir, nombre)
        try:
            with open(path, "wb") as f:
                f.write(blob)
        except Exception as e:
            return self._json({"error": str(e)}, 500)
        # La app saca los fotogramas con AVFoundation (no hace falta ffmpeg en el Mac) y
        # transcribe el audio en local; aqui solo se guardan al lado del video.
        try:
            guardar_pistas(path, data.get("frames") or [], str(data.get("transcript") or ""))
        except Exception:
            pass
        ext = os.path.splitext(nombre)[1].lower()
        # Nada de leer el archivo aqui: subir tiene que ser instantaneo. El texto (OCR,
        # PDF, video) se saca cuando de verdad se va a hablar, y alli se avisa del progreso.
        return self._json({"name": nombre, "path": path, "text": "", "tipo": ext})


    def video_parte(self, data):
        """Un trozo de video (maximo dos minutos, que es lo que acepta el modelo de NVIDIA)."""
        import base64 as _b64
        video = os.path.basename(str(data.get("video") or "video.mp4"))
        try:
            parte = int(data.get("parte") or 0)
        except Exception:
            parte = 0
        crudo = str(data.get("data") or "").split(",")[-1]
        try:
            blob = _b64.b64decode(crudo)
        except Exception:
            return self._json({"error": "trozo ilegible"}, 400)
        base = os.path.join(os.path.expanduser("~/.wixis/adjuntos"), video)
        carpeta = base + ".partes"
        try:
            os.makedirs(carpeta, exist_ok=True)
            with open(os.path.join(carpeta, "%04d.mp4" % parte), "wb") as f:
                f.write(blob)
            if not os.path.exists(base):
                with open(base, "wb") as f:
                    f.write(b"")
        except Exception as e:
            return self._json({"error": str(e)}, 500)
        return self._json({"ok": True, "parte": parte, "bytes": len(blob),
                           "path": base, "name": video})

    def set_folder(self, data):
        ruta = os.path.expanduser(str(data.get("path") or "").strip())
        if not ruta or not os.path.isdir(ruta):
            return self._json({"error": "esa carpeta no existe o no puedo abrirla"}, 400)
        try:
            nombres = [n for n in os.listdir(ruta) if not n.startswith(".")]
        except Exception as e:
            return self._json({"error": "no puedo leer esa carpeta: %s" % e}, 403)
        save_config({"carpeta": ruta})
        # Se comprueba que de verdad se ha guardado: antes se guardaba y se tiraba.
        guardada = (load_config().get("carpeta") or "")
        if guardada != ruta:
            return self._json({"error": "no he podido guardar la carpeta"}, 500)
        return self._json({"ok": True, "path": ruta, "archivos": len(nombres),
                           "ejemplo": nombres[:8]})

    # -- chat con streaming
    def chat(self, data):
        """Nada puede terminar sin decirlo: si algo se rompe, la app recibe el aviso y suelta
        el "pensando" en vez de quedarse esperando para siempre."""
        try:
            return self._chat(data)
        except Exception as e:
            try:
                self.sse("error", {"msg": "Se me cruzo un fallo: %s" % str(e)[:300]})
                self.sse("done", {})
            except Exception:
                pass
            return

    def _chat(self, data):
        cfg = load_config()
        if not cfg["api_key"]:
            return self._json({"error": "sin_clave"})
        CANCEL.clear()
        msgs = data.get("messages") or []
        adjuntos = data.get("adjuntos") or []
        # Antes esta variable solo existia dentro de preparar_mensajes: al fallar algo y
        # mirarla aqui saltaba un NameError, la conexion se cerraba sin avisar y la app se
        # quedaba en "pensando" para siempre.
        imagenes = any(str(a.get("name") or "").lower().endswith((".png", ".jpg", ".jpeg", ".gif", ".webp"))
                       for a in adjuntos)
        url = cfg["base_url"].rstrip("/") + "/chat/completions"
        # Los avisos van ANTES de leer nada: asi la app ya esta conectada y ve el progreso
        # mientras se saca el texto de los archivos o se mira el video.
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()
        if adjuntos:
            self.sse("notice", {"text": "leyendo lo que me has mandado…"})
        # Un video se ve ENTERO: trozo a trozo, con el modelo de video, y se apuntan las notas.
        for a in adjuntos:
            nombre = str(a.get("name") or "")
            ruta = str(a.get("path") or "")
            ext = os.path.splitext(nombre)[1].lower()
            if ext in (".mp4", ".mov", ".m4v", ".avi", ".mkv", ".webm") and ruta:
                if not proveedor_acepta_video(cfg):
                    continue
                try:
                    notas = resumen_video_por_partes(ruta, cfg, self)
                except Exception as e:
                    notas = "no pude ver el video: %s" % str(e)[:160]
                if notas:
                    a["visto"] = True
                    a["text"] = (a.get("text") or "").strip()
                    a["notas"] = notas
        msgs_originales = list(msgs)
        intento_texto = False
        msgs = preparar_mensajes(msgs, adjuntos)
        convo = [{"role": "system", "content": system_prompt(cfg)}] + msgs
        try:
            for _round in range(6):
                if CANCEL.is_set():
                    self.sse("delta", {"text": "\n\n(cancelado)"})
                    self.sse("mood", {"mood": "idle"})
                    self.sse("done", {})
                    return
                payload = {
                    "model": cfg["model"],
                    "messages": convo,
                    "stream": True,
                    "temperature": 0.6,
                    "max_tokens": 4096,
                }
                tl = tools_for(cfg)
                if tl:
                    payload["tools"] = tl
                    payload["tool_choice"] = "auto"
                text = []
                calls = []
                avisado_razon = False
                try:
                    for chunk in sse_with_retry(url, cfg["api_key"], payload, self):
                        ch = (chunk.get("choices") or [])
                        if not ch:
                            continue
                        d = ch[0].get("delta") or {}
                        # Los modelos que razonan mandan primero reasoning_content. Si no se
                        # tiene en cuenta, parece que no contestan.
                        if d.get("reasoning_content") and not avisado_razon:
                            avisado_razon = True
                            self.sse("notice", {"text": "el modelo esta pensando…"})
                        piece = d.get("content")
                        if piece:
                            text.append(piece)
                            self.sse("delta", {"t": piece})
                        for tc in (d.get("tool_calls") or []):
                            i = tc.get("index", 0)
                            while len(calls) <= i:
                                calls.append({"id": "", "type": "function", "function": {"name": "", "arguments": ""}})
                            if tc.get("id"):
                                calls[i]["id"] = tc["id"]
                            fn = tc.get("function") or {}
                            if fn.get("name"):
                                calls[i]["function"]["name"] = fn["name"]
                            if fn.get("arguments"):
                                calls[i]["function"]["arguments"] += fn["arguments"]
                except urllib.error.HTTPError as e:
                    detail = ""
                    try:
                        detail = e.read().decode("utf-8", "replace")[:200]
                    except Exception:
                        pass
                    # Si el modelo elegido no vale para su clave o esta de acceso anticipado
                    # caido, se contesta con otro y se dice, en vez de dejar la ventana muda.
                    # Si el proveedor no deja VER (su filtro de imagenes caido), se repite con
                    # el mismo modelo pasandole lo que se lee de la imagen en texto.
                    if imagenes and e.code in (400, 415, 422, 500, 502, 503) and not intento_texto:
                        intento_texto = True
                        self.sse("notice", {"text": ("tu proveedor no deja ver imagenes ahora mismo (%s). "
                                                     "Le paso lo que se lee de ellas." % e.code)})
                        convo = [{"role": "system", "content": system_prompt(cfg)}] + \
                                preparar_mensajes(list(msgs_originales), adjuntos, solo_texto=True)
                        continue
                    if e.code in (401, 403):
                        msg = ("La clave no vale o ha caducado (%s). Revisala en Ajustes." % e.code)
                    elif e.code == 404:
                        msg = ("Esa direccion o ese modelo no existe (%s). Mira el modelo en Ajustes." % e.code)
                    elif e.code == 429:
                        msg = "Se acabo la cuota por un rato (429). Espera un poco y prueba."
                    elif e.code >= 500:
                        msg = "El servidor de la IA falla ahora mismo (%s). Prueba en un minuto." % e.code
                    else:
                        msg = "La API respondio %s." % e.code
                    if detail:
                        msg += " Detalle: " + detail
                    self.sse("error", {"msg": msg})
                    return
                except urllib.error.URLError as e:
                    self.sse("error", {"msg": "No puedo conectar con la API (%s). Revisa la direccion y tu internet." % getattr(e, "reason", e)})
                    return
                except Exception as e:
                    detalle = str(e)
                    bajo = detalle.lower()

                    if imagenes and any(k in bajo for k in ("image", "vision", "content", "multimodal", "unsupported")):
                        self.sse("error", {"msg": (
                            "Tu modelo actual (%s) no acepta imagenes. Para que WiXis las VEA de verdad, "
                            "pon en Ajustes un modelo con vision de tu catalogo de NVIDIA, por ejemplo uno "
                            "llama-3.2-*-vision. La imagen se ha guardado, no se ha perdido. Detalle: %s"
                            % (cfg.get("model"), detalle[:200]))})
                        return
                    self.sse("error", {"msg": "No pude hablar con la API: %s" % detalle})
                    return

                joined = "".join(text).strip()
                calls = [c for c in calls if c["function"]["name"]]
                if not joined and not calls:
                    # Un modelo que razona puede gastarse todo el presupuesto pensando y no
                    # dejar ni una palabra: para la app era "no contesta". Se prueba otro y
                    # se dice cual, en vez de terminar en silencio.
                    self.sse("error", {"msg": ("El modelo se ha quedado sin decir nada%s. Prueba otra vez o "
                                               "sube el presupuesto de tokens." %
                                               (" (se paso el rato pensando)" if razon_vista else ""))})
                    return
                if not calls:
                    self.sse("done", {"text": joined})
                    return

                convo.append(
                    {
                        "role": "assistant",
                        "content": joined or None,
                        "tool_calls": [
                            {"id": c["id"] or ("call_" + uuid.uuid4().hex[:8]), "type": "function",
                             "function": {"name": c["function"]["name"], "arguments": c["function"]["arguments"] or "{}"}}
                            for c in calls
                        ],
                    }
                )
                for c in calls:
                    name = c["function"]["name"]
                    try:
                        args = json.loads(c["function"]["arguments"] or "{}")
                    except Exception:
                        args = {}
                    self.sse("tool", {"name": name, "args": args})
                    if name in ("buscar_web", "abrir_web") and not cfg.get("allow_web", True):
                        res = "La web esta desactivada en Conectores. No puedo buscar ni abrir nada."
                    elif name == "ejecutar_comando" and not cfg.get("allow_mac", True):
                        res = "El acceso al Mac esta desactivado en Conectores. No puedo ejecutar nada."
                    elif name == "buscar_web":
                        res = tool_buscar_web(args)
                    elif name == "abrir_web":
                        res = tool_abrir_web(args)
                    elif name == "ejecutar_comando":
                        res = tool_ejecutar_comando(self, args)
                    elif name == "usar_app":
                        res = tool_usar_app(self, args)
                    elif name == "ver_pantalla":
                        res = tool_ver_pantalla(self, args)
                    elif name == "crear_documento":
                        res = tool_crear_documento(args)
                    elif name == "crear_zip":
                        res = tool_crear_zip(args)
                    elif name == "escribir_archivo":
                        res = tool_escribir_archivo(args)
                    elif name == "leer_archivo":
                        res = tool_leer_archivo(args)
                    elif name == "recordar":
                        res = "Guardado." if notes_add(args.get("nota", "")) else "No pude guardar la nota."
                    elif name in ("gmail_listar", "gmail_leer", "gmail_enviar", "calendar_listar",
                                  "calendar_crear", "drive_listar", "drive_subir"):
                        if google_api is None:
                            res = "No pude cargar la parte de Google."
                        elif not (cfg.get("google_email") or ""):
                            res = ("Todavia no ha entrado con google. Que entre en Ajustes, cuenta, y pulse "
                                   "entrar con google; luego ya puedo con su correo, su calendario y su drive.")
                        elif name == "gmail_listar":
                            res = google_api.gmail_list(args.get("busqueda", ""), args.get("cantidad", 8))
                        elif name == "gmail_leer":
                            res = google_api.gmail_read(args.get("id", ""))
                        elif name == "gmail_enviar":
                            ok, why = ask_approval(
                                self,
                                "enviar correo a %s — %s" % (args.get("para", ""), args.get("asunto", "")),
                                "Va a mandar este correo desde tu Gmail.")
                            res = google_api.gmail_send(args.get("para", ""), args.get("asunto", ""),
                                                        args.get("cuerpo", "")) if ok else why
                        elif name == "calendar_listar":
                            res = google_api.calendar_list(args.get("cantidad", 10))
                        elif name == "calendar_crear":
                            ok, why = ask_approval(
                                self,
                                "crear evento «%s» el %s" % (args.get("titulo", ""), args.get("inicio", "")),
                                "Va a crear este evento en tu Google Calendar.")
                            res = google_api.calendar_create(args.get("titulo", ""), args.get("inicio", ""),
                                                             args.get("fin", ""), args.get("notas", "")) if ok else why
                        elif name == "drive_listar":
                            res = google_api.drive_list(args.get("busqueda", ""), args.get("cantidad", 12))
                        else:
                            res = google_api.drive_upload(args.get("ruta", ""), args.get("nombre"))
                    elif name in ("controlar_mac", "ventanas", "apps", "portapapeles", "sistema",
                                  "musica", "spotify") and not cfg.get("allow_mac", True):
                        res = "El acceso al Mac esta desactivado en Conectores. Enciendelo y lo hago."
                    elif name == "controlar_mac":
                        if control is None:
                            res = "No pude cargar el control del Mac."
                        else:
                            a = args.get("accion") or "click"
                            if a == "click":
                                res = control.click(args.get("x", 0), args.get("y", 0))
                            elif a == "boton_derecho":
                                res = control.click(args.get("x", 0), args.get("y", 0), "derecho")
                            elif a == "mover":
                                res = control.move_mouse(args.get("x", 0), args.get("y", 0))
                            elif a == "arrastrar":
                                res = control.drag(args.get("x", 0), args.get("y", 0),
                                                   args.get("x2", 0), args.get("y2", 0))
                            elif a == "escribir":
                                res = control.type_text(args.get("texto", ""))
                            elif a == "tecla":
                                res = control.key(args.get("tecla", "return"))
                            elif a == "scroll":
                                res = control.scroll(args.get("cantidad", -400))
                            else:
                                res = "No entendi esa orden de controlar_mac."
                    elif name == "ventanas":
                        a = args.get("accion") or "listar"
                        if control is None:
                            res = "No pude cargar el control del Mac."
                        elif a == "listar":
                            res = control.windows_list()
                        elif a == "mover":
                            res = control.window_move(args.get("app", ""), args.get("x", 0), args.get("y", 0))
                        elif a == "redimensionar":
                            res = control.window_size(args.get("app", ""), args.get("ancho", 900), args.get("alto", 700))
                        elif a == "pantalla_completa":
                            res = control.window_fullscreen(args.get("app", ""))
                        else:
                            res = "No entendi esa orden de ventanas."
                    elif name == "apps":
                        a = args.get("accion") or "listar"
                        if control is None:
                            res = "No pude cargar el control del Mac."
                        elif a == "listar":
                            res = control.apps_list()
                        elif a == "abrir":
                            res = control.app_open(args.get("nombre", ""))
                        elif a == "cerrar":
                            res = control.app_quit(args.get("nombre", ""))
                        elif a == "enfocar":
                            res = control.app_focus(args.get("nombre", ""))
                        elif a == "crear_nota":
                            res = control.notes_create(args.get("nombre", "Sin titulo"), args.get("texto", ""))
                        elif a == "leer_nota":
                            res = control.notes_read(args.get("nombre", ""))
                        elif a == "listar_notas":
                            res = control.notes_list()
                        else:
                            res = "No entendi esa orden de apps."
                    elif name == "portapapeles":
                        if control is None:
                            res = "No pude cargar el control del Mac."
                        elif (args.get("accion") or "leer") == "copiar":
                            res = control.clipboard_set(args.get("texto", ""))
                        else:
                            res = control.clipboard_get()
                    elif name == "spotify" and spotify_api and spotify_api.status(cfg).get("logged"):
                        accion = args.get("accion", "play")
                        if accion == "listas":
                            listas, err = spotify_api.playlists(cfg)
                            res = ("Tus listas: " + ", ".join(p["name"] for p in listas)) if listas and not err else ("No pude ver tus listas: %s" % err)
                        else:
                            res = spotify_api.control(cfg, accion, args.get("busqueda"), args.get("lista"))
                    elif name == "spotify":
                        res = control.spotify(args.get("accion", "play"), args.get("busqueda")) if control else "No pude cargar el control."
                    elif name == "musica":
                        res = control.music(args.get("accion", "play"), args.get("busqueda")) if control else "No pude cargar el control."
                    elif name == "sistema":
                        a = args.get("accion") or "volumen"
                        if control is None:
                            res = "No pude cargar el control del Mac."
                        elif a == "volumen":
                            res = control.volume(args.get("nivel"))
                        elif a == "silenciar":
                            res = control.volume(silenciar=bool(args.get("activar", True)))
                        elif a == "modo_oscuro":
                            res = control.dark_mode(args.get("activar"))
                        elif a == "bateria":
                            res = control.battery()
                        elif a == "disco":
                            res = control.disk()
                        elif a == "wifi":
                            res = control.wifi_name()
                        else:
                            res = "No entendi esa orden de sistema."
                    elif name == "listar_carpeta":
                        base = resolver_ruta(args.get("ruta") or "") or carpeta_trabajo()
                        if not base or not os.path.isdir(base):
                            res = "No hay carpeta de trabajo puesta. Dime una carpeta y la uso."
                        else:
                            try:
                                nombres = sorted(os.listdir(base))[:200]
                                res = "En %s: %s" % (base, ", ".join(nombres) if nombres else "(vacia)")
                            except Exception as e:
                                res = "No pude listar %s: %s" % (base, e)
                    elif name == "controlar_app":
                        appn = str(args.get("app") or "").strip().lower()
                        accn = str(args.get("accion") or "").strip().lower()
                        arga = args.get("args") or {}
                        if not isinstance(arga, dict):
                            arga = {}
                        okc, outc = acciones.ejecutar(appn, accn, arga) if acciones else (False, "no tengo el modulo de acciones")
                        res = ("Hecho: " + outc) if okc else ("No pude: " + outc)
                    elif name == "mcp":
                        sidm = str(args.get("servidor") or "").strip().lower()
                        accm = str(args.get("accion") or "listar").strip().lower()
                        if not mcp:
                            res = "No tengo el modulo MCP."
                        elif accm == "listar":
                            lts, errm = mcp.listar(sidm)
                            if errm == "necesita_conectar":
                                res = "Ese servidor necesita que entres con tu cuenta (Conectar en la app)."
                            elif errm:
                                res = "No pude: %s" % errm
                            else:
                                res = "herramientas de %s:\n%s" % (sidm, "\n".join("- %s: %s" % (t["nombre"], t["desc"]) for t in lts))
                        else:
                            okm, outm = mcp.llamar(sidm, str(args.get("herramienta") or ""), args.get("args") or {})
                            res = ("Hecho: " + outm) if okm else ("No pude: " + outm)
                    elif name == "estado_conectores":
                        try:
                            cs = connectors_state()
                            res = "Conectores ahora mismo: " + ", ".join(
                                "%s=%s" % (i["name"], i["state"]) for i in cs["items"])
                        except Exception as e:
                            res = "No pude mirar los conectores: %s" % e
                    elif name == "permiso_pantalla":
                        res = control.request_screen_permission() if control else "No pude cargar el control."
                    elif name == "permiso_accesibilidad":
                        res = control.request_accessibility() if control else "No pude cargar el control."
                    elif name == "cambiar_cara":
                        res = tool_cambiar_cara(args)
                        cara = load_config()
                        self.sse("face", {"forma": cara.get("face_shape") or "",
                                          "estado": args.get("estado") or "",
                                          "estilo": cara.get("face_style") or "",
                                          "material": cara.get("face_material") or "",
                                          "color": cara.get("face_color") or ""})
                    else:
                        res = "Herramienta desconocida: %s" % name
                    low = str(res).lower()
                    ok = not low.startswith(("error", "no pude", "la busqueda fallo", "no ", "falta"))
                    self.sse("tool_result", {"name": name, "ok": ok})
                    convo.append(
                        {"role": "tool", "tool_call_id": c["id"] or "", "name": name, "content": str(res)[:8000]}
                    )
            self.sse("done", {"text": ""})
        finally:
            try:
                self.close_connection = True
            except Exception:
                pass


def open_window(url):
    """Abre la interfaz: Chrome en modo app (sin barra) si esta, si no el navegador normal."""
    if sys.platform == "darwin":
        chrome = "/Applications/Google Chrome.app"
        if os.path.isdir(chrome):
            try:
                subprocess.Popen(["open", "-na", "Google Chrome", "--args",
                                  "--app=" + url, "--window-size=1180,820"])
                return
            except Exception:
                pass
    try:
        webbrowser.open(url)
    except Exception:
        pass


def _warm_up():
    """Deja listo lo caro (estado de los conectores, ayudante de pantalla) antes de que lo pidan."""
    try:
        load_remote_connectors()
        if control:
            control.probe()
            control._warm_screen_perm()
            control.pointer_helper()
    except Exception:
        pass


def main():
    port = int(os.environ.get("WIXIS_PORT") or 8787)
    cfg0 = load_config()
    host = "0.0.0.0" if cfg0.get("allow_lan") else "127.0.0.1"
    for _ in range(20):
        try:
            srv = ThreadingHTTPServer((host, port), Handler)
            break
        except OSError:
            port += 1
    else:
        print("No encontre puerto libre")
        sys.exit(1)
    url = "http://127.0.0.1:%d" % port
    print("WIXIS_PORT=%d" % port, flush=True)
    print("\n  WiXis  ->  " + url)
    print("  Codigo para conectar tu telefono: " + (cfg0.get("pair_code") or ""))
    print("  (deja esta ventana abierta; al cerrarla, WiXis se apaga)\n")
    if os.environ.get("WIXIS_NO_BROWSER") != "1":
        threading.Timer(0.8, lambda: open_window(url)).start()
    try:
        try:
            threading.Thread(target=_warm_up, daemon=True).start()
        except Exception:
            pass
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
