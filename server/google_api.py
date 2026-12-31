#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gmail, Calendar y Drive de verdad, con el token OAuth del duenyo.

Solo libreria estandar. Guarda el token en ~/.wixis/google_token.json y lo
refresca solo. Si Google no da un permiso, se dice tal cual.
"""

import base64
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from email.mime.text import MIMEText

HOME = os.environ.get("WIXIS_HOME") or os.path.join(os.path.expanduser("~"), ".wixis")
TOKEN_PATH = os.path.join(HOME, "google_token.json")

SCOPES = [
    "openid",
    "email",
    "profile",
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/calendar.events",
    "https://www.googleapis.com/auth/drive.file",
    "https://www.googleapis.com/auth/documents",
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/tasks",
    "https://www.googleapis.com/auth/contacts.readonly",
    "https://www.googleapis.com/auth/gmail.modify",
    "https://www.googleapis.com/auth/presentations",
    "https://www.googleapis.com/auth/forms.body",
    "https://www.googleapis.com/auth/forms.responses.readonly",
]

SCOPE_TEXT = " ".join(SCOPES)


def load_tokens():
    try:
        with open(TOKEN_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def save_tokens(data):
    try:
        os.makedirs(HOME, exist_ok=True)
        with open(TOKEN_PATH, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        try:
            os.chmod(TOKEN_PATH, 0o600)
        except Exception:
            pass
        return True
    except Exception:
        return False


def clear_tokens():
    try:
        os.remove(TOKEN_PATH)
    except Exception:
        pass


def save_from_exchange(tok, email):
    data = {
        "email": email,
        "access_token": tok.get("access_token") or "",
        "refresh_token": tok.get("refresh_token") or "",
        "expires_at": time.time() + int(tok.get("expires_in") or 3500),
        "scope": tok.get("scope") or SCOPE_TEXT,
    }
    return save_tokens(data)


def _refresh(tokens):
    try:
        base = os.path.dirname(os.path.abspath(__file__))
        with open(os.path.join(base, "privado", "google_oauth.json"), "r", encoding="utf-8") as f:
            creds = json.load(f)
        cid = creds.get("client_id") or ""
        sec = creds.get("client_secret") or ""
    except Exception:
        cid, sec = "", ""
    if not (cid and sec):
        return None, "falta el cliente de google"
    data = urllib.parse.urlencode({
        "client_id": cid,
        "client_secret": sec,
        "refresh_token": tokens.get("refresh_token") or "",
        "grant_type": "refresh_token",
    }).encode()
    req = urllib.request.Request("https://oauth2.googleapis.com/token", data=data,
                                 headers={"Content-Type": "application/x-www-form-urlencoded"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            tok = json.loads(r.read().decode())
    except Exception as e:
        return None, "google no renovo el permiso: %s" % e
    tokens["access_token"] = tok.get("access_token") or ""
    tokens["expires_at"] = time.time() + int(tok.get("expires_in") or 3500)
    save_tokens(tokens)
    return tokens["access_token"], ""


def access_token():
    tokens = load_tokens()
    if not tokens.get("refresh_token") and not tokens.get("access_token"):
        return None, "todavia no has entrado con google"
    if tokens.get("access_token") and tokens.get("expires_at", 0) > time.time() + 90:
        return tokens["access_token"], ""
    if tokens.get("refresh_token"):
        return _refresh(tokens)
    return tokens.get("access_token"), ""


def status():
    tokens = load_tokens()
    return {
        "email": tokens.get("email") or "",
        "ok": bool(tokens.get("refresh_token") or tokens.get("access_token")),
        "scope": tokens.get("scope") or "",
    }


def _api(method, url, body=None, ctype="application/json", raw=None):
    token, err = access_token()
    if not token:
        return None, err or "sin permiso de google"
    headers = {"Authorization": "Bearer " + token}
    data = None
    if raw is not None:
        data = raw
        headers["Content-Type"] = ctype
    elif body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=45) as r:
            text = r.read().decode("utf-8", "replace")
            return (json.loads(text) if text.strip() else {}), ""
    except urllib.error.HTTPError as e:
        try:
            detail = e.read().decode("utf-8", "replace")[:600]
        except Exception:
            detail = ""
        if e.code == 403 and "insufficient" in detail.lower():
            return None, ("a google le falta un permiso: vuelve a entrar con google y acepta todos los permisos. "
                          "Detalle: " + detail)
        if e.code == 401:
            clear_tokens()
            return None, "google ya no acepta el permiso guardado: hay que volver a entrar con google"
        return None, "google respondio %s: %s" % (e.code, detail)
    except Exception as e:
        return None, "no pude hablar con google: %s" % e


# ------------------------------------------------------------------ gmail

def gmail_list(query="", limit=8):
    q = urllib.parse.quote(query or "")
    url = ("https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=%d" % int(limit))
    if q:
        url += "&q=" + q
    data, err = _api("GET", url)
    if err:
        return err
    ids = [m.get("id") for m in (data.get("messages") or [])]
    if not ids:
        return "No hay correos que coincidan."
    out = []
    for mid in ids[:limit]:
        msg, err2 = _api("GET", "https://gmail.googleapis.com/gmail/v1/users/me/messages/%s"
                                "?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date" % mid)
        if err2:
            continue
        headers = {h.get("name"): h.get("value") for h in
                   ((msg.get("payload") or {}).get("headers") or [])}
        out.append("%s | %s | %s | id %s" % (headers.get("Date", ""), headers.get("From", ""),
                                             headers.get("Subject", ""), mid))
    return "Correos:\n" + "\n".join(out)


def gmail_read(mid):
    if not mid:
        return "Falta el id del correo."
    msg, err = _api("GET", "https://gmail.googleapis.com/gmail/v1/users/me/messages/%s?format=full" % mid)
    if err:
        return err

    def walk(part):
        text = ""
        if part.get("mimeType", "").startswith("text/plain"):
            data = (part.get("body") or {}).get("data")
            if data:
                text += base64.urlsafe_b64decode(data + "=" * (-len(data) % 4)).decode("utf-8", "replace")
        for sub in part.get("parts") or []:
            text += walk(sub)
        return text

    body = walk(msg.get("payload") or {}).strip()
    headers = {h.get("name"): h.get("value") for h in ((msg.get("payload") or {}).get("headers") or [])}
    return "De: %s\nAsunto: %s\nFecha: %s\n\n%s" % (
        headers.get("From", ""), headers.get("Subject", ""), headers.get("Date", ""), body[:6000])


def gmail_send(to, subject, body):
    if not to:
        return "Falta a quien."
    raw_msg = MIMEText(body or "", "plain", "utf-8")
    raw_msg["To"] = to
    raw_msg["Subject"] = subject or "(sin asunto)"
    raw = base64.urlsafe_b64encode(raw_msg.as_bytes()).decode()
    data, err = _api("POST", "https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {"raw": raw})
    if err:
        return err
    return "Correo enviado a %s. id %s" % (to, data.get("id", ""))


# ------------------------------------------------------------------ calendar

def calendar_list(limit=10):
    now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    url = ("https://www.googleapis.com/calendar/v3/calendars/primary/events"
           "?singleEvents=true&orderBy=startTime&maxResults=%d&timeMin=%s" % (int(limit), urllib.parse.quote(now)))
    data, err = _api("GET", url)
    if err:
        return err
    items = data.get("items") or []
    if not items:
        return "No tienes eventos próximos."
    lines = []
    for e in items:
        start = (e.get("start") or {}).get("dateTime") or (e.get("start") or {}).get("date") or ""
        lines.append("%s | %s | id %s" % (start, e.get("summary") or "(sin título)", e.get("id", "")))
    return "Próximos eventos:\n" + "\n".join(lines)


def calendar_create(title, start, end, notes=""):
    if not (title and start):
        return "Faltan el título o la hora de inicio."
    if "T" not in start:
        return "La hora de inicio tiene que ser tipo 2026-12-31T20:00:00."
    if not end:
        end = start
    body = {
        "summary": title,
        "description": notes or "",
        "start": {"dateTime": start, "timeZone": time.strftime("%Z") or "Europe/Madrid"},
        "end": {"dateTime": end, "timeZone": time.strftime("%Z") or "Europe/Madrid"},
    }
    data, err = _api("POST", "https://www.googleapis.com/calendar/v3/calendars/primary/events", body)
    if err:
        return err
    return "Evento creado: %s (%s)." % (title, data.get("htmlLink", ""))


# ------------------------------------------------------------------ drive

def drive_list(query="", limit=12):
    q = "trashed=false"
    if query:
        q = "trashed=false and name contains '%s'" % query.replace("'", "")
    url = ("https://www.googleapis.com/drive/v3/files?pageSize=%d&orderBy=modifiedTime desc&q=%s"
           "&fields=files(id,name,mimeType,modifiedTime,size)" % (int(limit), urllib.parse.quote(q)))
    data, err = _api("GET", url)
    if err:
        return err
    files = data.get("files") or []
    if not files:
        return "No hay archivos que coincidan."
    lines = ["%s | %s | %s | id %s" % (f.get("modifiedTime", ""), f.get("name", ""),
                                       f.get("mimeType", ""), f.get("id", "")) for f in files]
    return "Archivos en Drive:\n" + "\n".join(lines)


def drive_upload(path, name=None):
    if not path:
        return "Falta la ruta del archivo."
    full = os.path.expanduser(path)
    if not os.path.exists(full):
        return "No encuentro el archivo %s." % path
    try:
        with open(full, "rb") as f:
            content = f.read()
    except Exception as e:
        return "No pude leer el archivo: %s" % e
    meta = {"name": name or os.path.basename(full)}
    boundary = "wixis" + base64.urlsafe_b64encode(os.urandom(9)).decode().strip("=")
    head = ("--%s\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n%s\r\n"
            "--%s\r\nContent-Type: application/octet-stream\r\n\r\n" % (boundary, json.dumps(meta), boundary)).encode()
    tail = ("\r\n--%s--\r\n" % boundary).encode()
    body = head + content + tail
    data, err = _api("POST", "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
                     raw=body, ctype="multipart/related; boundary=%s" % boundary)
    if err:
        return err
    return "Subido a Drive: %s (id %s)." % (meta["name"], data.get("id", ""))


# ------------------------------------------------------------------ docs, sheets, tasks, contactos

DOCS = "https://docs.googleapis.com/v1"
SHEETS = "https://sheets.googleapis.com/v4"
TASKS = "https://tasks.googleapis.com/tasks/v1"
PEOPLE = "https://people.googleapis.com/v1"


def docs_crear(titulo, texto=""):
    doc, err = _api("POST", DOCS + "/documents", body={"title": titulo or "Documento de WiXis"})
    if err:
        return None, err
    did = doc.get("documentId")
    if texto and did:
        _api("POST", DOCS + "/documents/%s:batchUpdate" % did,
             body={"requests": [{"insertText": {"location": {"index": 1}, "text": texto}}]})
    return {"id": did, "url": "https://docs.google.com/document/d/%s/edit" % did}, ""


def docs_leer(doc_id):
    doc, err = _api("GET", DOCS + "/documents/" + doc_id)
    if err:
        return None, err
    partes = []
    for el in (doc.get("body") or {}).get("content") or []:
        for run in ((el.get("paragraph") or {}).get("elements") or []):
            t = ((run.get("textRun") or {}).get("content") or "")
            if t:
                partes.append(t)
    return {"titulo": (doc.get("title") or ""), "texto": "".join(partes)[:6000]}, ""


def sheets_crear(titulo, hoja="Hoja 1"):
    ss, err = _api("POST", SHEETS + "/spreadsheets",
                   body={"properties": {"title": titulo or "Hoja de WiXis"},
                         "sheets": [{"properties": {"title": hoja}}]})
    if err:
        return None, err
    sid = ss.get("spreadsheetId")
    return {"id": sid, "url": "https://docs.google.com/spreadsheets/d/%s/edit" % sid}, ""


def sheets_escribir(sheet_id, rango, filas):
    r = rango or "A1"
    body = {"values": filas if isinstance(filas, list) else [[filas]]}
    res, err = _api("PUT", SHEETS + "/spreadsheets/%s/values/%s?valueInputOption=RAW" % (sheet_id, urllib.parse.quote(r)), body=body)
    if err:
        return None, err
    return {"actualizadas": (res or {}).get("updatedCells") or 0}, ""


def sheets_leer(sheet_id, rango="A1:E20"):
    res, err = _api("GET", SHEETS + "/spreadsheets/%s/values/%s" % (sheet_id, urllib.parse.quote(rango or "A1:E20")))
    if err:
        return None, err
    return {"filas": (res or {}).get("values") or []}, ""


def tasks_listar(maximo=20):
    res, err = _api("GET", TASKS + "/lists/@default/tasks?maxResults=%d" % maximo)
    if err:
        return None, err
    return [{"id": t.get("id"), "titulo": t.get("title"), "hecha": t.get("status") == "completed",
             "vence": t.get("due")} for t in (res.get("items") or [])], ""


def tasks_crear(titulo, notas="", vence=""):
    body = {"title": titulo}
    if notas:
        body["notes"] = notas
    if vence:
        body["due"] = vence
    res, err = _api("POST", TASKS + "/lists/@default/tasks", body=body)
    if err:
        return None, err
    return {"id": res.get("id"), "titulo": res.get("title")}, ""


def contacts_buscar(texto, limite=10):
    res, err = _api("GET", PEOPLE + "/people:searchContacts?query=%s&readMask=names,emailAddresses,phoneNumbers&pageSize=%d"
                    % (urllib.parse.quote(texto or ""), limite))
    if err:
        return None, err
    out = []
    for r in (res.get("results") or []):
        p = r.get("person") or {}
        nombre = ((p.get("names") or [{}])[0]).get("displayName") or ""
        mails = [e.get("value") for e in (p.get("emailAddresses") or [])]
        tels = [t.get("value") for t in (p.get("phoneNumbers") or [])]
        out.append({"nombre": nombre, "emails": mails, "telefonos": tels})
    return out, ""


def gmail_etiquetar(mid, etiqueta, quitar=False):
    labels, err = _api("GET", "https://gmail.googleapis.com/gmail/v1/users/me/labels")
    if err:
        return None, err
    lid = None
    for l in (labels.get("labels") or []):
        if (l.get("name") or "").lower() == (etiqueta or "").lower():
            lid = l.get("id")
            break
    if not lid:
        nuevo, err2 = _api("POST", "https://gmail.googleapis.com/gmail/v1/users/me/labels",
                           body={"name": etiqueta, "labelListVisibility": "labelShow",
                                 "messageListVisibility": "show"})
        if err2:
            return None, err2
        lid = nuevo.get("id")
    body = {"removeLabelIds": [lid]} if quitar else {"addLabelIds": [lid]}
    res, err3 = _api("POST", "https://gmail.googleapis.com/gmail/v1/users/me/messages/%s/modify" % mid, body=body)
    if err3:
        return None, err3
    return {"id": mid, "etiqueta": etiqueta}, ""


def gmail_archivar(mid):
    res, err = _api("POST", "https://gmail.googleapis.com/gmail/v1/users/me/messages/%s/modify" % mid,
                    body={"removeLabelIds": ["INBOX"]})
    if err:
        return None, err
    return {"id": mid, "archivado": True}, ""


SLIDES = "https://slides.googleapis.com/v1"
FORMS = "https://forms.googleapis.com/v1"


def slides_crear(titulo, texto=""):
    pres, err = _api("POST", SLIDES + "/presentations", body={"title": titulo or "Presentación de WiXis"})
    if err:
        return None, err
    pid = pres.get("presentationId")
    if texto and pid:
        # una diapositiva con el texto, en el patrón de título y cuerpo
        slide_id = "wixis_slide_1"
        _api("POST", SLIDES + "/presentations/%s:batchUpdate" % pid, body={"requests": [
            {"createSlide": {"objectId": slide_id, "slideLayoutReference": {"predefinedLayout": "TITLE_AND_BODY"}}}]})
        page = next((s for s in (pres.get("slides") or []) if s.get("objectId") == slide_id), None)
        ids = []
        for el in ((page or {}).get("pageElements") or []):
            if el.get("shape"):
                ids.append(el.get("objectId"))
        if ids:
            _api("POST", SLIDES + "/presentations/%s:batchUpdate" % pid, body={"requests": [
                {"insertText": {"objectId": ids[0], "text": texto}}]})
    return {"id": pid, "url": "https://docs.google.com/presentation/d/%s/edit" % pid}, ""


def slides_leer(pid):
    pres, err = _api("GET", SLIDES + "/presentations/" + pid)
    if err:
        return None, err
    partes = []
    for s in (pres.get("slides") or []):
        for el in (s.get("pageElements") or []):
            txt = ((el.get("shape") or {}).get("text") or {})
            for e in (txt.get("textElements") or []):
                t = ((e.get("textRun") or {}).get("content") or "")
                if t.strip():
                    partes.append(t.strip())
    return {"titulo": (pres.get("title") or ""), "texto": "\n".join(partes)[:4000],
            "diapositivas": len(pres.get("slides") or [])}, ""


def forms_crear(titulo, preguntas=None):
    f, err = _api("POST", FORMS + "/forms", body={"info": {"title": titulo or "Formulario de WiXis",
                                                          "documentTitle": titulo or "Formulario de WiXis"}})
    if err:
        return None, err
    fid = f.get("formId")
    hechas = 0
    for p in (preguntas or []):
        if not isinstance(p, str) or not p.strip():
            continue
        _api("POST", FORMS + "/forms/%s:batchUpdate" % fid, body={"requests": [{
            "createItem": {"item": {"title": p, "questionItem": {"question": {"required": False,
                          "textQuestion": {"paragraph": False}}}}, "location": {"index": hechas}}}]})
        hechas += 1
    return {"id": fid, "url": (f.get("responderUri") or ""), "preguntas": hechas}, ""


def forms_respuestas(fid):
    r, err = _api("GET", FORMS + "/forms/%s/responses" % fid)
    if err:
        return None, err
    return {"respuestas": (r or {}).get("responses") or []}, ""


CAL = "https://www.googleapis.com/calendar/v3/calendars/primary/events"


def calendar_rango(desde, hasta, limite=25):
    """Eventos entre dos fechas ISO (2026-12-31T00:00:00Z)."""
    q = urllib.parse.urlencode({"timeMin": desde, "timeMax": hasta, "singleEvents": "true",
                                "orderBy": "startTime", "maxResults": limite})
    data, err = _api("GET", CAL + "?" + q)
    if err:
        return None, err
    out = []
    for e in (data.get("items") or []):
        start = (e.get("start") or {}).get("dateTime") or (e.get("start") or {}).get("date") or ""
        out.append({"id": e.get("id"), "titulo": e.get("summary") or "",
                    "inicio": start, "fin": (e.get("end") or {}).get("dateTime") or (e.get("end") or {}).get("date") or "",
                    "enlace": e.get("htmlLink") or "", "meet": e.get("hangoutLink") or ""})
    return out, ""


def calendar_mover(event_id, start=None, end=None, titulo=None, notas=None):
    body = {}
    if start:
        body["start"] = {"dateTime": start, "timeZone": time.strftime("%Z") or "Europe/Madrid"}
        if end:
            body["end"] = {"dateTime": end, "timeZone": time.strftime("%Z") or "Europe/Madrid"}
    if titulo:
        body["summary"] = titulo
    if notas is not None:
        body["description"] = notas
    if not body:
        return None, "no me diste nada que cambiar"
    data, err = _api("PATCH", CAL + "/" + event_id, body)
    if err:
        return None, err
    return {"id": event_id, "titulo": data.get("summary") or "", "enlace": data.get("htmlLink") or ""}, ""


def calendar_cancelar(event_id):
    _, err = _api("DELETE", CAL + "/" + event_id)
    if err:
        return None, err
    return {"id": event_id, "cancelado": True}, ""


def calendar_crear_con_meet(titulo, start, end, notas=""):
    body = {
        "summary": titulo,
        "description": notas or "",
        "start": {"dateTime": start, "timeZone": time.strftime("%Z") or "Europe/Madrid"},
        "end": {"dateTime": end or start, "timeZone": time.strftime("%Z") or "Europe/Madrid"},
        "conferenceData": {"createRequest": {"requestId": "wixis-%d" % int(time.time()),
                                             "conferenceSolutionKey": {"type": "hangoutsMeet"}}},
    }
    data, err = _api("POST", CAL + "?conferenceDataVersion=1", body)
    if err:
        return None, err
    return {"id": data.get("id"), "enlace": data.get("htmlLink") or "",
            "meet": data.get("hangoutLink") or ""}, ""
