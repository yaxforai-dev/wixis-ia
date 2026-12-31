#!/usr/bin/env python3
"""Comprueba el proyecto antes de comprimir, resolviendo la RUTA COMPLETA de cada referencia
a traves del arbol de grupos (sourceTree y padres), no solo el nombre del fichero."""
import os, re, sys

raiz = os.path.dirname(os.path.abspath(__file__))
proj = open(os.path.join(raiz, 'WiXis.xcodeproj', 'project.pbxproj')).read()
fallos = []

# --- referencias: id -> (path, sourceTree)
refs = {}
for m in re.finditer(r'\t\t(AB[0-9A-F]{22}) /\* [^*]+ \*/ = \{isa = PBXFileReference;[^\n]*?path = ("?[^";]+"?);[^\n]*?sourceTree = ("?[^";]+"?);', proj):
    refs[m.group(1)] = (m.group(2).strip('"'), m.group(3).strip('"'))
# referencias sin nombre propio (path con espacios) tambien valen
for m in re.finditer(r'\t\t(AB[0-9A-F]{22}) /\* [^*]+ \*/ = \{isa = PBXFileReference; lastKnownFileType = folder; path = ("?[^";]+"?); sourceTree = ("?[^";]+"?);', proj):
    refs.setdefault(m.group(1), (m.group(2).strip('"'), m.group(3).strip('"')))

# --- grupos: id -> (path, children)
grupos = {}
for m in re.finditer(r'\t\t(AB[0-9A-F]{22})(?: /\* [^*]+ \*/)? = \{isa = PBXGroup; children = \(([^)]*)\);(?: path = ("?[^";]+"?);)?', proj):
    hijos = re.findall(r'(AB[0-9A-F]{22})', m.group(2))
    grupos[m.group(1)] = ((m.group(3) or '').strip('"'), hijos)
raiz_grupo = re.search(r'mainGroup = (AB[0-9A-F]{22})', proj).group(1)

rutas = {}
def recorrer(gid, base):
    if gid not in grupos:
        return
    nombre, hijos = grupos[gid]
    aqui = os.path.join(base, nombre) if nombre else base
    for h in hijos:
        if h in grupos:
            recorrer(h, aqui)
        elif h in refs:
            ruta, arbol = refs[h]
            completa = os.path.join(aqui, ruta) if arbol == '<group>' else ruta
            rutas[h] = (completa, ruta)
recorrer(raiz_grupo, raiz)

# 1. Cada referencia resuelta debe existir en disco (si es un fichero del proyecto).
for ident, (completa, nombre) in rutas.items():
    if nombre.endswith(('.swift', '.metal', '.js', '.html')):
        if not os.path.exists(completa):
            fallos.append('no existe: %s  (referencia %s)' % (completa.replace(raiz + '/', ''), ident))

def fase(ident):
    m = re.search(r'\t\t%s = \{isa = PBX(Sources|Resources)BuildPhase;[^\n]*files = \(([^)]*)\)' % ident, proj)
    return m.group(2) if m else ''

def nombres(txt):
    fuera = set()
    for x in re.findall(r'/\* ([^*]+) \*/', txt):
        x = x.strip()
        for sufijo in (' in Resources', ' in Sources'):
            if x.endswith(sufijo):
                x = x[:-len(sufijo)]
        fuera.add(x)
    return fuera

mac_src = nombres(fase('AB000000000000000000005A')); mac_res = nombres(fase('AB000000000000000000005B'))
phone_src = nombres(fase('AB000000000000000000005C')); phone_res = nombres(fase('AB000000000000000000005D'))

for d in ['Native', 'Native/Moodbots', 'Native/Web']:
    if not os.path.isdir(os.path.join(raiz, d)):
        continue
    for f in sorted(os.listdir(os.path.join(raiz, d))):
        if f.endswith(('.swift', '.metal')):
            if f not in mac_src and f not in phone_src:
                fallos.append('sin fase de compilacion: %s/%s' % (d, f))

for f in ['WebFace.swift', 'PhoneKeychain.swift', 'DirectChat.swift', 'Panels.swift', 'ShapeFace.swift', 'Model.swift', 'ChatScreen.swift']:
    if f not in phone_src:
        fallos.append('el iPhone usa %s y no esta en su fase de compilacion' % f)
for r in ['face.html', 'grid.html', 'bundle.js', 'defs.js']:
    if r not in mac_res: fallos.append('recurso fuera del Mac: ' + r)
    if r not in phone_res: fallos.append('recurso fuera del iPhone: ' + r)
for r in ['mesh.js', 'engine.js']:
    if r not in mac_res: fallos.append('recurso fuera del Mac: ' + r)

# --- Tipos: todo tipo con mayuscula que se usa tiene que existir (declarado aqui o del sistema) ---
import re
swift = []
for d, _, fs in os.walk(os.path.join(raiz, 'Native')):
    for f in sorted(fs):
        if f.endswith('.swift'):
            swift.append(os.path.join(d, f))
declarados = set()
fuente = ''
for f in swift:
    t = open(f).read()
    limpio = re.sub(r'//[^\n]*', '', t)
    limpio = re.sub(r'"(?:\\.|[^"\\])*"', '""', limpio)
    limpio = re.sub(r'/\*.*?\*/', '', limpio, flags=re.S)
    fuente += '\n' + limpio
    for m in re.finditer(r'\b(?:struct|class|enum|protocol|actor|typealias)\s+([A-Z][A-Za-z0-9_]*)', t):
        declarados.add(m.group(1))
SISTEMA = (
    'String Int Double Float Bool Array Dictionary Set Optional Result Void Any AnyObject Self '
    'View Text Image Button VStack HStack ZStack ScrollView LazyVStack LazyHStack LazyVGrid LazyHGrid '
    'ForEach Spacer Divider Rectangle RoundedRectangle Capsule Circle Ellipse Path Shape Group '
    'Color Font LinearGradient RadialGradient AngularGradient Gradient Material GeometryReader '
    'Animation AnyView EmptyView State Binding ObservableObject Published ObservedObject StateObject '
    'EnvironmentObject Environment App Scene WindowGroup Window Settings ScenePhase '
    'NSApplication NSWindow NSView NSHostingView NSViewController NSScreen NSColor NSFont NSImage '
    'NSPasteboard NSWorkspace NSOpenPanel NSApplicationDelegate NSViewRepresentable NSObject NSCoder '
    'NSEvent NSMenuItem NSAttributedString NSMutableAttributedString NSTextField NSTextView '
    'NSTextFieldDelegate NSButton NSStackView NSBox NSPopover NSPanel NSScrollView NSImageView '
    'NSGestureRecognizer NSClickGestureRecognizer NSTrackingArea NSError NSLock NSRegularExpression '
    'NSRange NSTextCheckingResult NSUUID NSItemProvider NSPredicate NSManagedObject '
    'UIApplication UIView UIViewController UIColor UIFont UIImage UIViewRepresentable '
    'UIViewControllerRepresentable UIApplicationDelegate UIWindow UIScreen UIScene UIDevice '
    'UITabBarController UINavigationController '
    'URL URLRequest URLSession URLSessionConfiguration URLComponents Data Date DateFormatter '
    'Calendar TimeZone Locale FileManager Bundle JSONEncoder JSONDecoder JSONSerialization Codable '
    'Encodable Decodable Identifiable Equatable Hashable Comparable Error LocalizedError '
    'DispatchQueue DispatchTime DispatchSemaphore Task TaskGroup Timer Notification '
    'NotificationCenter UserDefaults Process ProcessInfo Pipe FileHandle Scanner CharacterSet '
    'UUID CGFloat CGPoint CGSize CGRect CGColor CGImage CGAffineTransform CGContext CGEvent CGGlyph '
    'CGPath CGVector CGFont CGDataProvider CGLineCap CGLineJoin '
    'WKWebView WKWebViewConfiguration WKUserContentController WKScriptMessage '
    'WKScriptMessageHandler WKPreferences WKNavigationDelegate WKUIDelegate WKProcessPool '
    'WKWebsiteDataStore WKContentWorld WKUserScript WKSnapshotConfiguration '
    'JSContext JSValue JSVirtualMachine MTLDevice MTLCommandQueue MTLCommandBuffer '
    'MTLRenderPipelineState MTLBuffer MTLTexture MTKView MTKViewDelegate '
    'AVCaptureDevice CLGeocoder CLLocationManager CNContactStore PHPhotoLibrary '
    'SKStoreReviewController LAContext IndexPath Character Substring Numeric DateInterval '
    'TabView NavigationStack NavigationView NavigationSplitView List Form Section Toggle Picker '
    'Slider Stepper TextField SecureField TextEditor Label Link Menu Toolbar ToolbarItem '
    'ProgressView Gauge Grid GridRow ViewModifier PreferenceKey Layout Alignment EdgeInsets '
    'UnitPoint Angle TextAlignment LineLimit ShapeStyle FillStyle StrokeStyle ImageRenderer '
    'MagnificationGesture DragGesture TapGesture LongPressGesture PhaseAnimator KeyEquivalent '
    'EventModifiers CommandGroup Commands UTType Transferable CancellationError Duration '
    'ContinuousClock Never '
    'AppKit SwiftUI Foundation WebKit Combine MapKit CoreLocation Photos StoreKit AVKit Security '
    'CryptoKit LocalAuthentication Network QuartzCore CoreGraphics CoreImage Metal MetalKit '
    'GridItem Logger ObjectIdentifier ProjectionTransform TimelineView URLError OSLog CMTime CMTimeRange '
    'SecItemAdd SecItemCopyMatching SecItemDelete SecItemUpdate SecItem '
    'NSWorkspace NSOpenPanel NSSavePanel NSSharingService NSTextAlignment NSLineBreakMode '
).split()
SISTEMA = set(SISTEMA)
usados = set(re.findall(r'(?<![.\w])([A-Z][A-Za-z0-9_]{2,})\s*\(', fuente))
for u in sorted(usados):
    if u in declarados or u in SISTEMA:
        continue
    if any(u.startswith(p) for p in ('NS', 'UI', 'CG', 'CA', 'CM', 'MTL', 'WK', 'JS', 'AV', 'CL', 'CN',
                                     'PH', 'SK', 'MK', 'VN', 'CI', 'SF', 'LA', 'UT', 'CK')):
        continue
    fallos.append('tipo usado y no declarado: ' + u)


# --- Por target: los tipos que usa cada target tienen que estar en SUS ficheros ---
def tipos_del_target(archivos, etiqueta):
    decl = set()
    texto = ''
    for f in archivos:
        t = open(f).read()
        limpio = re.sub(r'//[^\n]*', '', t)
        limpio = re.sub(r'"(?:\\.|[^"\\])*"', '""', limpio)
        limpio = re.sub(r'/\*.*?\*/', '', limpio, flags=re.S)
        texto += '\n' + limpio
        for m in re.finditer(r'\b(?:struct|class|enum|protocol|actor|typealias)\s+([A-Z][A-Za-z0-9_]*)', t):
            decl.add(m.group(1))
    faltan = set()
    for u in set(re.findall(r'(?<![.\w])([A-Z][A-Za-z0-9_]{2,})\s*\(', texto)):
        if u in decl or u in SISTEMA:
            continue
        if any(u.startswith(p) for p in ('NS', 'UI', 'CG', 'CA', 'CM', 'MTL', 'WK', 'JS', 'AV', 'CL', 'CN',
                                         'PH', 'SK', 'MK', 'VN', 'CI', 'SF', 'LA', 'UT', 'CK')):
            continue
        faltan.add(u)
    for u in sorted(faltan):
        fallos.append('en el target %s falta el tipo %s' % (etiqueta, u))

def ficheros_de(fase_id):
    i = proj.find(fase_id + ' = {isa = PBXSourcesBuildPhase')
    j = proj.find('runOnlyForDeploymentPostprocessing', i)
    nombres = re.findall(r'/\* ([^*]+?) \*/', proj[i:j])
    salida = []
    for n in nombres:
        for d, _, fs in os.walk(os.path.join(raiz, 'Native')):
            if n in fs:
                salida.append(os.path.join(d, n))
                break
    return salida

tipos_del_target(ficheros_de('AB000000000000000000005A'), 'Mac')
tipos_del_target(ficheros_de('AB000000000000000000005C'), 'iPhone')


# --- Miembros: cada wixis.algo que se usa tiene que existir en la clase WiXis ---
# El texto SIN limpiar de Model.swift: quitar cadenas puede comerse trozos enteros si hay
# comillas raras, y aqui hace falta el archivo tal cual.
modelo_crudo = ''
for _f in swift:
    if os.path.basename(_f) == 'Model.swift':
        modelo_crudo = open(_f).read()

def cuerpo_de(tipo):
    """El texto entre las llaves del tipo dado (struct/class/enum), contando llaves."""
    m = re.search(r'\b(?:final\s+|public\s+|private\s+)?(?:class|struct|enum|actor)\s+' + tipo + r'\b', modelo_crudo or fuente)
    if not m:
        return ''
    base = modelo_crudo or fuente
    i = m.start()
    j = base.find('{', i)
    if j < 0:
        return ''
    nivel = 0
    for k in range(j, len(base)):
        if base[k] == '{':
            nivel += 1
        elif base[k] == '}':
            nivel -= 1
            if nivel == 0:
                return base[j:k]
    return ''

def miembros_de(tipo):
    cuerpo = cuerpo_de(tipo)
    nombres = set(re.findall(r'\b(?:var|let)\s+([a-zA-Z_]\w*)', cuerpo))
    nombres |= set(re.findall(r'\bfunc\s+([a-zA-Z_]\w*)', cuerpo))
    nombres |= set(re.findall(r'\bcase\s+([a-zA-Z_]\w*)', cuerpo))
    return nombres

miembros_wixis = miembros_de('WiXis')
miembros_model = miembros_de('Model')
# Todo lo declarado en cualquier tipo del proyecto: si un nombre existe en algun sitio, no
# lo marco (puede ser otro objeto que tambien se llama wixis, como el del iPhone).
todos = set()
for m in re.finditer(r'\b(?:var|let|func|case)\s+([a-zA-Z_]\w*)', fuente):
    todos.add(m.group(1))
for f in swift:
    t = open(f).read()
    # sin cadenas ni comentarios: "wixis.phone" es una clave del llavero, no un miembro
    t = re.sub(r'//[^\n]*', '', t)
    t = re.sub(r'"(?:\\.|[^"\\])*"', '""', t)
    for m in re.finditer(r'\bwixis\.([a-zA-Z_]\w*)', t):
        nombre = m.group(1)
        if nombre not in miembros_wixis and nombre not in todos:
            fallos.append('%s usa wixis.%s, que no existe en WiXis' % (os.path.basename(f), nombre))
    for m in re.finditer(r'(?<![.\w])Model\.([a-zA-Z_]\w*)', t):
        nombre = m.group(1)
        if miembros_model and nombre not in miembros_model:
            fallos.append('%s usa Model.%s, que no existe' % (os.path.basename(f), nombre))
if miembros_wixis:
    print('miembros de WiXis: %d' % len(miembros_wixis))

print('tipos declarados: %d | referencias resueltas: %d | Mac Sources %d | iPhone Sources %d | Recursos Mac %d | iPhone %d'
      % (len(declarados), len(rutas), len(mac_src), len(phone_src), len(mac_res), len(phone_res)))
if fallos:
    print('FALLOS:')
    for f in fallos: print(' -', f)
    sys.exit(1)
print('proyecto OK')
