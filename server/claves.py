"""Conectores que funcionan con una clave que pega el dueno una vez.

Cada servicio guarda su clave en la config (campo claves). Si no hay clave, se
dice y no se finge. Todas las llamadas son a las APIs oficiales.
"""

import json
import urllib.error
import urllib.parse
import urllib.request

try:
    import wixis
except Exception:  # pragma: no cover
    wixis = None

SERVICIOS = {
    "notion": {"nombre": "Notion", "clave": "notion_token",
               "ayuda": "token de integracion (notion.so/my-integrations), y comparte la pagina con la integracion"},
    "slack": {"nombre": "Slack", "clave": "slack_token",
              "ayuda": "token de bot o de usuario con scopes chat:write y search:read"},
    "stripe": {"nombre": "Stripe", "clave": "stripe_key",
               "ayuda": "clave secreta (sk_live_ o sk_test_)"},
    "ticketmaster": {"nombre": "Ticketmaster", "clave": "ticketmaster_key",
                     "ayuda": "API key gratuita del portal de desarrolladores"},
    "osm": {"nombre": "Sitios (OpenStreetMap)", "clave": "",
            "ayuda": "gratis y sin clave; busca direcciones, sitios y horarios"},
    "gamma": {"nombre": "Gamma", "clave": "gamma_key",
              "ayuda": "API key de Gamma"},
    "dropbox": {"nombre": "Dropbox", "clave": "dropbox_token",
                "ayuda": "access token de una app de Dropbox (permisos files.metadata.read y files.content.write)"},
    "box": {"nombre": "Box", "clave": "box_token",
            "ayuda": "token de desarrollador de Box"},
    "linear": {"nombre": "Linear", "clave": "linear_key",
               "ayuda": "API key personal de Linear (Settings > API)"},
    "asana": {"nombre": "Asana", "clave": "asana_token",
              "ayuda": "token de Asana (Settings > Apps > Developer apps)"},
}


def _cfg():
    try:
        return wixis.load_config() if wixis else {}
    except Exception:
        return {}


def clave(sid):
    cfg = _cfg()
    c = (cfg.get("claves") or {})
    if isinstance(c, dict):
        return str(c.get(sid) or "").strip()
    return ""


def guardar(sid, valor):
    cfg = _cfg()
    c = cfg.get("claves") or {}
    if not isinstance(c, dict):
        c = {}
    c[sid] = (valor or "").strip()
    cfg["claves"] = c
    if wixis:
        wixis.save_config(cfg)


def estado():
    out = []
    for sid, s in SERVICIOS.items():
        out.append({"id": sid, "nombre": s["nombre"], "ayuda": s["ayuda"],
                    "listo": bool(clave(sid))})
    return out


def _req(url, method="GET", headers=None, body=None, timeout=25):
    data = json.dumps(body).encode() if body is not None else None
    h = {"User-Agent": "WiXis", "Accept": "application/json"}
    if body is not None:
        h["Content-Type"] = "application/json"
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read().decode("utf-8", "replace")
            return (json.loads(raw) if raw.strip() else {}), None
    except urllib.error.HTTPError as e:
        detalle = ""
        try:
            detalle = e.read().decode("utf-8", "replace")[:300]
        except Exception:
            pass
        if e.code in (401, 403):
            return None, "la clave no vale o le faltan permisos (%s) %s" % (e.code, detalle)
        return None, "el servicio respondio %s %s" % (e.code, detalle)
    except Exception as e:
        return None, str(e)


# ------------------------------------------------------------------ notion
def notion_buscar(texto):
    k = clave("notion")
    if not k:
        return None, "falta el token de Notion"
    body = {"query": texto or "", "page_size": 10}
    r, err = _req("https://api.notion.com/v1/search", "POST",
                  {"Authorization": "Bearer " + k, "Notion-Version": "2022-06-28"}, body)
    if err:
        return None, err
    out = []
    for it in (r.get("results") or []):
        titulo = ""
        props = it.get("properties") or {}
        for v in props.values():
            if v.get("type") == "title":
                titulo = "".join(t.get("plain_text", "") for t in (v.get("title") or []))
                break
        if not titulo:
            titulo = "".join(t.get("plain_text", "") for t in ((it.get("title") or [])))
        out.append({"id": it.get("id"), "titulo": titulo, "tipo": it.get("object")})
    return out, ""


def notion_leer(page_id):
    k = clave("notion")
    if not k:
        return None, "falta el token de Notion"
    bloques, err = _req("https://api.notion.com/v1/blocks/%s/children?page_size=50" % page_id, "GET",
                        {"Authorization": "Bearer " + k, "Notion-Version": "2022-06-28"})
    if err:
        return None, err
    lineas = []
    for b in (bloques.get("results") or []):
        rich = ((b.get("paragraph") or {}).get("rich_text")
                or (b.get("heading_1") or {}).get("rich_text")
                or (b.get("heading_2") or {}).get("rich_text")
                or (b.get("bulleted_list_item") or {}).get("rich_text") or [])
        txt = "".join(t.get("plain_text", "") for t in rich)
        if txt:
            lineas.append(txt)
    return {"id": page_id, "texto": "\n".join(lineas)[:4000]}, ""


def notion_crear(titulo, texto=""):
    k = clave("notion")
    if not k:
        return None, "falta el token de Notion"
    cfg = _cfg()
    padre = (cfg.get("claves") or {}).get("notion_page") or ""
    if not padre:
        return None, "falta la pagina donde crear (notion_page en la config)"
    body = {"parent": {"page_id": padre},
            "properties": {"title": [{"text": {"content": titulo or "Nota de WiXis"}}]},
            "children": [{"object": "block", "type": "paragraph",
                          "paragraph": {"rich_text": [{"type": "text", "text": {"content": texto or ""}}]}}] if texto else []}
    r, err = _req("https://api.notion.com/v1/pages", "POST",
                  {"Authorization": "Bearer " + k, "Notion-Version": "2022-06-28"}, body)
    if err:
        return None, err
    return {"id": r.get("id"), "url": r.get("url") or ""}, ""


# ------------------------------------------------------------------ slack
def slack_enviar(canal, texto):
    k = clave("slack")
    if not k:
        return None, "falta el token de Slack"
    if not canal or not texto:
        return None, "me faltan el canal y el texto"
    r, err = _req("https://slack.com/api/chat.postMessage", "POST",
                  {"Authorization": "Bearer " + k},
                  {"channel": canal, "text": texto})
    if err:
        return None, err
    if not r.get("ok"):
        return None, "slack dijo: %s" % r.get("error")
    return {"canal": canal, "ts": r.get("ts")}, ""


def slack_buscar(texto):
    k = clave("slack")
    if not k:
        return None, "falta el token de Slack"
    r, err = _req("https://slack.com/api/search.messages?query=%s&count=10" % urllib.parse.quote(texto or ""),
                  "GET", {"Authorization": "Bearer " + k})
    if err:
        return None, err
    if not r.get("ok"):
        return None, "slack dijo: %s" % r.get("error")
    msgs = ((r.get("messages") or {}).get("matches") or [])
    return [{"canal": m.get("channel", {}).get("name"), "texto": (m.get("text") or "")[:200],
             "de": m.get("username") or ""} for m in msgs[:10]], ""


# ------------------------------------------------------------------ stripe
def stripe_clientes(limite=10):
    k = clave("stripe")
    if not k:
        return None, "falta la clave de Stripe"
    r, err = _req("https://api.stripe.com/v1/customers?limit=%d" % limite, "GET",
                  {"Authorization": "Bearer " + k})
    if err:
        return None, err
    return [{"id": c.get("id"), "nombre": c.get("name") or "", "email": c.get("email") or ""}
            for c in (r.get("data") or [])], ""


def stripe_pagos(limite=10):
    k = clave("stripe")
    if not k:
        return None, "falta la clave de Stripe"
    r, err = _req("https://api.stripe.com/v1/payment_intents?limit=%d" % limite, "GET",
                  {"Authorization": "Bearer " + k})
    if err:
        return None, err
    return [{"id": p.get("id"), "estado": p.get("status"),
             "importe": (p.get("amount") or 0) / 100.0, "moneda": p.get("currency")}
            for p in (r.get("data") or [])], ""


# ------------------------------------------------------------------ ticketmaster
def tm_buscar(texto, ciudad=""):
    k = clave("ticketmaster")
    if not k:
        return None, "falta la clave de Ticketmaster"
    q = urllib.parse.urlencode({"apikey": k, "keyword": texto or "", "size": 10,
                                **({"city": ciudad} if ciudad else {})})
    r, err = _req("https://app.ticketmaster.com/discovery/v2/events.json?" + q)
    if err:
        return None, err
    evs = (((r.get("_embedded") or {}).get("events")) or [])
    out = []
    for e in evs:
        precios = ((e.get("priceRanges") or [{}])[0]) if e.get("priceRanges") else {}
        out.append({"nombre": e.get("name"),
                    "fecha": ((e.get("dates") or {}).get("start") or {}).get("localDate"),
                    "lugar": ((e.get("_embedded") or {}).get("venues") or [{}])[0].get("name") if e.get("_embedded") else "",
                    "desde": precios.get("min"), "moneda": precios.get("currency"),
                    "url": e.get("url")})
    return out, ""


# ------------------------------------------------------------------ sitios (OpenStreetMap)
def osm_buscar(texto, cerca=""):
    """Nominatim (OpenStreetMap). Gratis, sin clave. Su politica pide identificarse
    y no pasar de una peticion por segundo: aqui se hace una sola."""
    q = urllib.parse.urlencode({"q": texto or "", "format": "jsonv2", "addressdetails": 1,
                                "limit": 6, "accept-language": "es"})
    url = "https://nominatim.openstreetmap.org/search?" + q
    data, err = _req(url, "GET", {"User-Agent": "WiXis/0.0 (asistente personal; contacto: yax.for.ai@gmail.com)"})
    if err:
        return None, err
    out = []
    for r in (data if isinstance(data, list) else []):
        out.append({"nombre": r.get("name") or r.get("display_name", "").split(",")[0],
                    "direccion": r.get("display_name"),
                    "tipo": r.get("type"),
                    "lat": r.get("lat"), "lon": r.get("lon"),
                    "mapa": "https://www.openstreetmap.org/?mlat=%s&mlon=%s" % (r.get("lat"), r.get("lon"))})
    return out, ""




# ------------------------------------------------------------------ dropbox
def dbx_listar(ruta=""):
    k = clave("dropbox")
    if not k:
        return None, "falta el token de Dropbox"
    r, err = _req("https://api.dropboxapi.com/2/files/list_folder", "POST",
                  {"Authorization": "Bearer " + k},
                  {"path": ruta or "", "limit": 50})
    if err:
        return None, err
    return [{"nombre": e.get("name"), "tipo": e.get(".tag"), "ruta": e.get("path_display"),
             "modificado": e.get("server_modified")} for e in (r.get("entries") or [])], ""


def dbx_buscar(texto):
    k = clave("dropbox")
    if not k:
        return None, "falta el token de Dropbox"
    r, err = _req("https://api.dropboxapi.com/2/files/search_v2", "POST",
                  {"Authorization": "Bearer " + k},
                  {"query": texto or "", "options": {"max_results": 20}})
    if err:
        return None, err
    out = []
    for m in (r.get("matches") or []):
        md = ((m.get("metadata") or {}).get("metadata") or {})
        out.append({"nombre": md.get("name"), "ruta": md.get("path_display")})
    return out, ""


# ------------------------------------------------------------------ box
def box_listar(carpeta="0"):
    k = clave("box")
    if not k:
        return None, "falta el token de Box"
    r, err = _req("https://api.box.com/2.0/folders/%s/items?limit=50" % (carpeta or "0"), "GET",
                  {"Authorization": "Bearer " + k})
    if err:
        return None, err
    return [{"nombre": e.get("name"), "tipo": e.get("type"), "id": e.get("id"),
             "modificado": e.get("modified_at")} for e in (r.get("entries") or [])], ""


def box_buscar(texto):
    k = clave("box")
    if not k:
        return None, "falta el token de Box"
    r, err = _req("https://api.box.com/2.0/search?query=%s&limit=20" % urllib.parse.quote(texto or ""), "GET",
                  {"Authorization": "Bearer " + k})
    if err:
        return None, err
    return [{"nombre": e.get("name"), "tipo": e.get("type"), "id": e.get("id")} for e in (r.get("entries") or [])], ""


# ------------------------------------------------------------------ linear
def linear_graphql(query, variables=None):
    k = clave("linear")
    if not k:
        return None, "falta la API key de Linear"
    r, err = _req("https://api.linear.app/graphql", "POST",
                  {"Authorization": k}, {"query": query, "variables": variables or {}})
    if err:
        return None, err
    if r.get("errors"):
        return None, "linear dijo: %s" % str(r["errors"])[:300]
    return r.get("data"), ""


def linear_issues(equipo=""):
    q = """query($n:Int){ issues(first:$n, orderBy: updatedAt){ nodes { identifier title state { name } assignee { name } url } } }"""
    d, err = linear_graphql(q, {"n": 20})
    if err:
        return None, err
    nodos = ((d.get("issues") or {}).get("nodes") or [])
    return [{"id": n.get("identifier"), "titulo": n.get("title"),
             "estado": (n.get("state") or {}).get("name"),
             "quien": (n.get("assignee") or {}).get("name"), "url": n.get("url")} for n in nodos], ""


def linear_crear(titulo, descripcion="", equipo_id=""):
    q = """mutation($t:String!,$d:String,$team:String!){ issueCreate(input:{title:$t, description:$d, teamId:$team}){ success issue { identifier title url } } }"""
    d, err = linear_graphql(q, {"t": titulo, "d": descripcion, "team": equipo_id})
    if err:
        return None, err
    if not equipo_id:
        return None, "me falta el id del equipo de Linear (teamId)"
    issue = ((d.get("issueCreate") or {}).get("issue") or {})
    return {"id": issue.get("identifier"), "url": issue.get("url")}, ""


# ------------------------------------------------------------------ asana
def asana_tareas(proyecto=""):
    k = clave("asana")
    if not k:
        return None, "falta el token de Asana"
    if proyecto:
        url = "https://app.asana.com/api/1.0/projects/%s/tasks?opt_fields=name,completed,due_on,assignee.name&limit=50" % proyecto
    else:
        url = "https://app.asana.com/api/1.0/tasks?assignee=me&workspace=me&opt_fields=name,completed,due_on&limit=50"
    r, err = _req(url, "GET", {"Authorization": "Bearer " + k})
    if err:
        return None, err
    return [{"id": t.get("gid"), "nombre": t.get("name"), "hecha": t.get("completed"),
             "vence": t.get("due_on")} for t in (r.get("data") or [])], ""


def asana_crear(proyecto, nombre, notas="", vence=""):
    k = clave("asana")
    if not k:
        return None, "falta el token de Asana"
    if not proyecto:
        return None, "me falta el id del proyecto de Asana"
    body = {"data": {"name": nombre, "notes": notas, "projects": [proyecto]}}
    if vence:
        body["data"]["due_on"] = vence
    r, err = _req("https://app.asana.com/api/1.0/tasks", "POST",
                  {"Authorization": "Bearer " + k}, body)
    if err:
        return None, err
    d = r.get("data") or {}
    return {"id": d.get("gid"), "nombre": d.get("name")}, ""

# ------------------------------------------------------------------ gamma
def gamma_crear(texto, titulo=""):
    k = clave("gamma")
    if not k:
        return None, "falta la clave de Gamma"
    r, err = _req("https://api.gamma.app/v1/generations", "POST",
                  {"Authorization": "Bearer " + k},
                  {"inputText": texto or "", "title": titulo or "Presentación de WiXis",
                   "format": "presentation"})
    if err:
        return None, err
    return {"id": r.get("id") or r.get("generationId"), "estado": r.get("status") or ""}, ""
