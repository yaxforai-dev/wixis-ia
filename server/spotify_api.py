"""Spotify con inicio de sesion de verdad (PKCE, sin secreto). El token se guarda en ~/.wixis."""
import base64
import hashlib
import json
import os
import secrets
import time
import urllib.parse
import urllib.request

TOKEN_PATH = os.path.expanduser("~/.wixis/spotify_token.json")
SCOPES = ("user-read-playback-state user-modify-playback-state user-read-currently-playing "
          "user-read-private playlist-read-private playlist-modify-public playlist-modify-private")
_pending = {}


def _load():
    try:
        with open(TOKEN_PATH, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def _save(data):
    try:
        os.makedirs(os.path.dirname(TOKEN_PATH), exist_ok=True)
        with open(TOKEN_PATH, "w", encoding="utf-8") as f:
            json.dump(data, f)
    except Exception:
        pass


DEFAULT_CLIENT_ID = "226b68f4d94e416abddd6587a417221e"


def client_id(cfg):
    return (cfg.get("spotify_client_id") or DEFAULT_CLIENT_ID).strip()


def status(cfg):
    cid = client_id(cfg)
    tok = _load()
    return {"client_id": bool(cid), "logged": bool(tok.get("refresh_token")),
            "email": tok.get("email") or "", "scopes": tok.get("scope") or ""}


def login_url(cfg, redirect):
    cid = client_id(cfg)
    if not cid:
        return None
    verifier = base64.urlsafe_b64encode(secrets.token_bytes(48)).decode().rstrip("=")
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    state = secrets.token_urlsafe(12)
    _pending[state] = {"verifier": verifier, "at": time.time()}
    params = {
        "client_id": cid,
        "response_type": "code",
        "redirect_uri": redirect,
        "code_challenge_method": "S256",
        "code_challenge": challenge,
        "state": state,
        "scope": SCOPES,
    }
    return "https://accounts.spotify.com/authorize?" + urllib.parse.urlencode(params)


def exchange(cfg, code, state, redirect):
    cid = client_id(cfg)
    pend = _pending.pop(state, None)
    if not cid or not pend:
        return False, "estado caducado"
    body = urllib.parse.urlencode({
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": redirect,
        "client_id": cid,
        "code_verifier": pend["verifier"],
    }).encode()
    req = urllib.request.Request("https://accounts.spotify.com/api/token", data=body,
                                 headers={"Content-Type": "application/x-www-form-urlencoded"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            data = json.loads(r.read().decode())
    except Exception as e:
        return False, str(e)
    if "refresh_token" not in data:
        return False, data.get("error_description") or "sin refresh token"
    _save({"refresh_token": data["refresh_token"], "scope": data.get("scope", ""),
           "at": time.time(), "access_token": data.get("access_token", ""),
           "expires_at": time.time() + int(data.get("expires_in", 3600))})
    return True, "ok"


def _access(cfg):
    tok = _load()
    if not tok.get("refresh_token"):
        return None
    if tok.get("access_token") and tok.get("expires_at", 0) > time.time() + 30:
        return tok["access_token"]
    cid = client_id(cfg)
    body = urllib.parse.urlencode({
        "grant_type": "refresh_token",
        "refresh_token": tok["refresh_token"],
        "client_id": cid,
    }).encode()
    req = urllib.request.Request("https://accounts.spotify.com/api/token", data=body,
                                 headers={"Content-Type": "application/x-www-form-urlencoded"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            data = json.loads(r.read().decode())
        tok["access_token"] = data.get("access_token", "")
        tok["expires_at"] = time.time() + int(data.get("expires_in", 3600))
        if data.get("refresh_token"):
            tok["refresh_token"] = data["refresh_token"]
        _save(tok)
        return tok["access_token"]
    except Exception:
        return None


def call(cfg, method, path, payload=None, query=""):
    token = _access(cfg)
    if not token:
        return None, "sin sesion"
    url = "https://api.spotify.com/v1" + path + (("?" + query) if query else "")
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method,
                                 headers={"Authorization": "Bearer " + token,
                                          "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            raw = r.read().decode()
            return (json.loads(raw) if raw.strip() else {}), None
    except Exception as e:
        return None, str(e)


def me(cfg):
    data, err = call(cfg, "GET", "/me")
    if err:
        return None, err
    return data, None


def control(cfg, action, query_text=None, lista=None):
    """play / pause / next / previous / current / buscar / añadir."""
    if action in ("añadir", "anadir", "add"):
        return add_to_playlist(cfg, query_text or "", lista)
    if action == "current":
        d, err = call(cfg, "GET", "/me/player/currently-playing")
        if err:
            return "No pude preguntar a Spotify: %s" % err
        if not d or not d.get("item"):
            return "Spotify no esta reproduciendo nada ahora mismo."
        it = d["item"]
        artistas = ", ".join(a["name"] for a in it.get("artists", []))
        return "Suena: %s — %s" % (it.get("name"), artistas)
    if action in ("play", "pause", "next", "previous"):
        if action == "play" and query_text:
            d, err = call(cfg, "GET", "/search", query=urllib.parse.urlencode(
                {"q": query_text, "type": "track", "limit": 1}))
            if err:
                return "No pude buscar en Spotify: %s" % err
            items = ((d or {}).get("tracks") or {}).get("items") or []
            if not items:
                return "No encontre eso en Spotify."
            uri = items[0]["uri"]
            _, err = call(cfg, "PUT", "/me/player/play", {"uris": [uri]})
            if err:
                return "Spotify no me dejo ponerlo: %s" % err
            return "Poniendo %s." % items[0]["name"]
        method = "PUT" if action in ("play", "pause") else "POST"
        path = {"play": "/me/player/play", "pause": "/me/player/pause",
                "next": "/me/player/next", "previous": "/me/player/previous"}[action]
        _, err = call(cfg, method, path, {} if method == "PUT" else None)
        if err:
            return "Spotify dijo: %s" % err
        return {"play": "Dale.", "pause": "Pausado.", "next": "Siguiente.",
                "previous": "Anterior."}[action]
    return "No entendi esa orden de Spotify."

def playlists(cfg):
    """Las listas del usuario, para poder elegir a cual añadir."""
    d, err = call(cfg, "GET", "/me/playlists", query="limit=50")
    if err:
        return None, err
    return [{"id": p["id"], "name": p["name"], "tracks": (p.get("tracks") or {}).get("total", 0)}
            for p in (d or {}).get("items", []) if p], None


def add_to_playlist(cfg, busqueda, lista=None):
    """Busca una cancion y la añade a una lista del usuario (la primera si no dice cual).

    La busqueda y añadir a una lista NO necesitan Premium: solo el control de reproduccion
    (play/pause/next) lo necesita. El endpoint bueno es /playlists/{id}/items; el antiguo
    /tracks esta marcado como obsoleto por Spotify.
    """
    d, err = call(cfg, "GET", "/search", query=urllib.parse.urlencode(
        {"q": busqueda, "type": "track", "limit": 1}))
    if err:
        return "No pude buscar en Spotify: %s" % err
    items = ((d or {}).get("tracks") or {}).get("items") or []
    if not items:
        return "No encontre esa cancion en Spotify."
    cancion = items[0]
    listas, err = playlists(cfg)
    if err:
        return "No pude ver tus listas: %s" % err
    if not listas:
        return "No tienes listas en Spotify."
    elegida = None
    if lista:
        clave = lista.strip().lower()
        for p in listas:
            if p["name"].strip().lower() == clave:
                elegida = p
                break
        if not elegida:
            for p in listas:
                if clave in p["name"].strip().lower():
                    elegida = p
                    break
    if not elegida:
        elegida = listas[0]
    _, err = call(cfg, "POST", "/playlists/%s/items" % elegida["id"], {"uris": [cancion["uri"]]})
    if err:
        return "Spotify no me dejo añadirla a %s: %s" % (elegida["name"], err)
    artistas = ", ".join(a["name"] for a in cancion.get("artists", []))
    return "Añadida %s — %s a %s." % (cancion.get("name"), artistas, elegida["name"])
