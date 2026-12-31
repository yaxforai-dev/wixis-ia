#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Control real del Mac para WiXis: raton, teclado, ventanas, apps, pantalla y OCR.

Todo con lo que ya trae macOS: osascript (System Events), screencapture, Vision y
un par de ayudantes en Swift que se compilan una vez y se quedan en ~/.wixis/bin.
Solo libreria estandar.
"""

import json
import os
import shutil
import subprocess
import tempfile
import time
import threading

HOME = os.environ.get("WIXIS_HOME") or os.path.join(os.path.expanduser("~"), ".wixis")
BIN = os.path.join(HOME, "bin")
CAPTURAS = os.path.join(HOME, "capturas")

INPUT_SWIFT = r'''
import Foundation
import CoreGraphics

func post(_ e: CGEvent?) { e?.post(tap: .cghidEventTap) }

func point(_ x: Double, _ y: Double) -> CGPoint { CGPoint(x: x, y: y) }

let a = CommandLine.arguments
guard a.count >= 2 else { print("uso: wxinput <click|rightclick|move|drag|type|key|scroll> ..."); exit(2) }
let cmd = a[1]

switch cmd {
case "move", "click", "rightclick":
    guard a.count >= 4, let x = Double(a[2]), let y = Double(a[3]) else { print("faltan coordenadas"); exit(2) }
    let p = point(x, y)
    post(CGEvent(mouseEventSource: nil, mouseType: .mouseMoved, mouseCursorPosition: p, mouseButton: .left))
    if cmd != "move" {
        let right = cmd == "rightclick"
        let down: CGEventType = right ? .rightMouseDown : .leftMouseDown
        let up: CGEventType = right ? .rightMouseUp : .leftMouseUp
        let button: CGMouseButton = right ? .right : .left
        usleep(60000)
        post(CGEvent(mouseEventSource: nil, mouseType: down, mouseCursorPosition: p, mouseButton: button))
        usleep(40000)
        post(CGEvent(mouseEventSource: nil, mouseType: up, mouseCursorPosition: p, mouseButton: button))
    }
    print("ok")
case "drag":
    guard a.count >= 6, let x1 = Double(a[2]), let y1 = Double(a[3]),
          let x2 = Double(a[4]), let y2 = Double(a[5]) else { print("faltan coordenadas"); exit(2) }
    let from = point(x1, y1), to = point(x2, y2)
    post(CGEvent(mouseEventSource: nil, mouseType: .mouseMoved, mouseCursorPosition: from, mouseButton: .left))
    usleep(80000)
    post(CGEvent(mouseEventSource: nil, mouseType: .leftMouseDown, mouseCursorPosition: from, mouseButton: .left))
    usleep(80000)
    let steps = 18
    for i in 1...steps {
        let t = Double(i) / Double(steps)
        let p = point(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)
        post(CGEvent(mouseEventSource: nil, mouseType: .leftMouseDragged, mouseCursorPosition: p, mouseButton: .left))
        usleep(12000)
    }
    post(CGEvent(mouseEventSource: nil, mouseType: .leftMouseUp, mouseCursorPosition: to, mouseButton: .left))
    print("ok")
case "type":
    let text = a.dropFirst(2).joined(separator: " ")
    for ch in text.unicodeScalars {
        var unit = UniChar(ch.value)
        let down = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: true)
        down?.keyboardSetUnicodeString(stringLength: 1, unicodeString: &unit)
        post(down)
        let up = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: false)
        up?.keyboardSetUnicodeString(stringLength: 1, unicodeString: &unit)
        post(up)
        usleep(9000)
    }
    print("ok")
case "key":
    guard a.count >= 3 else { print("falta la tecla"); exit(2) }
    let codes: [String: CGKeyCode] = [
        "return": 36, "enter": 36, "tab": 48, "space": 49, "escape": 53, "esc": 53,
        "delete": 51, "backspace": 51, "up": 126, "down": 125, "left": 123, "right": 124,
        "home": 115, "end": 119, "pageup": 116, "pagedown": 121,
        "f1": 122, "f2": 120, "f3": 99, "f4": 118, "f5": 96, "f6": 97
    ]
    let parts = a[2].lowercased().split(separator: "+").map(String.init)
    var flags: CGEventFlags = []
    var code: CGKeyCode? = nil
    for part in parts {
        switch part {
        case "cmd", "command": flags.insert(.maskCommand)
        case "shift": flags.insert(.maskShift)
        case "alt", "option": flags.insert(.maskAlternate)
        case "ctrl", "control": flags.insert(.maskControl)
        default:
            if let c = codes[part] { code = c }
            else if part.count == 1, let ch = part.unicodeScalars.first {
                code = CGKeyCode(ch.value) // aproximado; para letras sueltas mejor escribir texto
            }
        }
    }
    guard let finalCode = code else { print("tecla no reconocida"); exit(2) }
    let down = CGEvent(keyboardEventSource: nil, virtualKey: finalCode, keyDown: true)
    down?.flags = flags
    post(down)
    usleep(30000)
    let up = CGEvent(keyboardEventSource: nil, virtualKey: finalCode, keyDown: false)
    up?.flags = flags
    post(up)
    print("ok")
case "scroll":
    guard a.count >= 3, let dy = Int32(a[2]) else { print("falta la cantidad"); exit(2) }
    post(CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 1, wheel1: dy, wheel2: 0, wheel3: 0))
    print("ok")
default:
    print("orden desconocida: \(cmd)")
    exit(2)
}
'''

OCR_SWIFT = r'''
import Foundation
import Vision
import AppKit

let args = CommandLine.arguments
guard args.count > 1 else { print(""); exit(2) }
guard let img = NSImage(contentsOfFile: args[1]),
      let tiff = img.tiffRepresentation,
      let rep = NSBitmapImageRep(data: tiff),
      let cg = rep.cgImage else { print(""); exit(1) }
let req = VNRecognizeTextRequest()
req.recognitionLevel = .accurate
req.usesLanguageCorrection = true
req.recognitionLanguages = ["es-ES", "en-US"]
let handler = VNImageRequestHandler(cgImage: cg, options: [:])
try? handler.perform([req])
var lines: [String] = []
if let obs = req.results {
    for o in obs {
        if let c = o.topCandidates(1).first { lines.append(c.string) }
    }
}
print(lines.joined(separator: "\n"))
'''


# ------------------------------------------------------------------ base

def _run(cmd, timeout=25, env=None):
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, env=env)
        return p.returncode, (p.stdout or "").strip(), (p.stderr or "").strip()
    except subprocess.TimeoutExpired:
        return 124, "", "se ha quedado colgado"
    except FileNotFoundError as e:
        return 127, "", "no encuentro %s" % e.filename
    except Exception as e:
        return 1, "", str(e)


def osa(script, timeout=25):
    return _run(["/usr/bin/osascript", "-e", script], timeout=timeout)


def _ensure_dirs():
    try:
        os.makedirs(BIN, exist_ok=True)
        os.makedirs(CAPTURAS, exist_ok=True)
    except Exception:
        pass


def _helper(name, source):
    """Compila un ayudante en Swift una sola vez y lo cachea en ~/.wixis/bin."""
    _ensure_dirs()
    binary = os.path.join(BIN, name)
    src = os.path.join(BIN, name + ".swift")
    if os.path.exists(binary) and os.path.getsize(binary) > 0:
        return binary
    try:
        with open(src, "w", encoding="utf-8") as f:
            f.write(source)
    except Exception:
        return None
    compiler = shutil.which("swiftc") or "/usr/bin/swiftc"
    rc, out, err = _run([compiler, "-O", "-o", binary, src], timeout=180)
    if rc != 0 or not os.path.exists(binary):
        rc2, out2, err2 = _run(["xcrun", "-sdk", "macosx", "swiftc", "-O", "-o", binary, src], timeout=240)
        if rc2 != 0 or not os.path.exists(binary):
            return None
    return binary


def input_helper():
    return _helper("wxinput", INPUT_SWIFT)


def ocr_helper():
    return _helper("ocr", OCR_SWIFT)


POINTER_SWIFT = """
import AppKit

final class Dot: NSView {
    override func draw(_ dirtyRect: NSRect) {
        guard let ctx = NSGraphicsContext.current?.cgContext else { return }
        let r = bounds.insetBy(dx: 5, dy: 5)
        ctx.setFillColor(NSColor.white.withAlphaComponent(0.16).cgColor)
        ctx.fillEllipse(in: r)
        ctx.setStrokeColor(NSColor.white.withAlphaComponent(0.95).cgColor)
        ctx.setLineWidth(2)
        ctx.strokeEllipse(in: r)
        ctx.setFillColor(NSColor.white.withAlphaComponent(0.95).cgColor)
        ctx.fillEllipse(in: bounds.insetBy(dx: bounds.width/2 - 2, dy: bounds.height/2 - 2))
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let size: CGFloat = 28
let panel = NSPanel(contentRect: NSRect(x: 0, y: 0, width: size, height: size),
                    styleMask: [.borderless, .nonactivatingPanel],
                    backing: .buffered, defer: false)
panel.isOpaque = false
panel.backgroundColor = .clear
panel.hasShadow = false
panel.level = .screenSaver
panel.ignoresMouseEvents = true
panel.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
panel.contentView = Dot(frame: NSRect(x: 0, y: 0, width: size, height: size))
panel.orderFrontRegardless()
let segundos = Double(CommandLine.arguments.dropFirst().first ?? "4") ?? 4
let fin = Date().addingTimeInterval(segundos)
let t = Timer.scheduledTimer(withTimeInterval: 1.0 / 60.0, repeats: true) { timer in
    let p = NSEvent.mouseLocation
    panel.setFrameOrigin(NSPoint(x: p.x - size / 2, y: p.y - size / 2))
    if Date() > fin { timer.invalidate(); app.terminate(nil) }
}
RunLoop.current.add(t, forMode: .common)
app.run()
"""


def pointer_helper():
    return _helper("wxpointer", POINTER_SWIFT)


def show_pointer(seconds=4):
    """Pinta el puntero propio de WiXis mientras actua en el Mac. No estorba: no captura el raton."""
    try:
        binary = os.path.join(BIN, "wxpointer")
        if not os.path.exists(binary):
            return None
        return subprocess.Popen([binary, str(seconds)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except Exception:
        return None


SCREEN_PERM_SWIFT = """
import CoreGraphics
import Foundation
let args = CommandLine.arguments
if args.count > 1 && args[1] == "request" { _ = CGRequestScreenCaptureAccess() }
print(CGPreflightScreenCaptureAccess() ? "1" : "0")
"""


def screen_perm_helper():
    return _helper("wxscreenperm", SCREEN_PERM_SWIFT)


_SCREEN_PERM = {"t": 0.0, "v": None}
_WARMING = {"perm": False}


def _warm_screen_perm():
    """Compila el ayudante en segundo plano: nunca dentro de una peticion del panel."""
    if _WARMING["perm"]:
        return
    _WARMING["perm"] = True

    def work():
        try:
            screen_perm_helper()
        finally:
            _WARMING["perm"] = False

    try:
        threading.Thread(target=work, daemon=True).start()
    except Exception:
        _WARMING["perm"] = False


_APP_PERM = {"ok": None, "t": 0.0}


def pantalla_permiso_desde_app(ok):
    """La app dice lo que ve ella misma. Es la fuente buena: el permiso esta a nombre de WiXis."""
    _APP_PERM["ok"] = bool(ok)
    _APP_PERM["t"] = time.time()


def screen_permission(max_age=120):
    """True si macOS ya deja ver la pantalla, False si no, None si aun no se sabe.
    Manda lo que diga la app (que es quien tiene el permiso); el ayudante es el respaldo."""
    now = time.time()
    if _APP_PERM["ok"] is not None and now - _APP_PERM["t"] < 3600:
        return _APP_PERM["ok"]
    if _SCREEN_PERM["v"] is not None and now - _SCREEN_PERM["t"] < max_age:
        return _SCREEN_PERM["v"]
    binary = os.path.join(BIN, "wxscreenperm")
    if not os.path.exists(binary):
        _warm_screen_perm()
        return None
    rc, out, err = _run([binary], timeout=6)
    if rc != 0:
        return None
    value = out.strip().endswith("1")
    _SCREEN_PERM["v"] = value
    _SCREEN_PERM["t"] = now
    return value


def request_screen_permission():
    helper = screen_perm_helper()
    if helper:
        _run([helper, "request"], timeout=60)
    _run(["/usr/bin/open",
          "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture"])
    return ("macOS no me deja ver la pantalla hasta que se lo permitas. He abierto Ajustes del Sistema, "
            "Privacidad y seguridad, Grabacion de pantalla: activa WiXis ahi. Si ya estaba activado, "
            "quitale el permiso, vuelve a darselo y cierra y abre WiXis una vez: macOS solo lo aplica "
            "al arrancar la app. Despues ya puedo leer la pantalla de verdad.")


APP_DIRS = ["/Applications", "/System/Applications", "/Applications/Utilities",
            "/System/Applications/Utilities", os.path.expanduser("~/Applications")]


_APP_CACHE = {"t": 0.0, "v": {}}


def app_paths(max_age=300):
    """Todas las apps instaladas, mirando las carpetas de apps y el indice del sistema.
    Se cachea: recorrer LaunchServices tarda segundos y esto se llama a menudo."""
    now = time.time()
    if _APP_CACHE["v"] and now - _APP_CACHE["t"] < max_age:
        return _APP_CACHE["v"]
    found = {}
    for d in APP_DIRS:
        try:
            for name in os.listdir(d):
                if name.endswith(".app"):
                    found.setdefault(name[:-4].strip().lower(), os.path.join(d, name))
        except Exception:
            pass
    try:
        if len(found) > 8:
            raise RuntimeError("ya hay suficientes")
        lsr = ("/System/Library/Frameworks/CoreServices.framework/Frameworks/"
               "LaunchServices.framework/Support/lsregister")
        rc, out, err = _run([lsr, "-dump"], timeout=8)
        if rc == 0:
            for line in out.splitlines():
                line = line.strip()
                if line.startswith("path:") and line.endswith(".app"):
                    path = line[5:].strip()
                    base = os.path.basename(path)[:-4].strip().lower()
                    if base and base not in found:
                        found[base] = path
    except Exception:
        pass
    _APP_CACHE["v"] = found
    _APP_CACHE["t"] = now
    return found



# --- Nombres de apps en castellano -------------------------------------------------
# Finder muestra los nombres traducidos y el usuario los dice asi ("abre notas"). La
# carpeta se llama Notes.app, asi que hace falta una tabla para los del sistema y una
# busqueda tolerante (tildes, mayusculas, espacios, parecido) para el resto.

_ALIAS_APPS = {
    "notas": "notes", "calculadora": "calculator", "ajustes": "system settings",
    "preferencias del sistema": "system settings", "configuracion": "system settings",
    "correo": "mail", "mensajes": "messages", "fotos": "photos", "musica": "music",
    "calendario": "calendar", "recordatorios": "reminders", "mapas": "maps",
    "contactos": "contacts", "facetime": "facetime", "tiempo": "weather",
    "reloj": "clock", "libros": "books", "podcasts": "podcasts", "tv": "tv",
    "vista previa": "preview", "textedit": "textedit", "monitor de actividad": "activity monitor",
    "utilidad de discos": "disk utility", "captura de pantalla": "screenshot",
    "terminal": "terminal", "consola": "console", "llaves": "keychain access",
    "informacion del sistema": "system information", "visor de consola": "console",
    "notas rapidas": "stickies", "recordatorios rapidos": "reminders",
    "app store": "app store", "spotlight": "spotlight", "mision de control": "mission control",
    "safari": "safari", "chrome": "google chrome", "google chrome": "google chrome",
    "firefox": "firefox", "visual studio code": "visual studio code", "codigo": "visual studio code",
    "xcode": "xcode", "figma": "figma", "notion": "notion", "slack": "slack",
    "whatsapp": "whatsapp", "telegram": "telegram", "spotify": "spotify",
    "word": "microsoft word", "excel": "microsoft excel", "powerpoint": "microsoft powerpoint",
    "pages": "pages", "numbers": "numbers", "keynote": "keynote",
}


def _sin_tildes(texto):
    tabla = str.maketrans("áàäâãéèëêíìïîóòöôõúùüûñç", "aaaaaeeeeiiiiooooouuuunc")
    return (texto or "").translate(tabla)


def _clave_app(nombre):
    """Como se compara un nombre dicho con el de una app: sin .app, sin tildes, en minusculas."""
    texto = _sin_tildes((nombre or "").strip().lower())
    if texto.endswith(".app"):
        texto = texto[:-4]
    return " ".join(texto.replace("_", " ").split())


def _indice_apps(dirs=None):
    """Todas las apps de las carpetas, por nombre normalizado. Se cachea 5 minutos."""
    indice = {}
    for d in (dirs if dirs is not None else APP_DIRS):
        try:
            for name in os.listdir(d):
                if name.endswith(".app"):
                    indice.setdefault(_clave_app(name[:-4]), os.path.join(d, name))
        except Exception:
            continue
    return indice


def resolver_app(nombre, dirs=None):
    """La ruta de la app que el usuario ha dicho, o None. Sin preguntar nada a nadie."""
    clave = _clave_app(nombre)
    if not clave:
        return None
    indice = _indice_apps(dirs)
    # 1. Tal cual, o traducido del castellano.
    for candidato in (clave, _ALIAS_APPS.get(clave)):
        if candidato and candidato in indice:
            return indice[candidato]
    # 2. El nombre dicho esta contenido en el de la app (o al reves).
    for name, path in indice.items():
        if clave in name or name in clave:
            return path
    for name, path in indice.items():
        alias = _ALIAS_APPS.get(clave)
        if alias and (alias in name or name in alias):
            return path
    # 3. Parecido razonable: "calculadra", "whatsap".
    try:
        import difflib
        objetivos = list(indice) + list(_ALIAS_APPS)
        cerca = difflib.get_close_matches(clave, objetivos, n=1, cutoff=0.78)
        if cerca:
            elegido = cerca[0]
            if elegido in indice:
                return indice[elegido]
            traducido = _ALIAS_APPS.get(elegido)
            if traducido:
                for name, path in indice.items():
                    if traducido == name or traducido in name:
                        return path
    except Exception:
        pass
    return None


def app_installed(nombre):
    """Busca la app de verdad: carpetas, indice del sistema y Spotlight."""
    if not nombre:
        return None
    resuelta = resolver_app(nombre)
    if resuelta:
        return resuelta
    key = _clave_app(nombre)
    paths = app_paths()
    if key in paths:
        return paths[key]
    for name, path in paths.items():
        if key and key in name:
            return path
    try:
        rc, out, err = _run(["/usr/bin/mdfind", "-onlyin", "/Applications",
                             "kMDItemFSName == '%s.app'" % key], timeout=10)
        if rc == 0 and out.strip():
            return out.strip().splitlines()[0]
    except Exception:
        pass
    return None


# ------------------------------------------------------------------ permisos

def accessibility_ok():
    rc, out, err = osa('tell application "System Events" to count processes', timeout=10)
    return rc == 0 and out.strip().isdigit()


def request_accessibility():
    osa('tell application "System Events" to get name of first process', timeout=10)
    _run(["/usr/bin/open",
          "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility"])
    return ("He abierto Ajustes del Sistema en Accesibilidad. Activa WiXis en la lista y vuelve a pedirmelo. "
            "Sin eso macOS no me deja mover el raton ni pulsar teclas.")


# ------------------------------------------------------------------ pantalla

def screenshot(path=None):
    _ensure_dirs()
    if screen_permission() is False:
        return None
    path = path or os.path.join(CAPTURAS, "pantalla-%s.png" % time.strftime("%Y%m%d-%H%M%S"))
    rc, out, err = _run(["/usr/sbin/screencapture", "-x", "-t", "png", path], timeout=30)
    if rc == 0 and os.path.exists(path) and os.path.getsize(path) > 20000:
        return path
    return None


def screen_text():
    """Lo que se lee en la pantalla ahora mismo, en texto (Vision, en el Mac)."""
    if screen_permission() is False:
        return request_screen_permission()
    png = screenshot()
    if not png:
        return ("No pude hacer la captura de la pantalla. Si macOS te la esta bloqueando, "
                "revisa Privacidad y seguridad, Grabacion de pantalla, y activa WiXis.")
    helper = ocr_helper()
    if not helper:
        return ("No pude preparar el lector de pantalla (falta swiftc). "
                "Abre Xcode una vez y vuelve a intentarlo.")
    rc, out, err = _run([helper, png], timeout=90)
    text = out.strip()
    if rc != 0 or not text:
        return "La captura se hizo pero no encontre texto legible en la pantalla."
    return "Texto que se lee en la pantalla ahora mismo (captura guardada en %s):\n%s" % (png, text[:6000])


def screen_png():
    if screen_permission() is False:
        return request_screen_permission()
    png = screenshot()
    if not png:
        return "No pude hacer la captura."
    return "Captura guardada en %s" % png


# ------------------------------------------------------------------ raton y teclado

def _need_ax():
    if not accessibility_ok():
        return ("No puedo todavia: macOS no me ha dado permiso para controlar el raton ni el teclado. "
                "Abre Ajustes del Sistema, Privacidad y seguridad, Accesibilidad, y activa WiXis.")
    return None


def click(x, y, boton="izquierdo"):
    show_pointer(6)
    problem = _need_ax()
    if problem:
        return problem
    helper = input_helper()
    if not helper:
        return "No pude preparar el control del raton (falta swiftc)."
    cmd = "rightclick" if str(boton).lower().startswith("der") else "click"
    rc, out, err = _run([helper, cmd, str(float(x)), str(float(y))])
    return "Hecho." if rc == 0 else "No pude pulsar ahi: " + (err or out)


def move_mouse(x, y):
    show_pointer(6)
    problem = _need_ax()
    if problem:
        return problem
    helper = input_helper()
    if not helper:
        return "No pude preparar el control del raton."
    rc, out, err = _run([helper, "move", str(float(x)), str(float(y))])
    return "Hecho." if rc == 0 else "No pude mover el raton: " + (err or out)


def drag(x1, y1, x2, y2):
    show_pointer(6)
    problem = _need_ax()
    if problem:
        return problem
    helper = input_helper()
    if not helper:
        return "No pude preparar el control del raton."
    rc, out, err = _run([helper, "drag", str(float(x1)), str(float(y1)), str(float(x2)), str(float(y2))])
    return "Hecho." if rc == 0 else "No pude arrastrar: " + (err or out)


def type_text(texto):
    show_pointer(6)
    problem = _need_ax()
    if problem:
        return problem
    helper = input_helper()
    if not helper:
        return "No pude preparar el teclado."
    rc, out, err = _run([helper, "type", str(texto)])
    return "Escrito." if rc == 0 else "No pude escribir: " + (err or out)


def key(combo):
    problem = _need_ax()
    if problem:
        return problem
    helper = input_helper()
    if not helper:
        return "No pude preparar el teclado."
    rc, out, err = _run([helper, "key", str(combo)])
    return "Hecho." if rc == 0 else "No pude pulsar esa tecla: " + (err or out)


def scroll(dy):
    problem = _need_ax()
    if problem:
        return problem
    helper = input_helper()
    if not helper:
        return "No pude preparar el raton."
    rc, out, err = _run([helper, "scroll", str(int(dy))])
    return "Hecho." if rc == 0 else "No pude desplazar: " + (err or out)


# ------------------------------------------------------------------ ventanas y apps

def apps_list():
    rc, out, err = osa('tell application "System Events" to get name of every process whose background only is false')
    if rc != 0:
        return _need_ax() or ("No pude listar las apps: " + (err or out))
    return "Apps abiertas: " + out


def app_focus(nombre):
    rc, out, err = osa('tell application "%s" to activate' % nombre)
    if rc != 0:
        return "No pude traer %s al frente: %s" % (nombre, err or out)
    return "%s al frente." % nombre


def app_open(nombre):
    """Abrir una app. Sin permisos especiales: `open` siempre funciona. Si falla, se dice el error real."""
    nombre = (nombre or "").strip()
    if not nombre:
        return "No me dijiste que app abrir."
    path = app_installed(nombre)
    intentos = []
    if path:
        intentos.append(["/usr/bin/open", path])
    intentos.append(["/usr/bin/open", "-a", nombre])
    intentos.append(["/usr/bin/open", "-a", nombre + ".app"])
    ultimo = ""
    for cmd in intentos:
        rc, out, err = _run(cmd, timeout=20)
        if rc == 0:
            time.sleep(0.8)
            return "%s abierta." % nombre
        ultimo = (err or out or "").strip()
    if path:
        return ("No pude abrir %s aunque esta en %s. macOS dijo: %s" % (nombre, path, ultimo or "sin detalle"))
    return ("No encontre la app %s en este Mac (mire /Applications, /System/Applications, ~/Applications y Spotlight). "
            "Dime el nombre exacto tal como sale en Launchpad." % nombre)


def app_quit(nombre):
    rc, out, err = osa('tell application "%s" to quit' % nombre)
    return "%s cerrada." % nombre if rc == 0 else "No pude cerrar %s: %s" % (nombre, err or out)



# --- Notas: crear, leer y listar con AppleScript --------------------------------

def _notas_escapar(texto):
    return (texto or "").replace("\\", "\\\\").replace('"', '\\"')


def notes_list(limit=15):
    """Los titulos de las notas, de la mas reciente a la mas antigua."""
    script = 'tell application "Notes" to get name of every note of default account'
    rc, out, err = osa(script, timeout=25)
    if rc != 0:
        return "No pude leer las notas: " + (err or out)
    nombres = [n.strip() for n in out.split(",") if n.strip()]
    if not nombres:
        return "No hay notas."
    return "Notas: " + ", ".join(nombres[:int(limit)])


def notes_create(titulo, cuerpo=""):
    """Crea una nota con titulo y cuerpo."""
    script = ('tell application "Notes" to make new note at folder "Notes" of default account '
              'with properties {name:"%s", body:"%s"}' % (_notas_escapar(titulo), _notas_escapar(cuerpo)))
    rc, out, err = osa(script, timeout=25)
    if rc != 0:
        return "No pude crear la nota: " + (err or out)
    return 'Nota creada: "%s".' % titulo


def notes_read(titulo):
    """El cuerpo de la primera nota cuyo titulo coincida (o contenga) lo dicho."""
    script = ('tell application "Notes" to get body of every note of default account '
              'whose name contains "%s"' % _notas_escapar(titulo))
    rc, out, err = osa(script, timeout=25)
    if rc != 0:
        return "No pude leer la nota: " + (err or out)
    if not out.strip():
        return 'No encontre ninguna nota que se llame "%s".' % titulo
    return out.strip()


def windows_list():
    script = ('tell application "System Events" to get {name, position, size} of every window '
              'of every process whose background only is false')
    rc, out, err = osa(script)
    if rc != 0:
        return _need_ax() or ("No pude mirar las ventanas: " + (err or out))
    return "Ventanas (nombre, posicion, tamano): " + out


def window_move(nombre, x, y):
    script = ('tell application "System Events" to tell process "%s" to set position of window 1 to {%d, %d}'
              % (nombre, int(x), int(y)))
    rc, out, err = osa(script)
    return "Ventana movida." if rc == 0 else "No pude mover la ventana de %s: %s" % (nombre, err or out)


def window_size(nombre, w, h):
    script = ('tell application "System Events" to tell process "%s" to set size of window 1 to {%d, %d}'
              % (nombre, int(w), int(h)))
    rc, out, err = osa(script)
    return "Ventana redimensionada." if rc == 0 else "No pude cambiar el tamano: %s" % (err or out)


def window_fullscreen(nombre):
    script = ('tell application "System Events" to tell process "%s" to set value of attribute "AXFullScreen" '
              'of window 1 to true' % nombre)
    rc, out, err = osa(script)
    return "Pantalla completa." if rc == 0 else "No pude ponerlo a pantalla completa: %s" % (err or out)


# ------------------------------------------------------------------ portapapeles, volumen, sistema

def clipboard_get():
    rc, out, err = _run(["/usr/bin/pbpaste"])
    return out if rc == 0 else "No pude leer el portapapeles."


def clipboard_set(texto):
    try:
        p = subprocess.run(["/usr/bin/pbcopy"], input=str(texto), text=True, timeout=10)
        return "Copiado." if p.returncode == 0 else "No pude copiar."
    except Exception as e:
        return "No pude copiar: %s" % e


def volume(nivel=None, silenciar=None):
    if silenciar is not None:
        val = "true" if silenciar else "false"
        rc, out, err = osa('set volume output muted %s' % val)
        return ("Silenciado." if silenciar else "Sonido activado.") if rc == 0 else "No pude: %s" % err
    if nivel is None:
        rc, out, err = osa('output volume of (get volume settings)')
        return ("Volumen al %s por ciento." % out) if rc == 0 else "No pude leer el volumen."
    rc, out, err = osa('set volume output volume %d' % int(nivel))
    return ("Volumen al %d por ciento." % int(nivel)) if rc == 0 else "No pude cambiar el volumen."


def dark_mode(activar=None):
    if activar is None:
        rc, out, err = osa('tell application "System Events" to tell appearance preferences to get dark mode')
        return ("Modo oscuro activado." if out.strip() == "true" else "Modo claro activado.") if rc == 0 else "No pude mirarlo."
    rc, out, err = osa('tell application "System Events" to tell appearance preferences to set dark mode to %s'
                       % ("true" if activar else "false"))
    return "Hecho." if rc == 0 else "No pude cambiar el modo: %s" % err


def battery():
    rc, out, err = _run(["/usr/bin/pmset", "-g", "batt"])
    return out if rc == 0 else "No pude mirar la bateria."


def disk():
    rc, out, err = _run(["/bin/df", "-h", "/"])
    return out if rc == 0 else "No pude mirar el disco."


def wifi_name():
    rc, out, err = _run(["/usr/sbin/networksetup", "-getairportnetwork", "en0"])
    return out if rc == 0 else "No pude mirar la wifi."


# ------------------------------------------------------------------ musica y spotify

def music(action="play", query=None):
    if action == "play" and query:
        script = ('tell application "Music" to play (first track of library playlist 1 whose name contains "%s")' % query)
    elif action == "play":
        script = 'tell application "Music" to play'
    elif action == "pause":
        script = 'tell application "Music" to pause'
    elif action == "next":
        script = 'tell application "Music" to next track'
    elif action == "previous":
        script = 'tell application "Music" to previous track'
    elif action == "current":
        script = 'tell application "Music" to get name of current track'
        rc, out, err = osa(script)
        return ("Suena: " + out) if rc == 0 else "No se que suena."
    else:
        script = 'tell application "Music" to play'
    rc, out, err = osa(script)
    return "Hecho." if rc == 0 else "No pude con Music: %s" % (err or out)


SPOTIFY_JS = {
    "play": "document.querySelector('[data-testid=control-button-playpause]')?.click();",
    "pause": "document.querySelector('[data-testid=control-button-playpause]')?.click();",
    "next": "document.querySelector('[data-testid=control-button-skip-forward]')?.click();",
    "previous": "document.querySelector('[data-testid=control-button-skip-back]')?.click();",
    "current": "document.querySelector('[data-testid=nowplaying-widget-title]')?.innerText || '';",
}


def _chrome_js(js):
    script = ('tell application "Google Chrome"\n'
              '  if (count of windows) is 0 then return "sin ventanas"\n'
              '  repeat with w in windows\n'
              '    repeat with t in tabs of w\n'
              '      if (URL of t) contains "open.spotify.com" then\n'
              '        execute t javascript "%s"\n'
              '        return "ok"\n'
              '      end if\n'
              '    end repeat\n'
              '  end repeat\n'
              '  return "sin pestana"\n'
              'end tell' % js.replace('"', '\\"'))
    return osa(script, timeout=20)


def spotify(action="play", query=None):
    """Spotify sin instalar nada: usa la app si esta, si no el reproductor web en Chrome."""
    installed = os.path.exists("/Applications/Spotify.app")
    if installed:
        script = {
            "play": 'tell application "Spotify" to play',
            "pause": 'tell application "Spotify" to pause',
            "next": 'tell application "Spotify" to next track',
            "previous": 'tell application "Spotify" to previous track',
        }.get(action)
        if action == "play" and query:
            rc, out, err = _run(["/usr/bin/open", "spotify:search:%s" % query])
            return "Abro la busqueda de %s en Spotify." % query if rc == 0 else "No pude abrir Spotify."
        if action == "current":
            rc, out, err = osa('tell application "Spotify" to get name of current track')
            return ("Suena: " + out) if rc == 0 else "No se que suena en Spotify."
        if script:
            rc, out, err = osa(script)
            return "Hecho." if rc == 0 else "No pude con Spotify: %s" % (err or out)
        return "No entendi la orden de Spotify."

    # sin la app: reproductor web
    chrome = os.path.exists("/Applications/Google Chrome.app")
    if not chrome:
        return ("No puedo: Spotify no esta instalado y tampoco hay Chrome. Con Chrome (gratis) abro el reproductor "
                "web de Spotify y desde ahi pongo, quito y cambio canciones sin instalar Spotify.")
    js = SPOTIFY_JS.get(action)
    if js is None:
        return "No entendi la orden de Spotify."
    rc, out, err = _chrome_js(js)
    if out == "ok":
        return "Hecho en el reproductor web de Spotify."
    if out == "sin pestana":
        _run(["/usr/bin/open", "-a", "Google Chrome", "https://open.spotify.com"])
        return ("He abierto el reproductor web de Spotify en Chrome. Si no tienes sesion iniciada, entra una vez; "
                "despues puedo poner y quitar canciones desde ahi sin instalar nada.")
    return "No pude controlar Spotify en Chrome: %s" % (err or out)


# ------------------------------------------------------------------ estado para la app

_PROBE = {"t": 0.0, "v": None}


def probe(max_age=15):
    """Lo que de verdad se puede hacer ahora mismo en este Mac. Cacheado: es barato pero no gratis."""
    now = time.time()
    if _PROBE["v"] is not None and now - _PROBE["t"] < max_age:
        return _PROBE["v"]
    swift = shutil.which("swiftc") is not None or os.path.exists("/usr/bin/swiftc")
    chrome = bool(app_installed("Google Chrome"))
    result = {
        "accesibilidad": accessibility_ok(),
        "pantalla": screen_permission(),
        "apps": len(app_paths()),
        "swift": swift,
        "ocr": os.path.exists(os.path.join(BIN, "ocr")),
        "input": os.path.exists(os.path.join(BIN, "wxinput")),
        "spotify_app": bool(app_installed("Spotify")),
        "chrome": chrome,
        "music": bool(app_installed("Music")),
        "screencapture": os.path.exists("/usr/sbin/screencapture"),
        "shortcuts": shutil.which("shortcuts") is not None,
    }
    _PROBE["v"] = result
    _PROBE["t"] = now
    return result


if __name__ == "__main__":
    print(json.dumps(probe(), indent=2))
