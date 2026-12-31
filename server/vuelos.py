"""Vuelos en vivo con OpenSky Network: gratis, sin clave y sin tarjeta.

Se consulta el estado real de los aviones (posicion, altitud, velocidad, rumbo)
y se puede filtrar por indicativo de vuelo o por una zona.
"""

import json
import urllib.error
import urllib.parse
import urllib.request


def _get(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": "WiXis/0.0 (asistente personal)"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read().decode("utf-8", "replace")
            return (json.loads(raw) if raw.strip() else {}), None
    except urllib.error.HTTPError as e:
        if e.code == 429:
            return None, "OpenSky me ha frenado por muchas peticiones seguidas; espera un poco"
        return None, "OpenSky respondio %s" % e.code
    except Exception as e:
        return None, str(e)


def _fila(s):
    return {"indicativo": (s[1] or "").strip(),
            "pais": s[2],
            "altitud_m": s[13] if s[13] is not None else s[7],
            "velocidad_m_s": s[9],
            "rumbo": s[10],
            "en_tierra": s[8],
            "lat": s[6], "lon": s[5]}


def buscar(texto, limite=10):
    """Busca aviones por indicativo (ej. IBE3172) o por pais si no hay coincidencia."""
    datos, err = _get("https://opensky-network.org/api/states/all")
    if err:
        return None, err
    estados = datos.get("states") or []
    if not estados:
        return None, "OpenSky no devolvio aviones ahora mismo"
    t = (texto or "").strip().upper().replace(" ", "")
    out = []
    for s in estados:
        ind = (s[1] or "").strip().upper()
        if t and t not in ind:
            continue
        out.append(_fila(s))
        if len(out) >= limite:
            break
    if not out and t:
        return None, "no encuentro ningun avion con %s ahora mismo (OpenSky solo da aviones que emiten ADS-B)" % texto
    if not t:
        out = [_fila(s) for s in estados[:limite]]
    return out, ""


def en_zona(lat_min, lat_max, lon_min, lon_max, limite=15):
    q = urllib.parse.urlencode({"lamin": lat_min, "lamax": lat_max, "lomin": lon_min, "lomax": lon_max})
    datos, err = _get("https://opensky-network.org/api/states/all?" + q)
    if err:
        return None, err
    estados = datos.get("states") or []
    if not estados:
        return None, "no hay aviones en esa zona ahora mismo"
    return [_fila(s) for s in estados[:limite]], ""
