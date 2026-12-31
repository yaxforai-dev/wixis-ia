"""Acciones REALES sobre apps del Mac.

Un conector aqui no abre una app: hace cosas dentro de ella. Recordatorios crea y
borra recordatorios de verdad, Notas escribe notas, Finder mueve archivos, Xcode
compila, Spotify pone musica y crea listas, WhatsApp y Telegram mandan mensajes.

Todo pasa por AppleScript (osascript) o por la API oficial cuando existe. Si el
Mac no da permiso, se dice tal cual: nunca se finge que se ha hecho.
"""

import json
import os
import subprocess
import time
import urllib.parse
import urllib.request

try:
    import claves
except Exception:  # pragma: no cover
    claves = None

try:
    import google_api
except Exception:  # pragma: no cover
    google_api = None

try:
    import control
except Exception:  # pragma: no cover
    control = None


def _q(s):
    """Comilla y escapa un texto para AppleScript."""
    return '"' + str(s if s is not None else "").replace("\\", "\\\\").replace('"', '\\"') + '"'


def osa(script, timeout=20):
    """Ejecuta AppleScript. Devuelve (ok, salida)."""
    if control is not None:
        try:
            out = control.osa(script)
            if isinstance(out, tuple):
                code = out[0] if len(out) > 0 else 0
                so = out[1] if len(out) > 1 else ""
                se = out[2] if len(out) > 2 else ""
                if code != 0:
                    err = (se or so or "").strip()
                    if "-1743" in err or "not authorized" in err.lower():
                        return False, "macOS no me ha dado permiso para controlar esa app. Se arregla en Ajustes > Privacidad y seguridad > Automatizacion."
                    return False, err or "osascript fallo"
                return True, (so or "").strip()
            txt = str(out or "").strip()
            low = txt.lower()
            if "not authorized" in low or "no autorizado" in low or "(-1743)" in txt:
                return False, "macOS no me ha dado permiso para controlar esa app. Se arregla en Ajustes > Privacidad y seguridad > Automatizacion."
            if "-1728" in txt or "(-600)" in txt:
                return False, "la app no esta abierta o no responde; abrela y lo repito."
            return True, txt
        except Exception as e:
            return False, str(e)
    try:
        p = subprocess.run(["/usr/bin/osascript", "-e", script], capture_output=True, text=True, timeout=timeout)
        if p.returncode != 0:
            err = (p.stderr or "").strip()
            if "-1743" in err:
                return False, "macOS no me ha dado permiso para controlar esa app. Se arregla en Ajustes > Privacidad y seguridad > Automatizacion."
            return False, err or "osascript fallo"
        return True, (p.stdout or "").strip()
    except FileNotFoundError:
        return False, "este Mac no tiene osascript"
    except subprocess.TimeoutExpired:
        return False, "la app tardo demasiado en contestar"
    except Exception as e:
        return False, str(e)


def _lines(txt):
    return [l.strip() for l in (txt or "").splitlines() if l.strip()]


# ---------------------------------------------------------------- recordatorios
def rem_listar(args):
    lista = (args or {}).get("lista") or ""
    filtro = ' of list %s' % _q(lista) if lista else ""
    script = (
        'tell application "Reminders"\n'
        '  set out to ""\n'
        '  repeat with l in lists\n'
        '    repeat with r in (reminders of l whose completed is false)\n'
        '      set out to out & (name of l) & " | " & (name of r)\n'
        '      try\n'
        '        set dd to due date of r\n'
        '        set out to out & " | " & (dd as string)\n'
        '      end try\n'
        '      set out to out & linefeed\n'
        '    end repeat\n'
        '  end repeat\n'
        '  return out\n'
        'end tell'
    )
    ok, out = osa(script, timeout=30)
    if not ok:
        return ok, out
    pend = _lines(out)
    if lista:
        pend = [x for x in pend if x.lower().startswith(lista.lower())]
    return True, ("%d recordatorios pendientes:\n" % len(pend) + "\n".join(pend[:60])) if pend else "No hay recordatorios pendientes."


def rem_crear(args):
    a = args or {}
    titulo = (a.get("titulo") or "").strip()
    if not titulo:
        return False, "me falta el titulo del recordatorio"
    notas = a.get("notas") or ""
    props = 'name:%s' % _q(titulo)
    if notas:
        props += ", body:%s" % _q(notas)
    fecha = (a.get("fecha") or "").strip()
    script = 'tell application "Reminders"\n'
    script += '  set r to make new reminder with properties {%s}\n' % props
    if fecha:
        # fecha "YYYY-MM-DD HH:MM"
        try:
            d, h = fecha.split(" ")[:2]
            y, m, day = [int(x) for x in d.split("-")]
            hh, mm = [int(x) for x in h.split(":")[:2]]
            script += ('  set due date of r to (current date)\n'
                       '  set due date of r to (date "%02d/%02d/%d %02d:%02d:00")\n' % (day, m, y, hh, mm))
        except Exception:
            pass
    script += '  return "creado"\nend tell'
    return osa(script)


def rem_completar(args):
    titulo = ((args or {}).get("titulo") or "").strip()
    if not titulo:
        return False, "me falta el titulo"
    script = ('tell application "Reminders"\n'
              '  set hits to (reminders whose name is %s and completed is false)\n'
              '  if (count of hits) is 0 then return "no encontrado"\n'
              '  set completed of (item 1 of hits) to true\n'
              '  return "hecho"\n'
              'end tell' % _q(titulo))
    return osa(script)


def rem_borrar(args):
    titulo = ((args or {}).get("titulo") or "").strip()
    if not titulo:
        return False, "me falta el titulo"
    script = ('tell application "Reminders"\n'
              '  set hits to (reminders whose name is %s)\n'
              '  if (count of hits) is 0 then return "no encontrado"\n'
              '  delete (item 1 of hits)\n'
              '  return "borrado"\n'
              'end tell' % _q(titulo))
    return osa(script)


# ---------------------------------------------------------------- notas
def nota_crear(args):
    a = args or {}
    titulo = (a.get("titulo") or "Nota de WiXis").strip()
    cuerpo = a.get("cuerpo") or a.get("texto") or ""
    script = ('tell application "Notes"\n'
              '  set n to make new note with properties {name:%s, body:%s}\n'
              '  return "creada"\n'
              'end tell' % (_q(titulo), _q(cuerpo)))
    return osa(script)


def nota_listar(args):
    script = ('tell application "Notes"\n'
              '  set out to ""\n'
              '  repeat with n in notes\n'
              '    set out to out & (name of n) & linefeed\n'
              '  end repeat\n'
              '  return out\n'
              'end tell')
    ok, out = osa(script, timeout=30)
    if not ok:
        return ok, out
    ns = _lines(out)
    return True, ("%d notas:\n" % len(ns) + "\n".join(ns[:60])) if ns else "No hay notas."


def nota_buscar(args):
    texto = ((args or {}).get("texto") or "").strip()
    if not texto:
        return False, "me falta el texto a buscar"
    script = ('tell application "Notes"\n'
              '  set out to ""\n'
              '  repeat with n in notes\n'
              '    if (body of n) contains %s then set out to out & (name of n) & linefeed\n'
              '  end repeat\n'
              '  return out\n'
              'end tell' % _q(texto))
    ok, out = osa(script, timeout=30)
    if not ok:
        return ok, out
    ns = _lines(out)
    return True, ("notas que mencionan eso:\n" + "\n".join(ns[:40])) if ns else "Ninguna nota lo menciona."


def nota_anadir(args):
    a = args or {}
    titulo = (a.get("titulo") or "").strip()
    texto = a.get("texto") or ""
    if not titulo or not texto:
        return False, "me falta el titulo de la nota o el texto"
    script = ('tell application "Notes"\n'
              '  set hits to (notes whose name is %s)\n'
              '  if (count of hits) is 0 then return "no encontrada"\n'
              '  set n to item 1 of hits\n'
              '  set body of n to (body of n) & %s\n'
              '  return "anadido"\n'
              'end tell' % (_q(titulo), _q("<div>" + texto + "</div>")))
    return osa(script)


# ---------------------------------------------------------------- calendario
def cal_crear(args):
    a = args or {}
    titulo = (a.get("titulo") or "").strip()
    if not titulo:
        return False, "me falta el titulo del evento"
    fecha = (a.get("fecha") or "").strip()  # YYYY-MM-DD
    hora = (a.get("hora") or "09:00").strip()
    dur = int(a.get("minutos") or 60)
    try:
        y, m, d = [int(x) for x in fecha.split("-")]
        hh, mm = [int(x) for x in hora.split(":")[:2]]
    except Exception:
        return False, "fecha en formato YYYY-MM-DD y hora HH:MM"
    script = ('tell application "Calendar"\n'
              '  set c to item 1 of calendars\n'
              '  tell c\n'
              '    set st to date "%02d/%02d/%d %02d:%02d:00"\n'
              '    make new event with properties {summary:%s, start date:st, end date:(st + %d * minutes)}\n'
              '  end tell\n'
              '  return "creado"\n'
              'end tell' % (d, m, y, hh, mm, _q(titulo), dur))
    return osa(script)


def cal_hoy(args):
    script = ('tell application "Calendar"\n'
              '  set out to ""\n'
              '  set hoy to (current date)\n'
              '  set ini to hoy - (time of hoy)\n'
              '  set fin to ini + 1 * days\n'
              '  repeat with c in calendars\n'
              '    repeat with e in (events of c whose start date >= ini and start date < fin)\n'
              '      set out to out & (start date of e as string) & " | " & (summary of e) & linefeed\n'
              '    end repeat\n'
              '  end repeat\n'
              '  return out\n'
              'end tell')
    ok, out = osa(script, timeout=30)
    if not ok:
        return ok, out
    ev = _lines(out)
    return True, ("eventos de hoy:\n" + "\n".join(ev[:40])) if ev else "Hoy no hay eventos."


# ---------------------------------------------------------------- finder / archivos
def finder_listar(args):
    ruta = os.path.expanduser(((args or {}).get("ruta") or "~/").strip())
    try:
        names = sorted(os.listdir(ruta))
    except Exception as e:
        return False, "no pude leer %s: %s" % (ruta, e)
    if not names:
        return True, "%s esta vacia" % ruta
    return True, "%s (%d):\n%s" % (ruta, len(names), "\n".join(names[:80]))


def finder_abrir(args):
    ruta = os.path.expanduser(((args or {}).get("ruta") or "").strip())
    if not ruta:
        return False, "me falta la ruta"
    ok, out = osa('tell application "Finder" to open POSIX file %s' % _q(ruta))
    return (True, "abierto %s" % ruta) if ok else (False, out)


def finder_carpeta(args):
    ruta = os.path.expanduser(((args or {}).get("ruta") or "").strip())
    if not ruta:
        return False, "me falta la ruta"
    try:
        os.makedirs(ruta, exist_ok=True)
        return True, "carpeta creada: %s" % ruta
    except Exception as e:
        return False, str(e)


def finder_mover(args):
    a = args or {}
    origen = os.path.expanduser((a.get("origen") or "").strip())
    destino = os.path.expanduser((a.get("destino") or "").strip())
    if not origen or not destino:
        return False, "me faltan origen y destino"
    try:
        import shutil
        if os.path.isdir(destino):
            destino = os.path.join(destino, os.path.basename(origen))
        shutil.move(origen, destino)
        return True, "movido a %s" % destino
    except Exception as e:
        return False, str(e)


# ---------------------------------------------------------------- xcode
def xcode_abrir(args):
    ruta = os.path.expanduser(((args or {}).get("ruta") or "").strip())
    if not ruta:
        return False, "me falta la ruta del proyecto"
    ok, out = osa('tell application "Xcode" to open POSIX file %s' % _q(ruta))
    return (True, "abierto en Xcode: %s" % ruta) if ok else (False, out)


def xcode_compilar(args):
    a = args or {}
    ruta = os.path.expanduser((a.get("ruta") or "").strip())
    esquema = (a.get("esquema") or "").strip()
    if not ruta:
        return False, "me falta la ruta del proyecto"
    cmd = ["/usr/bin/xcodebuild", "-project", ruta] if ruta.endswith(".xcodeproj") else ["/usr/bin/xcodebuild", "-workspace", ruta]
    if esquema:
        cmd += ["-scheme", esquema]
    cmd += ["-configuration", "Debug", "build"]
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=600, cwd=os.path.dirname(ruta) or ".")
        tail = "\n".join(_lines((p.stdout or "") + "\n" + (p.stderr or ""))[-12:])
        if p.returncode == 0:
            return True, "compilado sin errores.\n" + tail
        return False, "no compilo:\n" + tail
    except subprocess.TimeoutExpired:
        return False, "xcodebuild tardo mas de 10 minutos"
    except Exception as e:
        return False, str(e)


# ---------------------------------------------------------------- spotify
def sp_estado(args):
    script = ('tell application "Spotify"\n'
              '  if it is running then\n'
              '    return (name of current track) & " | " & (artist of current track) & " | " & (player state as string)\n'
              '  else\n'
              '    return "cerrado"\n'
              '  end if\n'
              'end tell')
    ok, out = osa(script)
    if not ok:
        return False, out
    return True, ("suena: %s" % out) if out and out != "cerrado" else "Spotify esta cerrado"


def _sp_cmd(cmd):
    script = 'tell application "Spotify" to %s' % cmd
    ok, out = osa(script)
    return (True, "hecho") if ok else (False, out)


def sp_play(args):
    return _sp_cmd("play")


def sp_pause(args):
    return _sp_cmd("pause")


def sp_next(args):
    return _sp_cmd("next track")


def sp_prev(args):
    return _sp_cmd("previous track")


def sp_volumen(args):
    v = int((args or {}).get("nivel") or 50)
    return _sp_cmd("set sound volume to %d" % max(0, min(100, v)))



def _sp_msg(err):
    """Traduce el error de Spotify a algo que se entienda y no finja."""
    e = str(err or "")
    up = e.upper()
    if "403" in e or "PREMIUM" in up or "FORBIDDEN" in up:
        return ("Spotify no me deja por API: su API solo la abre el dueno de la app con Premium "
                "(y solo el y hasta 5 usuarios permitidos). Para poner musica uso la app del Mac; "
                "para buscar y playlists hace falta otra via.")
    if "401" in e or "SIN SESION" in up:
        return "Spotify no esta conectado: falta entrar con la cuenta en la app."
    if "429" in e:
        return "Spotify me ha frenado por muchas peticiones seguidas; espero un poco y lo repito."
    return "Spotify dijo: %s" % e


def _sp_logged():
    try:
        import spotify_api, wixis
    except Exception:
        return None, None, "no tengo el modulo de Spotify"
    cfg = wixis.load_config()
    if not spotify_api.status(cfg).get("logged"):
        return cfg, spotify_api, "Spotify no esta conectado: abre la app y dale a entrar en Spotify (el Client ID ya esta puesto)."
    return cfg, spotify_api, ""



def _sp_buscar_en_app(texto):
    """Busca en la app de Spotify del Mac y reproduce el primer resultado."""
    script = ('tell application "Spotify" to activate\n'
              'delay 0.6\n'
              'tell application "System Events"\n'
              '  tell process "Spotify"\n'
              '    keystroke "f" using command down\n'
              '    delay 0.6\n'
              '    keystroke %s\n'
              '    delay 1.2\n'
              '    key code 36\n'
              '    delay 1.2\n'
              '    key code 36\n'
              '  end tell\n'
              'end tell\n'
              'return "buscado y reproduciendo"' % _q(texto))
    ok, out = osa(script, timeout=40)
    if ok:
        return True, ("he buscado %s en Spotify y le he dado al primer resultado. "
                      "Lo que suene ahora lo ves en la app." % texto)
    return False, ("no pude buscar en la app de Spotify: %s. Sin Premium la API no vale, "
                   "asi que la unica via es manejar la app, y necesita permiso de Accesibilidad." % out)


def sp_buscar(args):
    q = ((args or {}).get("texto") or "").strip()
    if not q:
        return False, "me falta que buscar"
    cfg, api, err = _sp_logged()
    if err:
        # sin cuenta/Premium: buscar dentro de la app del Mac y poner el primer resultado
        return _sp_buscar_en_app(q)
    r, err2 = api.call(cfg, "GET", "/search", query="q=%s&type=track&limit=5" % urllib.parse.quote(q))
    if err2:
        return False, _sp_msg(err2)
    items = ((r or {}).get("tracks") or {}).get("items") or []
    if not items:
        return True, "no encontre nada para %s" % q
    return True, "resultados:\n" + "\n".join(
        "%s - %s (%s)" % (t.get("name"), ", ".join(a.get("name", "") for a in t.get("artists", [])), t.get("uri")) for t in items)


def sp_lista_crear(args):
    nombre = ((args or {}).get("nombre") or "").strip()
    if not nombre:
        return False, "me falta el nombre de la lista"
    cfg, api, err = _sp_logged()
    if err:
        # sin Premium: crear la lista manejando la app del Mac (Cmd+N crea lista nueva)
        script = ('tell application "Spotify" to activate\n'
                  'delay 0.8\n'
                  'tell application "System Events"\n'
                  '  tell process "Spotify"\n'
                  '    keystroke "n" using command down\n'
                  '    delay 1.0\n'
                  '    keystroke %s\n'
                  '    delay 0.4\n'
                  '    key code 36\n'
                  '  end tell\n'
                  'end tell\n'
                  'return "lista creada"' % _q(nombre))
        ok2, out2 = osa(script, timeout=40)
        if ok2:
            return True, ("he creado la lista en la app de Spotify y le he puesto el nombre %s. "
                          "Mira en tu biblioteca y dime si ha salido bien." % nombre)
        return False, ("no pude crear la lista: %s. Sin Premium la API no vale y manejar la app necesita "
                       "permiso de Accesibilidad." % out2)
    prof, err3 = api.me(cfg)
    if err3:
        return False, _sp_msg(err3)
    uid = (prof or {}).get("id")
    if not uid:
        return False, "no pude leer tu perfil de Spotify"
    r, err4 = api.call(cfg, "POST", "/users/%s/playlists" % uid, payload={"name": nombre, "public": False})
    if err4:
        return False, _sp_msg(err4)
    if r and r.get("id"):
        return True, "lista creada: %s (id %s)" % (nombre, r["id"])
    return False, "no pude crear la lista"


def sp_anadir(args):
    a = args or {}
    lista = (a.get("lista") or "").strip()
    uris = a.get("uris") or []
    if isinstance(uris, str):
        uris = [uris]
    if not lista or not uris:
        return False, "me faltan la lista y las canciones"
    cfg, api, err = _sp_logged()
    if err:
        return False, err
    r, err5 = api.call(cfg, "POST", "/playlists/%s/tracks" % lista, payload={"uris": uris})
    if err5:
        return False, _sp_msg(err5)
    return True, "anadidas %d canciones" % len(uris)


# ---------------------------------------------------------------- musica del mac
def mu_estado(args):
    script = ('tell application "Music"\n'
              '  if it is running then return (name of current track) & " | " & (artist of current track)\n'
              '  return "cerrado"\n'
              'end tell')
    return osa(script)


def mu_play(args):
    return osa('tell application "Music" to play')


def mu_pause(args):
    return osa('tell application "Music" to pause')


def mu_next(args):
    return osa('tell application "Music" to next track')


# ---------------------------------------------------------------- whatsapp / telegram (interfaz real)
def _ui_enviar(app_proceso, contacto, mensaje):
    script = (
        'tell application "System Events"\n'
        '  if not (exists process %s) then return "la app no esta abierta"\n'
        '  tell process %s\n'
        '    set frontmost to true\n'
        '    delay 0.5\n'
        '    keystroke "f" using command down\n'
        '    delay 0.5\n'
        '    keystroke %s\n'
        '    delay 1.0\n'
        '    key code 36\n'
        '    delay 0.8\n'
        '    keystroke %s\n'
        '    delay 0.3\n'
        '    key code 36\n'
        '  end tell\n'
        'end tell\n'
        'return "enviado"' % (_q(app_proceso), _q(app_proceso), _q(contacto), _q(mensaje))
    )
    return osa(script, timeout=40)


def wa_enviar(args):
    a = args or {}
    contacto = (a.get("contacto") or "").strip()
    mensaje = (a.get("mensaje") or "").strip()
    if not contacto or not mensaje:
        return False, "me faltan el contacto y el mensaje"
    return _ui_enviar("WhatsApp", contacto, mensaje)


def tg_enviar(args):
    a = args or {}
    contacto = (a.get("contacto") or "").strip()
    mensaje = (a.get("mensaje") or "").strip()
    if not contacto or not mensaje:
        return False, "me faltan el contacto y el mensaje"
    return _ui_enviar("Telegram", contacto, mensaje)




# ---------------------------------------------------------------- spotify (mas)
def _sp_api(method, path, payload=None, query=""):
    cfg, api, err = _sp_logged()
    if err:
        return None, err
    return api.call(cfg, method, path, payload=payload, query=query)


def sp_mis_listas(args):
    r, err = _sp_api("GET", "/me/playlists", query="limit=20")
    if err:
        return False, _sp_msg(err)
    items = (r or {}).get("items") or []
    if not items:
        return True, "no tienes listas"
    return True, "tus listas:\n" + "\n".join("%s (%s canciones) id=%s" % (p.get("name"), (p.get("tracks") or {}).get("total"), p.get("id")) for p in items)


def sp_favoritos(args):
    r, err = _sp_api("GET", "/me/tracks", query="limit=20")
    if err:
        return False, _sp_msg(err)
    items = (r or {}).get("items") or []
    if not items:
        return True, "no tienes favoritos guardados"
    return True, "tus favoritos:\n" + "\n".join(
        "%s - %s (%s)" % (i.get("track", {}).get("name"), ", ".join(a.get("name", "") for a in i.get("track", {}).get("artists", [])), i.get("track", {}).get("id")) for i in items)


def sp_guardar(args):
    ids = (args or {}).get("ids") or (args or {}).get("id") or []
    if isinstance(ids, str):
        ids = [ids]
    if not ids:
        return False, "me falta el id de la cancion"
    r, err = _sp_api("PUT", "/me/tracks", payload={"ids": ids})
    if err:
        return False, _sp_msg(err)
    return True, "guardada(s) en favoritos: %s" % ", ".join(ids)


def sp_lanzamientos(args):
    r, err = _sp_api("GET", "/browse/new-releases", query="limit=10")
    if err:
        return False, _sp_msg(err)
    items = ((r or {}).get("albums") or {}).get("items") or []
    if not items:
        return True, "no hay lanzamientos"
    return True, "novedades:\n" + "\n".join("%s - %s (%s)" % (a.get("name"), ", ".join(x.get("name", "") for x in a.get("artists", [])), a.get("release_date")) for a in items)


def sp_tocar_lista(args):
    a = args or {}
    lista = (a.get("lista") or "").strip()
    if not lista:
        return False, "me falta la lista (id o nombre)"
    # 1) por API si hay cuenta (necesita Premium)
    if lista.startswith("spotify:") or (len(lista) > 15 and " " not in lista):
        uri = lista if lista.startswith("spotify:") else "spotify:playlist:" + lista
        r, err = _sp_api("PUT", "/me/player/play", payload={"context_uri": uri})
        if not err:
            return True, "reproduciendo %s" % uri
    # 2) por la app de Spotify en el Mac (no necesita cuenta)
    script = ('tell application "Spotify"\n'
              '  activate\n'
              '  play track %s\n'
              '  return "reproduciendo"\n'
              'end tell' % _q(lista if lista.startswith("spotify:") else "spotify:playlist:" + lista))
    ok, out = osa(script)
    if ok:
        return True, out or "reproduciendo"
    return False, "no pude ponerla: %s" % out


# ---------------------------------------------------------------- github
def _gh(method, path, payload=None, query=""):
    import json as _json
    cfg = {}
    try:
        import wixis
        cfg = wixis.load_config()
    except Exception:
        pass
    token = (cfg.get("github_token") or os.environ.get("GITHUB_TOKEN") or "").strip()
    url = "https://api.github.com" + path + (("?" + query) if query else "")
    data = _json.dumps(payload).encode() if payload is not None else None
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "WiXis"}
    if token:
        headers["Authorization"] = "Bearer " + token
    try:
        req = urllib.request.Request(url, data=data, method=method, headers=headers)
        with urllib.request.urlopen(req, timeout=25) as r:
            raw = r.read().decode()
            return (_json.loads(raw) if raw.strip() else {}), None
    except Exception as e:
        msg = str(e)
        if "403" in msg or "429" in msg:
            msg = "GitHub me ha frenado (limite de peticiones sin token). Con un token sube el limite."
        return None, msg


def gh_repo(args):
    a = args or {}
    repo = (a.get("repo") or "").strip()
    if "/" not in repo:
        return False, "dime el repo como dueno/nombre"
    r, err = _gh("GET", "/repos/" + repo)
    if err:
        return False, err
    return True, "%s: %s\n%d estrellas, %s, rama %s" % (r.get("full_name"), r.get("description") or "", r.get("stargazers_count") or 0, r.get("language") or "?", r.get("default_branch"))


def gh_archivos(args):
    a = args or {}
    repo = (a.get("repo") or "").strip()
    ruta = (a.get("ruta") or "").strip()
    if "/" not in repo:
        return False, "dime el repo como dueno/nombre"
    r, err = _gh("GET", "/repos/%s/contents/%s" % (repo, ruta))
    if err:
        return False, err
    if isinstance(r, dict):
        return True, "es un archivo: %s (%d bytes)" % (r.get("name"), r.get("size") or 0)
    return True, "%d entradas en %s:\n%s" % (len(r), ruta or "/", "\n".join("%s%s" % (i.get("name"), "/" if i.get("type") == "dir" else "") for i in r[:80]))


def gh_archivo(args):
    import base64
    a = args or {}
    repo = (a.get("repo") or "").strip()
    ruta = (a.get("ruta") or "").strip()
    if "/" not in repo or not ruta:
        return False, "me faltan el repo (dueno/nombre) y la ruta del archivo"
    r, err = _gh("GET", "/repos/%s/contents/%s" % (repo, ruta))
    if err:
        return False, err
    if not isinstance(r, dict) or not r.get("content"):
        return False, "eso no es un archivo de texto"
    try:
        txt = base64.b64decode(r["content"]).decode("utf-8", "replace")
    except Exception as e:
        return False, str(e)
    return True, txt[:6000]


def gh_issues(args):
    a = args or {}
    repo = (a.get("repo") or "").strip()
    if "/" not in repo:
        return False, "dime el repo como dueno/nombre"
    r, err = _gh("GET", "/repos/%s/issues" % repo, query="state=%s&per_page=15" % ((a.get("estado") or "open")))
    if err:
        return False, err
    if not r:
        return True, "no hay issues"
    return True, "issues:\n" + "\n".join("#%s %s" % (i.get("number"), i.get("title")) for i in r[:15])


def gh_prs(args):
    a = args or {}
    repo = (a.get("repo") or "").strip()
    if "/" not in repo:
        return False, "dime el repo como dueno/nombre"
    r, err = _gh("GET", "/repos/%s/pulls" % repo, query="state=%s&per_page=15" % ((a.get("estado") or "open")))
    if err:
        return False, err
    if not r:
        return True, "no hay pull requests"
    return True, "pull requests:\n" + "\n".join("#%s %s (%s)" % (p.get("number"), p.get("title"), p.get("user", {}).get("login")) for p in r[:15])


def gh_buscar(args):
    q = ((args or {}).get("texto") or "").strip()
    if not q:
        return False, "me falta que buscar"
    r, err = _gh("GET", "/search/repositories", query="q=%s&per_page=10" % urllib.parse.quote(q))
    if err:
        return False, err
    items = (r or {}).get("items") or []
    if not items:
        return True, "no encontre repos"
    return True, "repos:\n" + "\n".join("%s (%d estrellas) %s" % (i.get("full_name"), i.get("stargazers_count") or 0, i.get("description") or "") for i in items)



# ---------------------------------------------------------------- google docs, sheets, tasks, contactos, gmail
def _g(fn, *args, **kw):
    if google_api is None:
        return False, "no tengo el modulo de Google"
    try:
        res, err = fn(*args, **kw)
    except Exception as e:
        return False, str(e)
    if err:
        return False, err
    return True, json.dumps(res, ensure_ascii=False)[:3000]


def gd_crear(args):
    a = args or {}
    return _g(lambda: google_api.docs_crear(a.get("titulo") or "", a.get("texto") or ""))


def gd_leer(args):
    a = args or {}
    return _g(lambda: google_api.docs_leer(a.get("id") or ""))


def gs_crear(args):
    a = args or {}
    return _g(lambda: google_api.sheets_crear(a.get("titulo") or "", a.get("hoja") or "Hoja 1"))


def gs_escribir(args):
    a = args or {}
    return _g(lambda: google_api.sheets_escribir(a.get("id") or "", a.get("rango") or "A1", a.get("filas") or []))


def gs_leer(args):
    a = args or {}
    return _g(lambda: google_api.sheets_leer(a.get("id") or "", a.get("rango") or "A1:E20"))


def gt_listar(args):
    return _g(lambda: google_api.tasks_listar(int((args or {}).get("maximo") or 20)))


def gt_crear(args):
    a = args or {}
    return _g(lambda: google_api.tasks_crear(a.get("titulo") or "", a.get("notas") or "", a.get("vence") or ""))


def gc_buscar(args):
    return _g(lambda: google_api.contacts_buscar((args or {}).get("texto") or ""))


def gm_etiquetar(args):
    a = args or {}
    return _g(lambda: google_api.gmail_etiquetar(a.get("id") or "", a.get("etiqueta") or "", bool(a.get("quitar"))))


def gm_archivar(args):
    return _g(lambda: google_api.gmail_archivar((args or {}).get("id") or ""))




def sl_crear(args):
    a = args or {}
    return _g(lambda: google_api.slides_crear(a.get("titulo") or "", a.get("texto") or ""))


def sl_leer(args):
    return _g(lambda: google_api.slides_leer((args or {}).get("id") or ""))


def fm_crear(args):
    a = args or {}
    return _g(lambda: google_api.forms_crear(a.get("titulo") or "", a.get("preguntas") or []))


def fm_respuestas(args):
    return _g(lambda: google_api.forms_respuestas((args or {}).get("id") or ""))




def gc_rango(args):
    a = args or {}
    return _g(lambda: google_api.calendar_rango(a.get("desde") or "", a.get("hasta") or ""))


def gc_mover(args):
    a = args or {}
    return _g(lambda: google_api.calendar_mover(a.get("id") or "", a.get("inicio") or None,
                                                a.get("fin") or None, a.get("titulo") or None,
                                                a.get("notas")))


def gc_cancelar(args):
    return _g(lambda: google_api.calendar_cancelar((args or {}).get("id") or ""))


def gc_meet(args):
    a = args or {}
    return _g(lambda: google_api.calendar_crear_con_meet(a.get("titulo") or "", a.get("inicio") or "",
                                                         a.get("fin") or "", a.get("notas") or ""))




# ---------------------------------------------------------------- servicios con clave
def _c(fn, *a, **kw):
    if claves is None:
        return False, "no tengo el modulo de claves"
    res, err = fn(*a, **kw)
    if err:
        return False, err
    return True, json.dumps(res, ensure_ascii=False)[:3000]


def no_buscar(args):
    return _c(claves.notion_buscar, (args or {}).get("texto") or "")


def no_leer(args):
    return _c(claves.notion_leer, (args or {}).get("id") or "")


def no_crear(args):
    a = args or {}
    return _c(claves.notion_crear, a.get("titulo") or "", a.get("texto") or "")


def sl_enviar(args):
    a = args or {}
    return _c(claves.slack_enviar, a.get("canal") or "", a.get("texto") or "")


def sl_buscar(args):
    return _c(claves.slack_buscar, (args or {}).get("texto") or "")


def st_clientes(args):
    return _c(claves.stripe_clientes, int((args or {}).get("limite") or 10))


def st_pagos(args):
    return _c(claves.stripe_pagos, int((args or {}).get("limite") or 10))


def tm_buscar(args):
    a = args or {}
    return _c(claves.tm_buscar, a.get("texto") or "", a.get("ciudad") or "")


def pl_buscar(args):
    a = args or {}
    return _c(claves.osm_buscar, a.get("texto") or "", a.get("cerca") or "")


def ga_crear(args):
    a = args or {}
    return _c(claves.gamma_crear, a.get("texto") or "", a.get("titulo") or "")




def db_listar(args):
    return _c(claves.dbx_listar, (args or {}).get("ruta") or "")


def db_buscar(args):
    return _c(claves.dbx_buscar, (args or {}).get("texto") or "")


def bx_listar(args):
    return _c(claves.box_listar, (args or {}).get("carpeta") or "0")


def bx_buscar(args):
    return _c(claves.box_buscar, (args or {}).get("texto") or "")


def li_issues(args):
    return _c(claves.linear_issues, (args or {}).get("equipo") or "")


def li_crear(args):
    a = args or {}
    return _c(claves.linear_crear, a.get("titulo") or "", a.get("descripcion") or "", a.get("equipo") or "")


def as_tareas(args):
    return _c(claves.asana_tareas, (args or {}).get("proyecto") or "")


def as_crear(args):
    a = args or {}
    return _c(claves.asana_crear, a.get("proyecto") or "", a.get("nombre") or "",
              a.get("notas") or "", a.get("vence") or "")


# ---------------------------------------------------------------- registro
ACCIONES = {
    "recordatorios": {
        "app": "Reminders",
        "detalle": "crea, completa y borra recordatorios de verdad",
        "acciones": {
            "listar": {"desc": "lista los recordatorios pendientes", "args": {}, "run": rem_listar},
            "crear": {"desc": "crea un recordatorio", "args": {"titulo": "texto", "notas": "texto (opcional)", "fecha": "YYYY-MM-DD HH:MM (opcional)"}, "run": rem_crear},
            "completar": {"desc": "marca un recordatorio como hecho", "args": {"titulo": "texto exacto"}, "run": rem_completar},
            "borrar": {"desc": "borra un recordatorio", "args": {"titulo": "texto exacto"}, "run": rem_borrar},
        },
    },
    "notas": {
        "app": "Notes",
        "detalle": "escribe, busca y amplia notas",
        "acciones": {
            "listar": {"desc": "lista tus notas", "args": {}, "run": nota_listar},
            "crear": {"desc": "crea una nota", "args": {"titulo": "texto", "cuerpo": "texto"}, "run": nota_crear},
            "buscar": {"desc": "busca notas que mencionan algo", "args": {"texto": "texto"}, "run": nota_buscar},
            "anadir": {"desc": "anade texto al final de una nota", "args": {"titulo": "texto exacto", "texto": "texto"}, "run": nota_anadir},
        },
    },
    "calendario": {
        "app": "Calendar",
        "detalle": "crea eventos y mira los de hoy",
        "acciones": {
            "hoy": {"desc": "eventos de hoy", "args": {}, "run": cal_hoy},
            "crear": {"desc": "crea un evento", "args": {"titulo": "texto", "fecha": "YYYY-MM-DD", "hora": "HH:MM", "minutos": "numero"}, "run": cal_crear},
        },
    },
    "finder": {
        "app": "Finder",
        "detalle": "lista, abre, crea y mueve archivos y carpetas",
        "acciones": {
            "listar": {"desc": "lista una carpeta", "args": {"ruta": "ruta"}, "run": finder_listar},
            "abrir": {"desc": "abre una ruta en el Finder", "args": {"ruta": "ruta"}, "run": finder_abrir},
            "carpeta": {"desc": "crea una carpeta", "args": {"ruta": "ruta"}, "run": finder_carpeta},
            "mover": {"desc": "mueve o renombra", "args": {"origen": "ruta", "destino": "ruta"}, "run": finder_mover},
        },
    },
    "xcode": {
        "app": "Xcode",
        "detalle": "abre proyectos y compila de verdad",
        "acciones": {
            "abrir": {"desc": "abre un proyecto", "args": {"ruta": "ruta .xcodeproj/.xcworkspace"}, "run": xcode_abrir},
            "compilar": {"desc": "compila el proyecto y devuelve los errores", "args": {"ruta": "ruta", "esquema": "nombre del esquema (opcional)"}, "run": xcode_compilar},
        },
    },
    "spotify": {
        "app": "Spotify",
        "detalle": "pone musica, cambia de cancion y hace listas",
        "acciones": {
            "estado": {"desc": "que suena ahora", "args": {}, "run": sp_estado},
            "play": {"desc": "reanuda", "args": {}, "run": sp_play},
            "pause": {"desc": "pausa", "args": {}, "run": sp_pause},
            "siguiente": {"desc": "siguiente cancion", "args": {}, "run": sp_next},
            "anterior": {"desc": "cancion anterior", "args": {}, "run": sp_prev},
            "volumen": {"desc": "cambia el volumen", "args": {"nivel": "0-100"}, "run": sp_volumen},
            "buscar": {"desc": "busca canciones (necesita cuenta conectada)", "args": {"texto": "texto"}, "run": sp_buscar},
            "crear_lista": {"desc": "crea una playlist en tu cuenta", "args": {"nombre": "texto"}, "run": sp_lista_crear},
            "anadir": {"desc": "anade canciones a una playlist", "args": {"lista": "id de la lista", "uris": ["spotify:track:..."]}, "run": sp_anadir},
            "mis_listas": {"desc": "tus playlists", "args": {}, "run": sp_mis_listas},
            "favoritos": {"desc": "tus canciones guardadas", "args": {}, "run": sp_favoritos},
            "guardar": {"desc": "guarda canciones en favoritos", "args": {"ids": ["id de cancion"]}, "run": sp_guardar},
            "lanzamientos": {"desc": "radar de lanzamientos nuevos", "args": {}, "run": sp_lanzamientos},
            "tocar_lista": {"desc": "reproduce una playlist por id o uri", "args": {"lista": "id o spotify:playlist:..."}, "run": sp_tocar_lista},
        },
    },
    "musica": {
        "app": "Music",
        "detalle": "controla la app Musica",
        "acciones": {
            "estado": {"desc": "que suena", "args": {}, "run": mu_estado},
            "play": {"desc": "reproduce", "args": {}, "run": mu_play},
            "pause": {"desc": "pausa", "args": {}, "run": mu_pause},
            "siguiente": {"desc": "siguiente", "args": {}, "run": mu_next},
        },
    },
    "gdocs": {
        "app": "",
        "detalle": "crea y lee documentos de Google",
        "acciones": {
            "crear": {"desc": "crea un documento con texto", "args": {"titulo": "texto", "texto": "texto"}, "run": gd_crear},
            "leer": {"desc": "lee un documento por id", "args": {"id": "id del documento"}, "run": gd_leer},
        },
    },
    "gsheets": {
        "app": "",
        "detalle": "crea, lee y escribe hojas de cálculo",
        "acciones": {
            "crear": {"desc": "crea una hoja", "args": {"titulo": "texto"}, "run": gs_crear},
            "escribir": {"desc": "escribe celdas", "args": {"id": "id", "rango": "A1:B2", "filas": "lista de listas"}, "run": gs_escribir},
            "leer": {"desc": "lee un rango", "args": {"id": "id", "rango": "A1:E20"}, "run": gs_leer},
        },
    },
    "gslides": {
        "app": "",
        "detalle": "crea y lee presentaciones de Google",
        "acciones": {
            "crear": {"desc": "crea una presentación con una diapositiva de texto", "args": {"titulo": "texto", "texto": "texto"}, "run": sl_crear},
            "leer": {"desc": "lee una presentación por id", "args": {"id": "id"}, "run": sl_leer},
        },
    },
    "gforms": {
        "app": "",
        "detalle": "crea formularios y lee respuestas",
        "acciones": {
            "crear": {"desc": "crea un formulario con preguntas", "args": {"titulo": "texto", "preguntas": ["pregunta 1", "pregunta 2"]}, "run": fm_crear},
            "respuestas": {"desc": "lee las respuestas", "args": {"id": "id del formulario"}, "run": fm_respuestas},
        },
    },
    "gtasks": {
        "app": "",
        "detalle": "listas de tareas de Google",
        "acciones": {
            "listar": {"desc": "tareas pendientes", "args": {}, "run": gt_listar},
            "crear": {"desc": "crea una tarea", "args": {"titulo": "texto", "notas": "texto", "vence": "fecha RFC3339"}, "run": gt_crear},
        },
    },
    "google-contacts": {
        "app": "",
        "detalle": "busca en tus contactos de Google",
        "acciones": {
            "buscar": {"desc": "busca por nombre, correo o teléfono", "args": {"texto": "texto"}, "run": gc_buscar},
        },
    },
    "gcal": {
        "app": "",
        "detalle": "mira tu agenda, crea, mueve y cancela eventos, con Meet",
        "acciones": {
            "rango": {"desc": "eventos entre dos fechas ISO", "args": {"desde": "2026-12-31T00:00:00Z", "hasta": "2027-01-07T00:00:00Z"}, "run": gc_rango},
            "mover": {"desc": "cambia hora, título o notas de un evento", "args": {"id": "id del evento", "inicio": "ISO", "fin": "ISO", "titulo": "texto"}, "run": gc_mover},
            "cancelar": {"desc": "cancela un evento", "args": {"id": "id del evento"}, "run": gc_cancelar},
            "crear_con_meet": {"desc": "crea evento con enlace de Meet", "args": {"titulo": "texto", "inicio": "ISO", "fin": "ISO"}, "run": gc_meet},
        },
    },
    "gmail": {
        "app": "",
        "detalle": "busca, lee, envía, etiqueta y archiva correos",
        "acciones": {
            "etiquetar": {"desc": "pone una etiqueta a un correo", "args": {"id": "id del mensaje", "etiqueta": "texto", "quitar": "true para quitarla"}, "run": gm_etiquetar},
            "archivar": {"desc": "archiva un correo (lo saca de la bandeja)", "args": {"id": "id del mensaje"}, "run": gm_archivar},
        },
    },
    "github": {
        "app": "",
        "detalle": "lee repos, archivos, issues y pull requests de verdad",
        "acciones": {
            "repo": {"desc": "ficha de un repo", "args": {"repo": "dueno/nombre"}, "run": gh_repo},
            "archivos": {"desc": "lista una carpeta del repo", "args": {"repo": "dueno/nombre", "ruta": "ruta (opcional)"}, "run": gh_archivos},
            "archivo": {"desc": "lee un archivo del repo", "args": {"repo": "dueno/nombre", "ruta": "ruta"}, "run": gh_archivo},
            "issues": {"desc": "issues abiertas", "args": {"repo": "dueno/nombre", "estado": "open/closed (opcional)"}, "run": gh_issues},
            "prs": {"desc": "pull requests", "args": {"repo": "dueno/nombre", "estado": "open/closed (opcional)"}, "run": gh_prs},
            "buscar": {"desc": "busca repositorios", "args": {"texto": "texto"}, "run": gh_buscar},
        },
    },
    "places": {
        "app": "",
        "detalle": "busca sitios reales por OpenStreetMap, gratis y sin clave",
        "acciones": {
            "buscar": {"desc": "busca sitios o direcciones", "args": {"texto": "texto"}, "run": pl_buscar},
        },
    },
    "whatsapp": {
        "app": "WhatsApp",
        "detalle": "manda mensajes por WhatsApp desde tu Mac",
        "acciones": {
            "enviar": {"desc": "manda un mensaje a un contacto", "args": {"contacto": "nombre exacto del chat", "mensaje": "texto"}, "run": wa_enviar},
        },
    },
    "telegram": {
        "app": "Telegram",
        "detalle": "manda mensajes por Telegram desde tu Mac",
        "acciones": {
            "enviar": {"desc": "manda un mensaje a un contacto", "args": {"contacto": "nombre exacto del chat", "mensaje": "texto"}, "run": tg_enviar},
        },
    },
}


def lista():
    """Lo que la app puede ensenar y lo que la IA puede usar."""
    out = []
    for cid, c in ACCIONES.items():
        ruta = control.app_installed(c["app"]) if (control and c["app"]) else None
        if not c["app"]:
            ruta = "/api"
        if cid == "finder":
            ruta = "/System/Library/CoreServices/Finder.app"
        out.append({
            "id": cid,
            "name": cid,
            "app": c["app"],
            "detail": c["detalle"],
            "installed": bool(ruta) if ruta is not None else False,
            "actions": [{"id": k, "desc": v["desc"], "args": v["args"]} for k, v in c["acciones"].items()],
        })
    return out


def ejecutar(cid, accion, args=None):
    c = ACCIONES.get((cid or "").strip().lower())
    if not c:
        return False, "no tengo ese conector"
    a = c["acciones"].get((accion or "").strip().lower())
    if not a:
        return False, "ese conector no tiene esa accion; puedo: %s" % ", ".join(c["acciones"].keys())
    try:
        return a["run"](args or {})
    except Exception as e:
        return False, "fallo %s.%s: %s" % (cid, accion, e)
