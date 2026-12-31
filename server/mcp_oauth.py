"""Conectar servidores MCP con OAuth, sin pedirle nada raro al dueno.

Flujo estandar de MCP:
1. Se pregunta al servidor por su configuracion (.well-known/oauth-protected-resource).
2. Se pregunta al servidor de autorizacion por sus endpoints.
3. Se registra WiXis como cliente (registro dinamico) con la URL de vuelta local.
4. Se abre el navegador para que el dueno entre con SU cuenta y acepte.
5. Vuelve el codigo a 127.0.0.1, se canjea por token y se guarda.

Si algo de esto no existe en un servidor, se dice y no se finge.
"""

import base64
import hashlib
import json
import os
import secrets
import time
import urllib.error
import urllib.parse
import urllib.request

try:
    import mcp
    import wixis
except Exception:  # pragma: no cover
    mcp = None
    wixis = None

PENDIENTES = {}


def _get_json(url, timeout=15):
    req = urllib.request.Request(url, headers={"User-Agent": "WiXis", "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode() or "{}"), None
    except urllib.error.HTTPError as e:
        return None, "HTTP %s" % e.code
    except Exception as e:
        return None, str(e)


def _post_json(url, payload, timeout=20):
    data = json.dumps(payload).encode()
    req = urllib.request.Request(url, data=data, method="POST",
                                 headers={"Content-Type": "application/json",
                                          "Accept": "application/json",
                                          "User-Agent": "WiXis"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode() or "{}"), None
    except urllib.error.HTTPError as e:
        body = ""
        try:
            body = e.read().decode()[:300]
        except Exception:
            pass
        return None, "HTTP %s %s" % (e.code, body)
    except Exception as e:
        return None, str(e)


def descubrir(sid):
    """Devuelve (datos, error) con resource, authorization_servers y endpoints."""
    s = (mcp.SERVIDORES.get(sid) if mcp else None)
    if not s:
        return None, "no tengo ese servidor"
    base = s["url"][:-4] if s["url"].endswith("/mcp") else s["url"]
    meta, err = _get_json(base + "/.well-known/oauth-protected-resource")
    if err or not meta:
        meta, err = _get_json(base + "/.well-known/oauth-protected-resource/mcp")
    if err or not meta:
        return None, "ese servidor no publica su configuracion OAuth (%s)" % (err or "vacio")
    asu = (meta.get("authorization_servers") or [base])[0]
    asmeta, err2 = _get_json(asu.rstrip("/") + "/.well-known/oauth-authorization-server")
    if err2 or not asmeta:
        return None, "no pude leer los endpoints de autorizacion (%s)" % (err2 or "vacio")
    return {"resource": meta.get("resource") or s["url"],
            "scopes": meta.get("scopes_supported") or asmeta.get("scopes_supported") or [],
            "authorize": asmeta.get("authorization_endpoint"),
            "token": asmeta.get("token_endpoint"),
            "register": asmeta.get("registration_endpoint")}, None


def conectar(sid, redirect):
    """Prepara el registro y devuelve la URL a abrir en el navegador."""
    d, err = descubrir(sid)
    if err:
        return None, err
    if not d.get("register"):
        return None, "ese servidor no deja registrarse solo; habria que pedirle credenciales al dueno"
    client, err2 = _post_json(d["register"], {
        "client_name": "WiXis IA",
        "redirect_uris": [redirect],
        "grant_types": ["authorization_code", "refresh_token"],
        "response_types": ["code"],
        "token_endpoint_auth_method": "none",
        "scope": " ".join(d.get("scopes") or []),
    })
    if err2 or not client:
        return None, "no pude registrarme como cliente: %s" % (err2 or "vacio")
    verifier = base64.urlsafe_b64encode(os.urandom(48)).decode().rstrip("=")
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    state = secrets.token_urlsafe(16)
    PENDIENTES[state] = {"sid": sid, "verifier": verifier, "redirect": redirect,
                         "client_id": client.get("client_id"), "token": d.get("token"),
                         "ts": time.time()}
    q = {"response_type": "code", "client_id": client.get("client_id"),
         "redirect_uri": redirect, "state": state,
         "code_challenge": challenge, "code_challenge_method": "S256"}
    if d.get("scopes"):
        q["scope"] = " ".join(d["scopes"])
    if d.get("resource"):
        q["resource"] = d["resource"]
    return d["authorize"] + "?" + urllib.parse.urlencode(q), None


def terminar(state, code):
    """Canjea el codigo por token y lo guarda."""
    p = PENDIENTES.get(state)
    if not p:
        return False, "no tengo esa conexion pendiente (¿se reinicio el servidor?)"
    payload = {"grant_type": "authorization_code", "code": code,
               "redirect_uri": p["redirect"], "client_id": p["client_id"],
               "code_verifier": p["verifier"]}
    tok, err = _post_json(p["token"], payload)
    if err or not tok:
        return False, "no pude canjear el codigo: %s" % (err or "vacio")
    access = tok.get("access_token")
    if not access:
        return False, "el servidor no devolvio token"
    guardar(p["sid"], {"access_token": access,
                       "refresh_token": tok.get("refresh_token") or "",
                       "expires_at": int(time.time()) + int(tok.get("expires_in") or 3600),
                       "client_id": p["client_id"], "token_url": p["token"],
                       "redirect": p["redirect"]})
    PENDIENTES.pop(state, None)
    return True, "conectado"


def guardar(sid, datos):
    cfg = wixis.load_config() if wixis else {}
    tokens = cfg.get("mcp_tokens") or {}
    if not isinstance(tokens, dict):
        tokens = {}
    if isinstance(datos, str):
        tokens[sid] = {"access_token": datos, "expires_at": 0}
    else:
        tokens[sid] = datos
    cfg["mcp_tokens"] = tokens
    if wixis:
        wixis.save_config(cfg)


def renovar(sid):
    cfg = wixis.load_config() if wixis else {}
    t = (cfg.get("mcp_tokens") or {}).get(sid) or {}
    rt = t.get("refresh_token")
    if not rt or not t.get("token_url"):
        return False
    tok, err = _post_json(t["token_url"], {"grant_type": "refresh_token", "refresh_token": rt,
                                           "client_id": t.get("client_id")})
    if err or not tok or not tok.get("access_token"):
        return False
    t["access_token"] = tok["access_token"]
    t["expires_at"] = int(time.time()) + int(tok.get("expires_in") or 3600)
    if tok.get("refresh_token"):
        t["refresh_token"] = tok["refresh_token"]
    guardar(sid, t)
    return True


def estado():
    cfg = wixis.load_config() if wixis else {}
    tokens = cfg.get("mcp_tokens") or {}
    out = []
    for x in (mcp.estado() if mcp else []):
        t = tokens.get(x["id"]) or {}
        x["conectado"] = bool(t.get("access_token"))
        x["caduca"] = t.get("expires_at") or 0
        out.append(x)
    return out
