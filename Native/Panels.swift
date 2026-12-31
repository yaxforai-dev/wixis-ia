import SwiftUI

// MARK: - Marco de panel: pantalla entera, no una tarjeta flotante.
// Cada panel tiene su propia composición: escenario, órbita, tipografía grande, línea de tiempo.

struct PanelFrame<Content: View>: View {
    let index: String
    let title: String
    let subtitle: String
    let close: () -> Void
    @ViewBuilder var content: Content

    var body: some View {
        ZStack(alignment: .top) {
            Color.black.ignoresSafeArea()
            RadialGradient(colors: [Color.white.opacity(0.055), Color.clear],
                           center: .init(x: 0.5, y: 0.02), startRadius: 0, endRadius: 520)
                .ignoresSafeArea()
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .center, spacing: 16) {
                    Text(index)
                        .font(WX.mono(11, .semibold))
                        .tracking(3)
                        .foregroundStyle(Color.white.opacity(0.28))
                    Text(title)
                        .font(WX.sans(46, .ultraLight))
                        .foregroundStyle(Color.white.opacity(0.96))
                        .fixedSize()
                    Spacer(minLength: 10)
                    Text(subtitle)
                        .font(WX.mono(9.5))
                        .tracking(1.5)
                        .foregroundStyle(Color.white.opacity(0.28))
                        .multilineTextAlignment(.trailing)
                        .lineLimit(2)
                        .frame(maxWidth: 240, alignment: .trailing)
                    CloseButton(action: close)
                }
                .padding(.horizontal, 30)
                .padding(.top, 22)
                .padding(.bottom, 6)
                content
            }
        }
    }
}

struct ConnectorIcon: View {
    let item: Connector
    var size: CGFloat = 24

    var body: some View {
        Group {
            #if os(macOS)
            if let icon = item.icon, let img = ConnectorIcon.load(icon) {
                Image(nsImage: img)
                    .resizable()
                    .aspectRatio(contentMode: .fit)
                    .frame(width: size, height: size)
            } else {
                fallback
            }
            #else
            fallback
            #endif
        }
        .frame(width: size, height: size)
    }

    private var fallback: some View {
        Image(systemName: ConnectorIcon.symbol(item.id.replacingOccurrences(of: "mcp:", with: "")))
            .font(.system(size: size * 0.72, weight: .regular))
            .foregroundStyle(Color.white.opacity(0.9))
    }

    #if os(macOS)
    static func load(_ name: String) -> NSImage? {
        if let u = Bundle.main.url(forResource: name, withExtension: "png", subdirectory: "icons") {
            return NSImage(contentsOf: u)
        }
        return NSImage(named: name)
    }
    #endif

    static func symbol(_ id: String) -> String {
        switch id {
        case "web": return "globe"
        case "mac": return "desktopcomputer"
        case "gmail": return "envelope"
        case "gcal": return "calendar"
        case "gdrive": return "externaldrive"
        case "spotify": return "music.note"
        case "musica": return "music.note.list"
        case "apps": return "square.grid.2x2"
        case "notes": return "note.text"
        case "reminders": return "checklist"
        case "finder": return "folder"
        case "xcode": return "hammer"
        case "pantalla": return "eye"
        case "raton": return "cursorarrow"
        case "ventanas": return "rectangle.on.rectangle"
        case "portapapeles": return "doc.on.clipboard"
        case "capturas": return "camera"
        case "sistema": return "gearshape"
        case "archivos": return "folder.badge.gearshape"
        case "documentos": return "doc.text"
        case "atajos": return "bolt"
        default: return "circle.hexagongrid"
        }
    }
}

struct PanelGlow: View {
    var intensity: Double = 0.07
    var body: some View {
        RadialGradient(colors: [Color.white.opacity(intensity), Color.clear],
                       center: .center, startRadius: 0, endRadius: 260)
            .allowsHitTesting(false)
    }
}

// MARK: - 01 CARAS · escenario grande + raíles laterales + tira de formas reales

struct FacesPanel: View {
    @ObservedObject var wixis: WiXis
    let close: () -> Void

    private let materials = ["flat", "fluffy", "glass", "pixel", "clay", "chrome", "holo"]
    private let colors = ["#f2f2f4", "#a9714b", "#ef4568", "#ff8a3d", "#ffc247", "#3ecf6b",
                          "#2ec4b6", "#3d8bff", "#a97bff", "#ff7bc2", "#8b8b93"]
    struct PreviewState: Identifiable {
        let id: String
        let label: String
    }

    private let previews: [PreviewState] = [
        PreviewState(id: "idle", label: "quieto"),
        PreviewState(id: "thinking", label: "pensando"),
        PreviewState(id: "working", label: "trabajando"),
        PreviewState(id: "speaking", label: "hablando"),
        PreviewState(id: "done", label: "listo"),
        PreviewState(id: "excited", label: "contento"),
    ]

    @State private var preview = "idle"

    /// Las 117 formas del motor de la web: se dibujan todas, ninguna sale plana.
    private var shapes: [AvatarShape] { AvatarShape.all }

    var body: some View {
        PanelFrame(index: "01", title: "caras",
                   subtitle: "\(shapes.count) formas · \(wixis.faceMaterial) · \(preview) · \(AppBuild.number)",
                   close: close) {
            VStack(spacing: 0) {
                HStack(spacing: 0) {
                    materialRail
                    stage
                    colorRail
                }
                .frame(maxHeight: .infinity)
                filmstrip
            }
        }
    }

    // Ráil izquierdo: materiales, de arriba abajo, con el elegido en blanco.
    private var materialRail: some View {
        VStack(spacing: 4) {
            Text("MATERIAL")
                .font(WX.mono(8, .medium))
                .tracking(2)
                .foregroundStyle(Color.white.opacity(0.22))
                .padding(.bottom, 8)
            ForEach(materials, id: \.self) { m in
                Button {
                    withAnimation(.spring(response: 0.3, dampingFraction: 0.8)) {
                        wixis.faceMaterial = m
                        // elegir material es elegir el personaje: si no, no se ve nada
                        wixis.faceStyle = "moodbots"
                    }
                    Task { await wixis.save(["face_material": m, "face_style": "moodbots"]) }
                } label: {
                    HStack(spacing: 8) {
                        RoundedRectangle(cornerRadius: 1)
                            .fill(Color.white.opacity(wixis.faceMaterial == m ? 0.9 : 0.18))
                            .frame(width: 2, height: 14)
                        Text(m)
                            .font(WX.mono(10, .medium))
                            .tracking(1.2)
                            .foregroundStyle(Color.white.opacity(wixis.faceMaterial == m ? 0.95 : 0.34))
                        Spacer(minLength: 0)
                    }
                    .padding(.vertical, 7)
                    .padding(.horizontal, 8)
                    .frame(width: 104, alignment: .leading)
                }
                .buttonStyle(.plain)
            }
            Spacer(minLength: 0)
        }
        .padding(.top, 14)
        .frame(width: 112)
    }

    // Centro: el avatar a lo grande, su nombre, y los estados reales del motor.
    private var stage: some View {
        VStack(spacing: 10) {
            ZStack {
                PanelGlow(intensity: 0.10)
                MaterialFace(name: wixis.faceShape.isEmpty ? "bear" : wixis.faceShape,
                             material: wixis.faceMaterial,
                             colorHex: wixis.faceColor,
                             state: preview)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .padding(28)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)

            Text((AvatarShape(named: wixis.faceShape)?.name ?? "Bear").uppercased())
                .font(WX.mono(10, .medium))
                .tracking(4)
                .foregroundStyle(Color.white.opacity(0.5))

            HStack(spacing: 5) {
                ForEach(previews, id: \.id) { s in
                    Button {
                        withAnimation(.spring(response: 0.3, dampingFraction: 0.78)) { preview = s.id }
                    } label: {
                        Text(s.label)
                            .font(WX.mono(8.5, .medium))
                            .tracking(1.0)
                            .padding(.horizontal, 10)
                            .frame(height: 24)
                            .background(Capsule().fill(Color.white.opacity(preview == s.id ? 0.9 : 0.04)))
                            .overlay(Capsule().strokeBorder(Color.white.opacity(preview == s.id ? 0 : 0.12), lineWidth: 1))
                            .foregroundStyle(preview == s.id ? Color.black : Color.white.opacity(0.6))
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.bottom, 8)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    // Ráil derecho: colores, círculos en vertical.
    private var colorRail: some View {
        VStack(spacing: 9) {
            Text("COLOR")
                .font(WX.mono(8, .medium))
                .tracking(2)
                .foregroundStyle(Color.white.opacity(0.22))
                .padding(.bottom, 4)
            ForEach(colors, id: \.self) { hex in
                Button {
                    withAnimation(.spring(response: 0.3, dampingFraction: 0.8)) { wixis.faceColor = hex }
                    Task { await wixis.save(["face_color": hex]) }
                } label: {
                    Circle()
                        .fill(Color(hex: hex))
                        .frame(width: 20, height: 20)
                        .overlay(Circle().strokeBorder(Color.white.opacity(wixis.faceColor.lowercased() == hex ? 0.95 : 0.10),
                                                       lineWidth: wixis.faceColor.lowercased() == hex ? 2 : 1))
                        .scaleEffect(wixis.faceColor.lowercased() == hex ? 1.2 : 1)
                }
                .buttonStyle(.plain)
            }
            Spacer(minLength: 0)
        }
        .padding(.top, 14)
        .frame(width: 64)
    }

    // Abajo: el selector, con el motor de la web dentro de una WKWebView (una sola vista).
    private var filmstrip: some View {
        WebShapeGrid(material: wixis.faceMaterial, color: wixis.faceColor, selected: wixis.faceShape) { id in
            withAnimation(.spring(response: 0.35, dampingFraction: 0.82)) {
                wixis.faceShape = id
                wixis.faceStyle = "moodbots"
            }
            Task { await wixis.save(["face_shape": id, "face_style": "moodbots"]) }
        }
        .frame(minHeight: 150, idealHeight: 190, maxHeight: 230)
    }
}

// MARK: - 02 CONECTORES · órbita alrededor de la cara, no una parrilla

struct ConnectorsPanel: View {
    @ObservedObject var wixis: WiXis
    let close: () -> Void

    @State private var loading = true
    @State private var selected: String?

    var body: some View {
        PanelFrame(index: "02", title: "conectores",
                   subtitle: loading ? "comprobando qué hay de verdad"
                        : (wixis.connectors.isEmpty ? "no puedo comprobarlo ahora mismo"
                           : "\(wixis.activeConnectors) activos de \(wixis.connectors.count) · \(AppBuild.number)"),
                   close: close) {
            ZStack {
                if wixis.connectors.isEmpty && !loading {
                    NoticeCard(text: "no he podido preguntar al servidor por los permisos, así que no te enseño nada que no sea verdad.",
                               kind: .error)
                        .frame(maxWidth: 460)
                } else {
                    grouped
                }
                if let id = selected, let item = wixis.connectors.first(where: { $0.id == id }) {
                    detail(item)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
                        .padding(26)
                        .transition(.opacity.combined(with: .offset(y: 12)))
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .task {
            await wixis.loadConnectors()
            await wixis.loadMCP()
            loading = false
        }
    }

    // Orden fijo de las categorias, con los nombres que uso el dueno.
    private let order = ["Música y vídeo", "Redes sociales y mensajes",
                         "Correo, agenda y contactos", "Archivos y documentos",
                         "Programación y proyectos", "Diseño", "Compras y pagos",
                         "Viajes y salidas", "Salud y deporte", "Casa y mascotas",
                         "Trabajo y equipo", "Envíos", "Tu Mac"]

    // Categoria de cada servidor MCP, para que salga como una ficha mas.
    private let grupoMCP: [String: String] = [
        "vidiq": "Música y vídeo",
        "deal": "Compras y pagos",
        "notion": "Archivos y documentos",
        "mempipe": "Archivos y documentos",
        "linear": "Programación y proyectos",
        "asana": "Programación y proyectos",
        "clipy": "Programación y proyectos",
        "kukini": "Casa y mascotas",
        "pethubble": "Casa y mascotas",
        "shelvio": "Compras y pagos",
        "tabico": "Viajes y salidas",
        "accor": "Viajes y salidas",
        "function": "Salud y deporte",
        "bodytrainer": "Salud y deporte",
        "enshape": "Salud y deporte",
    ]

    /// Todo lo que se puede conectar, como fichas: los conectores y los servidores MCP.
    private var tiles: [Connector] {
        var lista = wixis.connectors
        for s in wixis.mcpServers {
            lista.append(Connector(id: "mcp:" + s.id,
                                   name: s.nombre,
                                   detail: s.nota,
                                   state: s.conectado ? "activo" : "necesita conectar",
                                   toggle: "",
                                   group: grupoMCP[s.id] ?? "Tu Mac"))
        }
        return lista
    }

    private var grouped: some View {
        ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: 22) {
                ForEach(order, id: \.self) { cat in
                    let items = tiles.filter { ($0.group ?? "Tu Mac") == cat }
                    if !items.isEmpty {
                        VStack(alignment: .leading, spacing: 10) {
                            HStack(spacing: 10) {
                                Text(cat.uppercased())
                                    .font(WX.mono(9.5, .semibold))
                                    .tracking(2.4)
                                    .foregroundStyle(Color.white.opacity(0.32))
                                Rectangle()
                                    .fill(Color.white.opacity(0.06))
                                    .frame(height: 1)
                            }
                            LazyVGrid(columns: [GridItem(.adaptive(minimum: 86), spacing: 12)],
                                      alignment: .leading, spacing: 12) {
                                ForEach(items) { item in
                                    node(item)
                                }
                            }
                        }
                    }
                }
            }
            .padding(.horizontal, 30)
            .padding(.top, 6)
            .padding(.bottom, 26)
        }
    }

    private var orbit: some View {
        GeometryReader { geo in
            let cx = geo.size.width / 2
            let cy = geo.size.height / 2
            let base = min(geo.size.width, geo.size.height) * 0.5
            let outer = max(140, base - 96)
            let inner = max(96, outer * 0.62)
            ZStack {
                Circle()
                    .strokeBorder(Color.white.opacity(0.05), lineWidth: 1)
                    .frame(width: outer * 2, height: outer * 2)
                    .position(x: cx, y: cy)
                Circle()
                    .strokeBorder(Color.white.opacity(0.035), lineWidth: 1)
                    .frame(width: inner * 2, height: inner * 2)
                    .position(x: cx, y: cy)

                ZStack {
                    Circle().fill(Color.white.opacity(0.03))
                    Circle().strokeBorder(Color.white.opacity(0.10), lineWidth: 1)
                    EyesView(state: wixis.mood, style: wixis.faceStyle,
                             shape: wixis.faceShape.isEmpty ? "bear" : wixis.faceShape,
                             material: wixis.faceMaterial, colorHex: wixis.faceColor)
                        .padding(6)
                }
                .frame(width: 104, height: 104)
                .position(x: cx, y: cy)

                ForEach(etiquetas(outer: outer, inner: inner), id: \.nombre) { label in
                    Text(label.nombre.lowercased())
                        .font(WX.mono(7))
                        .tracking(0.8)
                        .foregroundStyle(Color.white.opacity(0.34))
                        .fixedSize()
                        .position(x: cx + CGFloat(cos(label.angulo)) * label.radio,
                                  y: cy + CGFloat(sin(label.angulo)) * label.radio)
                }
                ForEach(Array(porGrupo.enumerated()), id: \.element.item.id) { i, item in
                    let ring = i < 10 ? outer : inner
                    let count = i < 10 ? min(10, porGrupo.count) : max(1, porGrupo.count - 10)
                    let slot = i < 10 ? i : i - 10
                    let angle = (-90.0 + Double(slot) * (360.0 / Double(count))) * .pi / 180
                    node(item.item)
                        .position(x: cx + CGFloat(cos(angle)) * ring,
                                  y: cy + CGFloat(sin(angle)) * ring)
                        .staggered(Double(min(i, 20)) * 0.02, y: 8, scale: 0.9)
                }
            }
        }
        .padding(.vertical, 6)
    }

    /// Los conectores ordenados por categoria, para que cada grupo ocupe un tramo seguido del
    /// anillo y se lea de donde es cada cosa: mensajeria, musica, trabajo...
    private var porGrupo: [(grupo: String, item: Connector)] {
        wixis.connectors
            .map { (grupo: $0.group ?? "otros", item: $0) }
            .enumerated()
            .sorted { a, b in
                if a.element.grupo == b.element.grupo { return a.offset < b.offset }
                return a.element.grupo < b.element.grupo
            }
            .map { $0.element }
    }

    private struct Etiqueta: Identifiable {
        let nombre: String
        let angulo: Double
        let radio: CGFloat
        var id: String { nombre }
    }

    /// Donde va el nombre de cada grupo: en medio de su tramo del anillo.
    private func etiquetas(outer: CGFloat, inner: CGFloat) -> [Etiqueta] {
        var out: [Etiqueta] = []
        let items = porGrupo
        var inicio = 0
        while inicio < items.count {
            let grupo = items[inicio].grupo
            var fin = inicio
            while fin < items.count, items[fin].grupo == grupo { fin += 1 }
            let count = inicio < 10 ? min(10, items.count) : max(1, items.count - 10)
            let base = inicio < 10 ? 0 : 10
            let slot = Double((inicio - base) + (fin - inicio - 1) / 2)
            let angulo = (-90.0 + slot * (360.0 / Double(max(1, count)))) * .pi / 180
            let radio = (inicio < 10 ? outer : inner) + 34
            out.append(Etiqueta(nombre: grupo, angulo: angulo, radio: radio))
            inicio = fin
        }
        return out
    }

    private func node(_ item: Connector) -> some View {
        let on = item.state == "activo"
        let needsPermission = item.state == "necesita permiso" || item.state == "necesita chrome"
            || item.state == "necesita xcode"
        let isSelected = selected == item.id

        return Button {
            withAnimation(.spring(response: 0.3, dampingFraction: 0.8)) {
                selected = isSelected ? nil : item.id
            }
        } label: {
            VStack(spacing: 5) {
                ZStack {
                    Circle().fill(Color.white.opacity(on ? 0.10 : 0.025))
                    Circle().strokeBorder(Color.white.opacity(isSelected ? 0.7 : (on ? 0.45 : 0.13)),
                                          style: StrokeStyle(lineWidth: on || isSelected ? 1.4 : 1,
                                                             dash: needsPermission ? [3, 3] : []))
                    ConnectorIcon(item: item, size: 24)
                }
                .frame(width: 58, height: 58)
                Text(item.name.lowercased())
                    .font(WX.mono(7.5))
                    .tracking(0.5)
                    .foregroundStyle(Color.white.opacity(isSelected ? 0.8 : 0.3))
                    .lineLimit(1)
                    .frame(width: 74)
            }
        }
        .buttonStyle(.plain)
        .help(item.detail)
    }

    private func detail(_ item: Connector) -> some View {
        let needsPermission = item.state == "necesita permiso" || item.state == "necesita chrome"
            || item.state == "necesita xcode"
        let needsAccount = item.state == "necesita cuenta"
        let on = item.state == "activo"

        return HStack(spacing: 16) {
            Image(systemName: symbol(item.id.replacingOccurrences(of: "mcp:", with: "")))
                .font(.system(size: 22, weight: .light))
                .foregroundStyle(Color.white.opacity(0.85))
                .frame(width: 44, height: 44)
                .background(Circle().fill(Color.white.opacity(0.05)))
            VStack(alignment: .leading, spacing: 4) {
                Text(item.name)
                    .font(WX.sans(20, .light))
                    .foregroundStyle(Color.white.opacity(0.95))
                Text(item.detail)
                    .font(WX.mono(9.5))
                    .foregroundStyle(Color.white.opacity(0.38))
                    .lineLimit(2)
                Text(item.state)
                    .font(WX.mono(8.5, .medium))
                    .tracking(1.4)
                    .foregroundStyle(Color.white.opacity(on ? 0.75 : 0.45))
            }
            Spacer(minLength: 8)
            if !item.toggle.isEmpty {
                Button {
                    Task { await wixis.setConnector(item.toggle, on: !on) }
                } label: {
                    Text(on ? "apagar" : "encender")
                        .font(WX.mono(10, .medium))
                        .tracking(1.2)
                        .padding(.horizontal, 16)
                        .frame(height: 34)
                        .background(Capsule().fill(Color.white.opacity(on ? 0.06 : 0.9)))
                        .foregroundStyle(on ? Color.white.opacity(0.7) : Color.black)
                }
                .buttonStyle(.plain)
            } else if item.app != nil || item.url != nil {
                PrimaryButton(title: "abrir") { wixis.useConnector(item.id) }
            } else if item.id.hasPrefix("mcp:") {
                PrimaryButton(title: "conectar") { wixis.mcpConectar(String(item.id.dropFirst(4))) }
            } else if item.id == "spotify" {
                PrimaryButton(title: "entrar en spotify") { wixis.openSpotifyLogin() }
            } else if needsAccount {
                PrimaryButton(title: "entrar con google") { wixis.openGoogleLogin() }
            } else if needsPermission {
                PrimaryButton(title: "dar permiso") { Task { await wixis.requestPermission() } }
            }
        }
        .padding(16)
        .frame(maxWidth: 560)
        .background(RoundedRectangle(cornerRadius: 18, style: .continuous).fill(Color.black.opacity(0.9)))
        .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous)
            .strokeBorder(Color.white.opacity(0.12), lineWidth: 1))
        .shadow(color: .black.opacity(0.7), radius: 24, y: 12)
    }

    private func symbol(_ id: String) -> String {
        switch id {
        case "web": return "globe"
        case "mac": return "desktopcomputer"
        case "gmail": return "envelope"
        case "gcal": return "calendar"
        case "gdrive": return "externaldrive"
        case "spotify": return "music.note"
        case "music": return "music.note.list"
        case "finder": return "folder"
        case "safari": return "safari"
        case "chrome": return "circle.grid.cross"
        case "notes": return "note.text"
        case "reminders": return "checklist"
        case "whatsapp": return "bubble.left.and.bubble.right"
        case "imessage": return "message"
        case "shortcuts": return "bolt"
        case "terminal": return "terminal"
        case "xcode": return "hammer"
        case "screen": return "eye"
        case "clipboard": return "doc.on.clipboard"
        default: return "circle.hexagongrid"
        }
    }
}

// MARK: - 03 AJUSTES · menú tipográfico gigante a la izquierda, contenido grande a la derecha

struct SettingsPanel: View {
    enum Tab: String, CaseIterable {
        case perfil, modelo, voz, iphone, cuenta
        var index: String {
            switch self {
            case .perfil: return "01"
            case .modelo: return "02"
            case .voz: return "03"
            case .iphone: return "04"
            case .cuenta: return "05"
            }
        }
        var label: String {
            switch self {
            case .perfil: return "perfil"
            case .modelo: return "modelo"
            case .voz: return "voz"
            case .iphone: return "tu iphone"
            case .cuenta: return "cuenta"
            }
        }
    }

    @ObservedObject var wixis: WiXis
    let close: () -> Void

    @State private var tab: Tab = .perfil
    @State private var name = ""
    @State private var assistant = ""
    @State private var voice = true
    @State private var lan = false
    @State private var saved = false

    var body: some View {
        PanelFrame(index: "03", title: "ajustes", subtitle: "\(wixis.config.google_email ?? "sin cuenta") · \(voice ? "voz on" : "voz off") · \(AppBuild.number)", close: close) {
            HStack(spacing: 0) {
                menu
                Rectangle().fill(Color.white.opacity(0.07)).frame(width: 1)
                ScrollView {
                    VStack(alignment: .leading, spacing: 26) {
                        switch tab {
                        case .perfil: perfil
                        case .modelo: modelo
                        case .voz: voz
                        case .iphone: iphone
                        case .cuenta: cuenta
                        }
                    }
                    .padding(34)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
            .frame(maxHeight: .infinity)
        }
        .onAppear {
            name = wixis.config.name ?? ""
            assistant = wixis.config.assistant_name ?? "WiXis"
            voice = wixis.config.voice ?? true
            lan = wixis.config.allow_lan ?? false
        }
    }

    // El modelo que habla: solo los que puede usar con su clave, y marcando los que ven.
    private var modelo: some View {
        VStack(alignment: .leading, spacing: 18) {
            Text("EL MODELO QUE HABLA")
                .font(WX.mono(9, .medium))
                .tracking(2.4)
                .foregroundStyle(Color.white.opacity(0.28))
            Text("Solo salen los que puedes usar con tu clave. Los que ven imagen y video lo llevan escrito; el resto solo lee texto.")
                .font(WX.sans(16, .light))
                .foregroundStyle(Color.white.opacity(0.5))
                .fixedSize(horizontal: false, vertical: true)
            if wixis.modelos.isEmpty {
                HStack(spacing: 10) {
                    ProgressView().controlSize(.small).tint(.white.opacity(0.6))
                    Text(wixis.modeloAviso.isEmpty ? "mirando tu catálogo…" : wixis.modeloAviso)
                        .font(WX.mono(9.5))
                        .foregroundStyle(Color.white.opacity(0.4))
                }
            }
            ForEach(wixis.modelos) { m in filaModelo(m) }
            if !wixis.modeloAviso.isEmpty && !wixis.modelos.isEmpty {
                Text(wixis.modeloAviso)
                    .font(WX.mono(9))
                    .foregroundStyle(Color.white.opacity(0.32))
            }
        }
        .task { await wixis.cargarModelos() }
    }

    private func filaModelo(_ m: ModeloIA) -> some View {
        let actual = (wixis.config.model ?? "") == m.id
        return Button {
            Task { await wixis.usarModelo(m.id) }
        } label: {
            HStack(spacing: 14) {
                ZStack {
                    Circle().fill(Color.white.opacity(actual ? 0.92 : 0.05))
                    Circle().strokeBorder(Color.white.opacity(actual ? 0 : 0.14), lineWidth: 1)
                    if actual {
                        Image(systemName: "checkmark")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundStyle(Color.black)
                    }
                }
                .frame(width: 22, height: 22)
                VStack(alignment: .leading, spacing: 4) {
                    Text(m.nombre)
                        .font(WX.mono(12, .medium))
                        .foregroundStyle(Color.white.opacity(actual ? 0.96 : 0.72))
                    Text(m.nota)
                        .font(WX.mono(9))
                        .foregroundStyle(Color.white.opacity(0.32))
                }
                Spacer(minLength: 8)
                if m.video {
                    etiquetaModelo("video", fuerte: true)
                } else if m.vision {
                    etiquetaModelo("imagen", fuerte: false)
                }
            }
            .padding(.vertical, 13)
            .padding(.horizontal, 16)
            .background(RoundedRectangle(cornerRadius: 16, style: .continuous)
                .fill(Color.white.opacity(actual ? 0.055 : 0.022)))
            .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous)
                .strokeBorder(Color.white.opacity(actual ? 0.26 : 0.08), lineWidth: 1))
        }
        .buttonStyle(.plain)
        .animation(.spring(response: 0.34, dampingFraction: 0.82), value: actual)
    }

    private func etiquetaModelo(_ texto: String, fuerte: Bool) -> some View {
        Text(texto)
            .font(WX.mono(8.5, .medium))
            .tracking(1.2)
            .padding(.horizontal, 9)
            .frame(height: 22)
            .background(Capsule().fill(Color.white.opacity(fuerte ? 0.14 : 0.07)))
            .overlay(Capsule().strokeBorder(Color.white.opacity(fuerte ? 0.3 : 0.14), lineWidth: 1))
            .foregroundStyle(Color.white.opacity(fuerte ? 0.9 : 0.6))
    }

    private var menu: some View {
        VStack(alignment: .leading, spacing: 2) {
            ForEach(Tab.allCases, id: \.self) { t in
                Button {
                    withAnimation(.spring(response: 0.34, dampingFraction: 0.85)) { tab = t }
                } label: {
                    HStack(alignment: .firstTextBaseline, spacing: 12) {
                        Text(t.index)
                            .font(WX.mono(9, .medium))
                            .tracking(2)
                            .foregroundStyle(Color.white.opacity(tab == t ? 0.55 : 0.20))
                        Text(t.label)
                            .font(WX.sans(26, .ultraLight))
                            .foregroundStyle(Color.white.opacity(tab == t ? 0.96 : 0.30))
                        Spacer(minLength: 0)
                    }
                    .padding(.vertical, 12)
                    .padding(.horizontal, 20)
                    .frame(width: 250, alignment: .leading)
                    .background(
                        Rectangle().fill(Color.white.opacity(tab == t ? 0.035 : 0))
                    )
                    .overlay(alignment: .leading) {
                        Rectangle()
                            .fill(Color.white.opacity(tab == t ? 0.85 : 0))
                            .frame(width: 2)
                    }
                }
                .buttonStyle(.plain)
            }
            Spacer(minLength: 0)
        }
        .padding(.top, 18)
        .frame(width: 250)
    }

    private func bigLabel(_ t: String) -> some View {
        Text(t.uppercased())
            .font(WX.mono(9, .medium))
            .tracking(2.4)
            .foregroundStyle(Color.white.opacity(0.28))
    }

    private func field(_ title: String, _ text: Binding<String>) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            bigLabel(title)
            TextField("", text: text)
                .textFieldStyle(.plain)
                .font(WX.sans(30, .ultraLight))
                .foregroundStyle(Color.white.opacity(0.95))
                .padding(.bottom, 8)
                .overlay(alignment: .bottom) {
                    Rectangle().fill(Color.white.opacity(0.14)).frame(height: 1)
                }
        }
    }

    private func switchRow(_ title: String, _ detail: String, _ on: Binding<Bool>, save: @escaping () -> Void) -> some View {
        HStack(spacing: 18) {
            VStack(alignment: .leading, spacing: 4) {
                Text(title)
                    .font(WX.sans(19, .light))
                    .foregroundStyle(Color.white.opacity(0.92))
                Text(detail)
                    .font(WX.mono(9.5))
                    .foregroundStyle(Color.white.opacity(0.34))
            }
            Spacer(minLength: 10)
            Button {
                on.wrappedValue.toggle()
                save()
            } label: {
                ZStack(alignment: on.wrappedValue ? .trailing : .leading) {
                    Capsule().fill(Color.white.opacity(on.wrappedValue ? 0.9 : 0.10))
                        .frame(width: 52, height: 30)
                    Circle().fill(on.wrappedValue ? Color.black : Color.white.opacity(0.6))
                        .frame(width: 24, height: 24)
                        .padding(3)
                }
            }
            .buttonStyle(.plain)
        }
        .padding(.vertical, 12)
        .overlay(alignment: .bottom) {
            Rectangle().fill(Color.white.opacity(0.06)).frame(height: 1)
        }
    }

    private var perfil: some View {
        VStack(alignment: .leading, spacing: 28) {
            field("tu nombre", $name)
            field("nombre del asistente", $assistant)
            HStack(spacing: 12) {
                PrimaryButton(title: saved ? "guardado" : "guardar") {
                    Task {
                        await wixis.save(["name": name, "assistant_name": assistant,
                                          "voice": voice, "allow_lan": lan])
                        saved = true
                        try? await Task.sleep(nanoseconds: 1_400_000_000)
                        saved = false
                    }
                }
                Text("build \(AppBuild.number)")
                    .font(WX.mono(9))
                    .tracking(1.6)
                    .foregroundStyle(Color.white.opacity(0.22))
                if let age = wixis.config.age {
                    Text("\(age) años · \(wixis.config.personality ?? "sin carácter")")
                        .font(WX.mono(9.5))
                        .foregroundStyle(Color.white.opacity(0.30))
                }
            }
        }
    }

    private var voz: some View {
        VStack(alignment: .leading, spacing: 22) {
            switchRow("que hable", "lee en alto lo que te contesto", $voice) {
                Task { await wixis.save(["voice": voice]) }
            }
            SecondaryButton(title: "probar voz") {
                Speaker.shared.speak("hola, soy \(assistant.isEmpty ? "WiXis" : assistant)")
            }
        }
    }

    private var iphone: some View {
        VStack(alignment: .leading, spacing: 22) {
            switchRow("conectar por la red de casa", "el iphone habla con el mac por wifi", $lan) {
                Task { await wixis.save(["allow_lan": lan]) }
            }
            if let code = wixis.config.pair_code, !code.isEmpty {
                HStack(alignment: .top, spacing: 24) {
                    QRView(text: "wixis://pair?host=\(wixis.config.lan_url ?? "")&code=\(code)")
                        .frame(width: 132, height: 132)
                    VStack(alignment: .leading, spacing: 8) {
                        bigLabel("código")
                        Text(code)
                            .font(WX.mono(26, .light))
                            .tracking(6)
                            .foregroundStyle(Color.white.opacity(0.92))
                        Text(wixis.config.lan_url ?? "sin dirección todavía")
                            .font(WX.mono(9.5))
                            .foregroundStyle(Color.white.opacity(0.32))
                    }
                }
            } else {
                Text("todavía no hay código de emparejamiento. Se genera al arrancar el servidor.")
                    .font(WX.mono(10))
                    .foregroundStyle(Color.white.opacity(0.32))
            }
        }
    }

    private var cuenta: some View {
        VStack(alignment: .leading, spacing: 18) {
            bigLabel("cuenta de google")
            Text((wixis.config.google_email ?? "").isEmpty ? "sin conectar" : (wixis.config.google_email ?? ""))
                .font(WX.sans(30, .ultraLight))
                .foregroundStyle(Color.white.opacity(0.95))
            Text("con la cuenta conectada wixis puede leer y enviar correo, ver y crear eventos del calendario y subir archivos a drive.")
                .font(WX.mono(10))
                .foregroundStyle(Color.white.opacity(0.36))
                .fixedSize(horizontal: false, vertical: true)
            if wixis.googleLoading {
                HStack(spacing: 10) {
                    ProgressView()
                        .controlSize(.small)
                    Text("conectando con google…")
                        .font(WX.mono(11, .medium))
                        .tracking(1.4)
                        .foregroundStyle(Color.white.opacity(0.75))
                }
                .padding(.horizontal, 16)
                .frame(height: 40)
                .background(Capsule().fill(Color.white.opacity(0.06)))
                .overlay(Capsule().strokeBorder(Color.white.opacity(0.14), lineWidth: 1))
            }
            PrimaryButton(title: (wixis.config.google_email ?? "").isEmpty ? "entrar con google" : "volver a dar permisos") {
                wixis.openGoogleLogin()
            }
            .disabled(wixis.googleLoading)
            SecondaryButton(title: "actualizar estado") {
                Task {
                    for _ in 0..<8 {
                        await wixis.loadConfig()
                        await wixis.loadConnectors()
                        if !(wixis.config.google_email ?? "").isEmpty { break }
                        try? await Task.sleep(nanoseconds: 1_500_000_000)
                    }
                }
            }
        }
    }
}

// MARK: - 04 HISTORIAL · línea de tiempo con horas grandes

struct HistoryPanel: View {
    let messages: [ChatMessage]
    let close: () -> Void

    private static let clock: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "HH:mm"
        return f
    }()

    private static let day: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "d MMM"
        f.locale = Locale(identifier: "es_ES")
        return f
    }()

    var body: some View {
        PanelFrame(index: "04", title: "historial",
                   subtitle: (messages.isEmpty ? "todavía no hay nada" : "\(messages.count) mensajes") + " · \(AppBuild.number)",
                   close: close) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    if messages.isEmpty {
                        Text("aquí se queda todo lo que habléis, también cuando cierres la app.")
                            .font(WX.mono(11))
                            .foregroundStyle(Color.white.opacity(0.3))
                            .padding(34)
                    }
                    ForEach(Array(messages.enumerated()), id: \.offset) { i, m in
                        HStack(alignment: .top, spacing: 22) {
                            Text(Self.clock.string(from: m.at))
                                .font(WX.mono(19, .ultraLight))
                                .foregroundStyle(Color.white.opacity(m.mine ? 0.28 : 0.55))
                                .frame(width: 74, alignment: .trailing)
                                .padding(.top, 2)
                            ZStack(alignment: .top) {
                                Rectangle()
                                    .fill(Color.white.opacity(0.07))
                                    .frame(width: 1)
                                    .frame(maxHeight: .infinity)
                                Circle()
                                    .fill(Color.white.opacity(m.mine ? 0.25 : 0.8))
                                    .frame(width: 7, height: 7)
                                    .padding(.top, 8)
                            }
                            .frame(width: 7)
                            VStack(alignment: .leading, spacing: 6) {
                                Text(m.mine ? "TÚ" : "WIXIS")
                                    .font(WX.mono(8, .medium))
                                    .tracking(2.2)
                                    .foregroundStyle(Color.white.opacity(m.mine ? 0.30 : 0.55))
                                Text(m.text)
                                    .font(m.mine ? WX.mono(12) : WX.sans(22, .light))
                                    .foregroundStyle(Color.white.opacity(m.mine ? 0.42 : 0.93))
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                            Spacer(minLength: 0)
                        }
                        .padding(.horizontal, 30)
                        .padding(.vertical, 18)
                        .staggered(Double(min(i, 14)) * 0.025, y: 8)
                    }
                    if let first = messages.first {
                        Text(Self.day.string(from: first.at).uppercased())
                            .font(WX.mono(9, .medium))
                            .tracking(4)
                            .foregroundStyle(Color.white.opacity(0.18))
                            .padding(.horizontal, 30)
                            .padding(.top, 6)
                    }
                }
                .padding(.vertical, 14)
            }
        }
    }
}


/// Campo para pegar una clave de un servicio que no usa OAuth.
/// No guarda nada hasta que se pulsa guardar, y se borra solo al hacerlo.
struct TokenField: View {
    let placeholder: String
    let onSave: (String) -> Void

    @State private var text = ""
    @State private var saved = false

    var body: some View {
        HStack(spacing: 8) {
            SecureField(placeholder, text: $text)
                .textFieldStyle(.plain)
                .font(WX.mono(10))
                .foregroundStyle(Color.white.opacity(0.9))
                .frame(width: 150)
                .padding(.horizontal, 10)
                .frame(height: 30)
                .background(RoundedRectangle(cornerRadius: 8).fill(Color.white.opacity(0.05)))
                .overlay(RoundedRectangle(cornerRadius: 8).strokeBorder(Color.white.opacity(0.10), lineWidth: 1))
                .onSubmit(save)
            Button(action: save) {
                Text(saved ? "guardada" : "guardar")
                    .font(WX.mono(9.5, .medium))
                    .tracking(1.4)
                    .foregroundStyle(Color.white.opacity(saved ? 0.4 : 0.85))
            }
            .buttonStyle(.plain)
            .disabled(text.isEmpty)
        }
    }

    private func save() {
        guard !text.isEmpty else { return }
        onSave(text)
        text = ""
        saved = true
    }
}
