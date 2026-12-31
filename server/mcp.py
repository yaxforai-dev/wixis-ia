"""Cliente MCP: habla con servidores MCP (Model Context Protocol) por HTTP.

Muchas apps que no tienen API publica si publican un servidor MCP. Con esto WiXis
puede listar sus herramientas y usarlas, con la cuenta del dueno y sin ser partner
de nadie.

Transporte: MCP "streamable HTTP" (JSON-RPC 2.0 por POST). Si el servidor contesta
con texto/eventos, se acepta igual. Todo lo que falla se cuenta tal cual.
"""

import json
import time
import urllib.error
import urllib.request

try:
    import wixis
except Exception:  # pragma: no cover
    wixis = None

# Servidores conocidos. auth: "token" = clave o token que se pega en la app,
# "oauth" = hay que entrar con la cuenta (se abre el navegador).
SERVIDORES = {
    "vidiq": {"nombre": "vidIQ", "url": "https://mcp.vidiq.com/mcp", "auth": "oauth", "verificado": True,
              "nota": "estadisticas de YouTube, Instagram y TikTok"},
    "mempipe": {"nombre": "Mempipe", "url": "https://api.mempipe.ai/mcp", "auth": "oauth", "verificado": False,
                "nota": "preguntar a tus documentos"},
    "clipy": {"nombre": "Clipy", "url": "https://clipy.online/mcp", "auth": "oauth", "verificado": False,
              "nota": "buscar en tus grabaciones de pantalla"},
    "kukini": {"nombre": "Kukini", "url": "https://kukiniapp.com/mcp", "auth": "oauth",
               "nota": "comidas y listas de casa"},
    "shelvio": {"nombre": "Shelvio", "url": "https://shelvio.ai/mcp", "auth": "oauth",
                "nota": "inventario de reventa y eBay"},
    "tabico": {"nombre": "Tabico", "url": "https://tabico.me/mcp", "auth": "oauth",
               "nota": "itinerarios de viaje"},
    "deal": {"nombre": "Deal.ai", "url": "https://deal.ai/mcp", "auth": "oauth", "verificado": True,
             "nota": "precios de tiendas de EE. UU."},
    "pethubble": {"nombre": "PetHubble", "url": "https://pethubble.com/mcp", "auth": "oauth",
                  "nota": "salud de tus mascotas"},
    "function": {"nombre": "Function Health", "url": "https://mcp.functionhealth.com/mcp", "auth": "oauth",
                 "nota": "analiticas y notas medicas"},
    "bodytrainer": {"nombre": "Body Trainer", "url": "https://mcp.bodytrainer.app/mcp", "auth": "oauth",
                    "nota": "comida, peso y entrenos"},
    "enshape": {"nombre": "Enshape", "url": "https://mcp.enshapeapp.com/mcp", "auth": "oauth",
                "nota": "diario de comida"},
    "accor": {"nombre": "ALL Accor", "url": "https://mcp.accor.com/mcp", "auth": "oauth",
              "nota": "buscar y reservar hoteles Accor"},
    "notion": {"nombre": "Notion", "url": "https://mcp.notion.com/mcp", "auth": "oauth", "verificado": True,
               "nota": "paginas y notas"},
    "linear": {"nombre": "Linear", "url": "https://mcp.linear.app/mcp", "auth": "oauth", "verificado": True,
               "nota": "issues y proyectos"},
    "asana": {"nombre": "Asana", "url": "https://mcp.asana.com/mcp", "auth": "oauth",
              "nota": "proyectos y tareas"},
}


def _cfg():
    try:
        return wixis.load_config() if wixis else {}
    except Exception:
        return {}


def _token(sid):
    """Token del servidor: vale tanto un texto pegado como lo que devuelve OAuth."""
    cfg = _cfg()
    claves = cfg.get("mcp_tokens") or {}
    if not isinstance(claves, dict):
        return ""
    v = claves.get(sid)
    if isinstance(v, str):
        return v.strip()
    if isinstance(v, dict):
        tok = (v.get("access_token") or "").strip()
        exp = v.get("expires_at") or 0
        if tok and exp and exp < time.time() + 60:
            try:
                import mcp_oauth
                if mcp_oauth.renovar(sid):
                    return _token(sid)
            except Exception:
                pass
        return tok
    return ""


def _post(url, payload, token="", timeout=25):
    data = json.dumps(payload).encode()
    headers = {"Content-Type": "application/json",
               "Accept": "application/json, text/event-stream",
               "User-Agent": "WiXis"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(url, data=data, method="POST", headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read().decode("utf-8", "replace")
            ctype = r.headers.get("Content-Type") or ""
            return _parse(raw, ctype), None
    except urllib.error.HTTPError as e:
        body = ""
        try:
            body = e.read().decode("utf-8", "replace")[:400]
        except Exception:
            pass
        if e.code in (401, 403):
            return None, "necesita_conectar"
        return None, "HTTP %s %s" % (e.code, body)
    except Exception as e:
        return None, str(e)


def _parse(raw, ctype):
    """Acepta JSON normal o respuestas SSE (data: {...})."""
    txt = (raw or "").strip()
    if not txt:
        return {}
    if "text/event-stream" in (ctype or "") or txt.startswith("event:") or txt.startswith("data:"):
        for line in txt.splitlines():
            line = line.strip()
            if line.startswith("data:"):
                chunk = line[5:].strip()
                if not chunk or chunk == "[DONE]":
                    continue
                try:
                    return json.loads(chunk)
                except Exception:
                    continue
        return {}
    try:
        return json.loads(txt)
    except Exception:
        return {"raw": txt[:2000]}


def _rpc(url, token, method, params=None, rid=1):
    payload = {"jsonrpc": "2.0", "id": rid, "method": method}
    if params is not None:
        payload["params"] = params
    return _post(url, payload, token=token)


def initialize(sid):
    s = SERVIDORES.get(sid)
    if not s:
        return None, "no tengo ese servidor"
    res, err = _rpc(s["url"], _token(sid), "initialize", {
        "protocolVersion": "2025-06-18",
        "capabilities": {},
        "clientInfo": {"name": "WiXis", "version": "0.0"},
    })
    if err:
        return None, err
    return res, None


def listar(sid):
    s = SERVIDORES.get(sid)
    if not s:
        return None, "no tengo ese servidor"
    tok = _token(sid)
    res, err = initialize(sid)
    if err:
        return None, err
    res2, err2 = _rpc(s["url"], tok, "tools/list", {}, rid=2)
    if err2:
        return None, err2
    tools = ((res2 or {}).get("result") or {}).get("tools") or []
    return [{"nombre": t.get("name"), "desc": (t.get("description") or "")[:160],
             "args": list(((t.get("inputSchema") or {}).get("properties") or {}).keys())} for t in tools], None


def llamar(sid, herramienta, args=None):
    s = SERVIDORES.get(sid)
    if not s:
        return False, "no tengo ese servidor"
    tok = _token(sid)
    init, err = initialize(sid)
    if err:
        return False, err
    res, err2 = _rpc(s["url"], tok, "tools/call",
                     {"name": herramienta, "arguments": args or {}}, rid=3)
    if err2:
        return False, err2
    r = (res or {}).get("result") or {}
    if r.get("isError"):
        return False, json.dumps(r)[:600]
    partes = []
    for c in (r.get("content") or []):
        if isinstance(c, dict):
            if c.get("type") == "text":
                partes.append(str(c.get("text") or ""))
            else:
                partes.append("[%s]" % c.get("type"))
    txt = "\n".join(p for p in partes if p).strip()
    if not txt:
        txt = json.dumps(r)[:1200]
    return True, txt[:4000]


def estado():
    """Lo que la app puede ensenar: servidores, si tienen token y su nota."""
    out = []
    for sid, s in SERVIDORES.items():
        tok = bool(_token(sid))
        out.append({"id": sid, "nombre": s["nombre"], "url": s["url"],
                    "auth": s["auth"], "nota": s["nota"],
                    "verificado": bool(s.get("verificado")),
                    "listo": tok if s["auth"] == "token" else False})
    return out
