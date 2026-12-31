# -*- coding: utf-8 -*-
"""Generador de QR minimo (byte mode, correccion L, versiones 1-6, mascara 0).
Solo libreria estandar. Devuelve una matriz de modulos."""

EC_L = {1: (7, 1, 19), 2: (10, 1, 34), 3: (15, 1, 55), 4: (20, 1, 80),
        5: (26, 1, 108), 6: (18, 2, 136)}
ALIGN = {1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34]}


def _rs_generator(n):
    g = [1]
    for i in range(n):
        # multiplicar por (x - a^i)
        ng = [0] * (len(g) + 1)
        for j, c in enumerate(g):
            ng[j] ^= c
            ng[j + 1] ^= _mul(c, _exp(i))
        g = ng
    return g


def _exp(i):
    # 2^i en GF(256)
    v = 1
    for _ in range(i % 255):
        v <<= 1
        if v & 0x100:
            v ^= 0x11D
    return v


def _mul(a, b):
    r = 0
    while b:
        if b & 1:
            r ^= a
        b >>= 1
        a <<= 1
        if a & 0x100:
            a ^= 0x11D
    return r


def _rs_ecc(data, n):
    g = _rs_generator(n)
    rem = list(data) + [0] * n
    for i in range(len(data)):
        c = rem[i]
        if c:
            for k, gc in enumerate(g):
                rem[i + k] ^= _mul(c, gc)
    return rem[len(data):]


def _bits(data):
    out = []
    for b in data:
        for i in range(7, -1, -1):
            out.append((b >> i) & 1)
    return out


def encode(text):
    raw = text.encode("utf-8")
    version = None
    for v in range(1, 7):
        ec, blocks, data_cw = EC_L[v]
        cap = data_cw * 8 - 4 - 8  # modo + contador de 8 bits
        if len(raw) * 8 <= cap:
            version = v
            break
    if version is None:
        raise ValueError("texto demasiado largo")
    ec, blocks, data_cw = EC_L[version]

    bits = [0, 1, 0, 0] + [(len(raw) >> i) & 1 for i in range(7, -1, -1)]
    bits += _bits(raw)
    # terminador y relleno
    bits += [0] * min(4, data_cw * 8 - len(bits))
    while len(bits) % 8:
        bits.append(0)
    cw = [int("".join(map(str, bits[i:i + 8])), 2) for i in range(0, len(bits), 8)]
    pad = [0xEC, 0x11]
    i = 0
    while len(cw) < data_cw:
        cw.append(pad[i % 2])
        i += 1

    per = data_cw // blocks
    data_blocks = [cw[i * per:(i + 1) * per] for i in range(blocks)]
    ecc_blocks = [_rs_ecc(b, ec) for b in data_blocks]
    inter = []
    for i in range(per):
        for b in data_blocks:
            inter.append(b[i])
    for i in range(ec):
        for b in ecc_blocks:
            inter.append(b[i])

    size = 21 + 4 * (version - 1)
    m = [[None] * size for _ in range(size)]

    def finder(r, c):
        for dr in range(-1, 8):
            for dc in range(-1, 8):
                rr, cc = r + dr, c + dc
                if 0 <= rr < size and 0 <= cc < size:
                    dark = (0 <= dr <= 6 and dc in (0, 6)) or (0 <= dc <= 6 and dr in (0, 6)) or (2 <= dr <= 4 and 2 <= dc <= 4)
                    m[rr][cc] = 1 if dark else 0
    finder(0, 0)
    finder(0, size - 7)
    finder(size - 7, 0)
    for i in range(8, size - 8):
        m[6][i] = 1 if i % 2 == 0 else 0
        m[i][6] = 1 if i % 2 == 0 else 0
    for ar in ALIGN[version]:
        for ac in ALIGN[version]:
            if (ar < 9 and ac < 9) or (ar < 9 and ac > size - 10) or (ar > size - 10 and ac < 9):
                continue
            for dr in range(-2, 3):
                for dc in range(-2, 3):
                    dark = max(abs(dr), abs(dc)) != 1
                    m[ar + dr][ac + dc] = 1 if dark else 0
    # zona de formato reservada
    for i in range(9):
        if m[8][i] is None:
            m[8][i] = 0
        if m[i][8] is None:
            m[i][8] = 0
    for i in range(8):
        m[8][size - 1 - i] = 0
        m[size - 1 - i][8] = 0
    m[size - 8][8] = 1

    data_bits = []
    for c in inter:
        data_bits += [(c >> i) & 1 for i in range(7, -1, -1)]

    idx = 0
    col = size - 1
    up = True
    while col > 0:
        if col == 6:
            col -= 1
        rows = range(size - 1, -1, -1) if up else range(size)
        for r in rows:
            for cc in (col, col - 1):
                if m[r][cc] is None:
                    bit = data_bits[idx] if idx < len(data_bits) else 0
                    idx += 1
                    if (r + cc) % 2 == 0:
                        bit ^= 1
                    m[r][cc] = bit
        up = not up
        col -= 2

    # formato: nivel L (01) + mascara 0
    fmt = [1, 1, 1, 0, 1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0]
    pos1 = [(8, 0), (8, 1), (8, 2), (8, 3), (8, 4), (8, 5), (8, 7), (8, 8),
            (7, 8), (5, 8), (4, 8), (3, 8), (2, 8), (1, 8), (0, 8)]
    for (r, c), b in zip(pos1, fmt):
        m[r][c] = b
    pos2 = [(size - 1, 8), (size - 2, 8), (size - 3, 8), (size - 4, 8), (size - 5, 8),
            (size - 6, 8), (size - 7, 8), (8, size - 8), (8, size - 7), (8, size - 6),
            (8, size - 5), (8, size - 4), (8, size - 3), (8, size - 2), (8, size - 1)]
    for (r, c), b in zip(pos2, fmt):
        m[r][c] = b
    return m


def svg(text, scale=6, margin=2, dark="#0a0a0e", light="#ffffff"):
    m = encode(text)
    n = len(m)
    dim = (n + margin * 2) * scale
    parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="{0}" height="{0}" viewBox="0 0 {0} {0}" shape-rendering="crispEdges">'.format(dim),
             '<rect width="{0}" height="{0}" fill="{1}"/>'.format(dim, light)]
    for r in range(n):
        for c in range(n):
            if m[r][c]:
                parts.append('<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>' % (
                    (c + margin) * scale, (r + margin) * scale, scale, scale, dark))
    parts.append("</svg>")
    return "".join(parts)
