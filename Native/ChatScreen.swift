import SwiftUI
import UniformTypeIdentifiers
#if os(macOS)
import AppKit
#endif
#if os(iOS)
import UIKit
#endif

enum PanelKind: String, Identifiable {
    case faces, connectors, settings, history
    var id: String { rawValue }
}

struct ChatScreen: View {
    @ObservedObject var wixis: WiXis

    @State private var draft = ""
    @State private var attachOpen = false
    @State private var pickingFiles = false
    @State private var look: CGPoint? = nil
    @State private var lastMove = Date.distantPast
    @State private var panel: PanelKind?
    @State private var showOnboarding = false
    @State private var cycleShape = "bear"
    @State private var shapes: [(id: String, name: String)] = []
    @State private var flashCount = 0
    @State private var shakeCount = 0
    @State private var keystrokeCount = 0
    @State private var lastCount = 0
    @FocusState private var typing: Bool
    #if os(iOS)
    @StateObject private var dictation = Dictation()
    #endif

    /// Margen lateral de la columna. Es simetrico (la columna sigue centrada en la ventana)
    /// pero deja libre el rail de la izquierda: antes el texto y el "pensando" quedaban debajo.
    private var sideInset: CGFloat {
        #if os(macOS)
        return 96
        #else
        return 22
        #endif
    }

    private var caption: String {
        switch wixis.mood {
        case "thinking": return "PENSANDO"
        case "working", "coding", "building", "debugging", "researching", "searching": return "TRABAJANDO"
        case "talking", "speaking": return "HABLANDO"
        case "listening": return "ESCUCHANDO"
        case "waiting": return "ESPERANDO"
        case "error": return "SIN CONEXIÓN"
        case "done": return "LISTO"
        default: return "EN LÍNEA"
        }
    }

    var body: some View {
        GeometryReader { geo in
        ZStack {
            AmbientBackground(mood: wixis.mood)
            VStack(spacing: 0) {
                TopBar(right: topRight)
                    .padding(.horizontal, max(0, sideInset - 28))
                    .staggered(0.0, y: -10)
                eyes(min(300, max(150, geo.size.height * 0.32)), in: geo.size)
                    .staggered(0.06, y: 12)
                transcript
                // Hueco para la barra: asi la conversacion nunca queda debajo.
                Color.clear.frame(height: 116)
            }
            // La barra va anclada abajo y centrada en la ventana entera: el rail de la
            // izquierda flota encima del margen y no la desplaza ni la recorta.
            .overlay(alignment: .bottom) {
                VStack(spacing: 8) {
                    if attachOpen { attachPanel }
                    attachChips
                    inputBar
                }
                .padding(.bottom, 8)
            }
            .animation(.spring(response: 0.42, dampingFraction: 0.9), value: panel)

            VStack(spacing: 10) {
                if let n = wixis.notice {
                    Button {
                        withAnimation(.easeOut(duration: 0.2)) { wixis.notice = nil }
                    } label: {
                        WXInlineStatus(text: n, done: n.hasPrefix("adjuntado"))
                    }
                    .buttonStyle(.plain)
                    .transition(.asymmetric(
                        insertion: .offset(y: 14).combined(with: .opacity),
                        removal: .opacity))
                }
                if let e = wixis.error {
                    VStack(spacing: 10) {
                        NoticeCard(text: e, kind: .error) {
                            withAnimation(.easeOut(duration: 0.2)) { wixis.error = nil }
                        }
                        SecondaryButton(title: "reintentar") {
                            Task { await wixis.waitForServer() }
                        }
                    }
                    .transition(.asymmetric(
                        insertion: .offset(y: 20).combined(with: .opacity).combined(with: .scale(scale: 0.97)),
                        removal: .opacity))
                }
            }
            .frame(maxWidth: 520)
            .padding(.horizontal, 24)
            .padding(.bottom, 104)
            .frame(maxHeight: .infinity, alignment: .bottom)
            .animation(.spring(response: 0.42, dampingFraction: 0.85), value: wixis.notice)
            .animation(.spring(response: 0.42, dampingFraction: 0.85), value: wixis.error)
            .zIndex(2)

            if let a = wixis.approval {
                ApprovalCard(approval: a) { allow in
                    Task { await wixis.approve(allow) }
                }
                .transition(.asymmetric(
                    insertion: .scale(scale: 0.94).combined(with: .opacity).combined(with: .offset(y: 26)),
                    removal: .opacity.combined(with: .scale(scale: 0.97))))
                .zIndex(3)
            }

            if let p = panel {
                panelView(p)
                    .transition(.asymmetric(
                        insertion: .move(edge: .trailing).combined(with: .opacity),
                        removal: .move(edge: .trailing).combined(with: .opacity)))
                    .zIndex(4)
            }

            if panel == nil {
                #if os(macOS)
                HStack {
                    VStack(spacing: 18) {
                        railButton("face.smiling", .faces)
                        railButton("circle.hexagongrid", .connectors)
                        railButton("slider.horizontal.3", .settings)
                        railButton("clock.arrow.circlepath", .history)
                    }
                    .padding(.vertical, 20)
                    .padding(.horizontal, 10)
                    .background(
                        Capsule().fill(Color.white.opacity(0.022))
                    )
                    .overlay(
                        Capsule().strokeBorder(Color.white.opacity(0.07), lineWidth: 1)
                    )
                    .padding(.leading, 14)
                    Spacer()
                }
                .frame(maxHeight: .infinity, alignment: .center)
                .transition(.opacity)
                .zIndex(1)
                #endif
            }

            if showOnboarding {
                OnboardingView(wixis: wixis) { showOnboarding = false }
                    .transition(.opacity.combined(with: .scale(scale: 1.02)))
                    .zIndex(5)
            }
        }
        #if os(iOS)
        .fileImporter(isPresented: $pickingFiles, allowedContentTypes: [.item], allowsMultipleSelection: true) { result in
            if case let .success(urls) = result { wixis.attach(urls) }
        }
        #endif
        .animation(.spring(response: 0.44, dampingFraction: 0.86), value: panel)
        .animation(.easeInOut(duration: 0.25), value: wixis.approval?.id)
        .animation(.easeInOut(duration: 0.35), value: showOnboarding)
        .animation(.spring(response: 0.4, dampingFraction: 0.85), value: wixis.messages.count)
        .task {
            await wixis.waitForServer()
            showOnboarding = wixis.serverReady && !(wixis.config.onboarded ?? false)
            shapes = AvatarShape.all.map { (id: $0.id, name: $0.name) }
            lastCount = wixis.messages.count
        }
        .onChange(of: wixis.thinking) { _, busy in
            if busy {
                startCycle()
            } else {
                cycleShape = wixis.faceShape
                if (wixis.config.voice ?? true), let last = wixis.messages.last, !last.mine {
                    Speaker.shared.speak(last.text)
                }
            }
        }
        .onChange(of: wixis.messages.count) { _, count in
            if count > lastCount {
                if let last = wixis.messages.last, !last.mine { flashCount += 1 }
                if wixis.mood == "error" { shakeCount += 1 }
            }
            lastCount = count
        }
        .onChange(of: draft) { _, _ in keystrokeCount += 1 }

        // Solo en el Mac: en el iPhone no hay puntero y este modificador no existe alli.
        #if os(macOS)
        .onContinuousHover { phase in
            switch phase {
            case .active(let p):
                let idle = Date().timeIntervalSince(lastMove) > 2.5
                lastMove = Date()
                guard idle else { look = nil; return }
                let cx = geo.size.width / 2, cy = geo.size.height * 0.35
                let nx = max(-1, min(1, (p.x - cx) / max(1, geo.size.width * 0.45)))
                let ny = max(-1, min(1, (p.y - cy) / max(1, geo.size.height * 0.45)))
                look = CGPoint(x: nx, y: ny)
            case .ended:
                look = nil
            }
        }
        #endif
        }
    }

    private var topRight: String {
        #if os(macOS)
        return wixis.serverReady ? AppBuild.label + " · mac" : "0.0 · sin servidor"
        #else
        return wixis.serverReady ? AppBuild.label + " · iphone" : "0.0 · sin mac"
        #endif
    }

    @ViewBuilder
    private func panelView(_ p: PanelKind) -> some View {
        switch p {
        case .faces:
            FacesPanel(wixis: wixis) { closePanel() }
        case .connectors:
            ConnectorsPanel(wixis: wixis) { closePanel() }
        case .settings:
            SettingsPanel(wixis: wixis) { closePanel() }
        case .history:
            HistoryPanel(messages: wixis.messages) { closePanel() }
        }
    }

    private func railButton(_ symbol: String, _ kind: PanelKind) -> some View {
        Button {
            open(kind)
        } label: {
            ZStack {
                Circle().fill(Color.white.opacity(0.04))
                Circle().strokeBorder(Color.white.opacity(0.16), lineWidth: 1.4)
                Image(systemName: symbol)
                    .font(.system(size: 19, weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.82))
            }
            .frame(width: 48, height: 48)
        }
        .buttonStyle(PressStyle(scale: 0.9))
        .hoverLift(1.06, lift: 0)
    }

    private func closePanel() { panel = nil }

    private var compact: Bool { !wixis.messages.isEmpty }

    private var assistantName: String {
        let n = (wixis.config.assistant_name ?? "").trimmingCharacters(in: .whitespaces)
        return n.isEmpty ? "WiXis" : n
    }

    @ViewBuilder
    private func eyes(_ height: CGFloat, in size: CGSize) -> some View {
        // La cara es grande SIEMPRE, tambien con la conversacion empezada: antes, en cuanto
        // habia un mensaje, se encogia a un circulito de 62 puntos.
        let lado = min(max(height, 190), size.width * 0.92)
        VStack(spacing: 12) {
            EyesView(state: wixis.mood, style: wixis.faceStyle,
                     shape: wixis.faceShape,
                     material: wixis.faceMaterial,
                     colorHex: wixis.faceColor,
                     flashCount: flashCount,
                     shakeCount: shakeCount,
                     keystrokeCount: keystrokeCount,
                     look: look)
                .frame(width: lado, height: lado)
            Text(compact ? assistantName.lowercased() : caption)
                .font(WX.mono(compact ? 9 : 11, .medium))
                .tracking(compact ? 2.4 : 5)
                .foregroundStyle(Color.white.opacity(0.30))
                .contentTransition(.opacity)
        }
        .padding(.top, compact ? 10 : 18)
        .padding(.bottom, compact ? 4 : 10)
        .frame(maxWidth: .infinity)
        .animation(.spring(response: 0.5, dampingFraction: 0.86), value: compact)
    }

    private var transcript: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 22) {
                    if wixis.messages.isEmpty && wixis.serverReady {
                        HintText(text: "pregúntame lo que quieras")
                            .frame(maxWidth: .infinity, alignment: .center)
                            .padding(.top, 40)
                            .transition(.opacity)
                    }
                    ForEach(wixis.messages) { m in
                        Group {
                            if m.mine {
                                VStack(alignment: .leading, spacing: 7) {
                                    if !m.files.isEmpty {
                                        HStack(spacing: 6) {
                                            ForEach(m.files) { f in
                                                HStack(spacing: 5) {
                                                    Image(systemName: icono(f.name))
                                                        .font(.system(size: 9, weight: .medium))
                                                    Text(f.name)
                                                        .font(WX.mono(9))
                                                        .lineLimit(1)
                                                }
                                                .padding(.horizontal, 9)
                                                .frame(height: 22)
                                                .background(Capsule().fill(Color.white.opacity(0.07)))
                                                .overlay(Capsule().strokeBorder(Color.white.opacity(0.12), lineWidth: 1))
                                                .foregroundStyle(Color.white.opacity(0.72))
                                            }
                                        }
                                    }
                                    Text(m.text)
                                        .font(WX.mono(13.5))
                                        .tracking(0.3)
                                        .foregroundStyle(Color.white.opacity(0.38))
                                }
                            } else {
                                HStack(alignment: .bottom, spacing: 2) {
                                    Text(m.text)
                                        .font(WX.sans(23, .light))
                                        .foregroundStyle(Color.white.opacity(0.92))
                                        .lineSpacing(5)
                                    if let last = wixis.messages.last, last.id == m.id,
                                       wixis.mood == "talking" {
                                        BlinkingCaret()
                                            .padding(.bottom, 3)
                                    }
                                }
                            }
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.horizontal, sideInset)
                        .transition(.asymmetric(
                            insertion: .offset(y: 18).combined(with: .opacity),
                            removal: .opacity))
                    }
                    if wixis.thinking {
                        ThinkingBadge()
                            .padding(.horizontal, sideInset)
                            .transition(.opacity.combined(with: .move(edge: .bottom)))
                    }
                    Color.clear.frame(height: 1).id("bottom")
                }
                .padding(.top, 26)
                .padding(.bottom, 16)
                .animation(.spring(response: 0.45, dampingFraction: 0.88), value: wixis.messages.count)
                .animation(.easeInOut(duration: 0.25), value: wixis.thinking)
                .animation(.easeInOut(duration: 0.3), value: wixis.serverReady)
            }
            .overlay(alignment: .top) {
                LinearGradient(colors: [Color.black, Color.black.opacity(0.75), Color.black.opacity(0)],
                               startPoint: .top, endPoint: .bottom)
                    .frame(height: 34)
                    .allowsHitTesting(false)
            }
            .onChange(of: wixis.messages.count) { _, _ in
                withAnimation(.spring(response: 0.5, dampingFraction: 0.9)) {
                    proxy.scrollTo("bottom", anchor: .bottom)
                }
            }
        }
    }

    private func pickFiles() {
        #if os(iOS)
        pickingFiles = true
        #else
        let panel = NSOpenPanel()
        panel.canChooseFiles = true
        panel.canChooseDirectories = false
        panel.allowsMultipleSelection = true
        panel.prompt = "adjuntar"
        if panel.runModal() == .OK { wixis.attach(panel.urls) }
        #endif
    }

    private func pickFolder() {
        #if os(macOS)
        let panel = NSOpenPanel()
        panel.canChooseFiles = false
        panel.canChooseDirectories = true
        panel.allowsMultipleSelection = false
        panel.prompt = "usar esta carpeta"
        if panel.runModal() == .OK, let u = panel.url { wixis.setFolder(u.path) }
        #endif
    }

    @ViewBuilder
    private var attachChips: some View {
        if !wixis.subiendo.isEmpty {
            HStack(spacing: 8) {
                WXInlineStatus(text: "subiendo " + wixis.subiendo)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, sideInset)
            .padding(.bottom, 6)
            .transition(.opacity.combined(with: .move(edge: .bottom)))
        }
        if !wixis.adjuntos.isEmpty || !wixis.carpeta.isEmpty {
            HStack(spacing: 8) {
                ForEach(wixis.adjuntos) { a in
                    HStack(spacing: 6) {
                        #if os(macOS)
                        if let img = NSImage(contentsOfFile: a.path), !a.path.isEmpty {
                            Image(nsImage: img)
                                .resizable()
                                .aspectRatio(contentMode: .fill)
                                .frame(width: 20, height: 20)
                                .clipShape(RoundedRectangle(cornerRadius: 4))
                        } else {
                            Image(systemName: "doc")
                                .font(.system(size: 10))
                                .foregroundStyle(Color.white.opacity(0.6))
                        }
                        #endif
                        Text(a.name)
                            .font(WX.mono(9))
                            .foregroundStyle(Color.white.opacity(0.75))
                            .lineLimit(1)
                    }
                    .padding(.horizontal, 10)
                    .frame(height: 26)
                    .background(Capsule().fill(Color.white.opacity(0.08)))
                    .overlay(Capsule().strokeBorder(Color.white.opacity(0.10), lineWidth: 1))
                    .transition(.scale(scale: 0.8).combined(with: .opacity))
                }
                if !wixis.carpeta.isEmpty {
                    Text("carpeta: " + (wixis.carpeta as NSString).lastPathComponent)
                        .font(WX.mono(9))
                        .padding(.horizontal, 10)
                        .frame(height: 24)
                        .background(Capsule().fill(Color.white.opacity(0.08)))
                        .foregroundStyle(Color.white.opacity(0.72))
                }
                Spacer(minLength: 0)
            }
            .padding(.horizontal, sideInset)
            .padding(.bottom, 6)
            .transition(.opacity.combined(with: .move(edge: .bottom)))
        }
    }

    private var inputBar: some View {
        HStack(spacing: 10) {
            // Panel propio de la app, con su animacion: nada de menus del sistema.
            Button {
                withAnimation(.spring(response: 0.40, dampingFraction: 0.74)) { attachOpen.toggle() }
            } label: {
                ZStack {
                    Circle().fill(Color.white.opacity(attachOpen ? 0.11 : 0.05))
                    Circle().strokeBorder(Color.white.opacity(attachOpen ? 0.28 : 0.14), lineWidth: 1.2)
                    Image(systemName: "plus")
                        .font(.system(size: 15, weight: .semibold))
                        .foregroundStyle(Color.white.opacity(0.9))
                        .rotationEffect(.degrees(attachOpen ? 45 : 0))
                }
                .frame(width: 38, height: 38)
                .scaleEffect(attachOpen ? 1.04 : 1)
            }
            .buttonStyle(.plain)
            .fixedSize()
            #if os(iOS)
            IconButton(symbol: dictation.listening ? "waveform" : "mic",
                       active: dictation.listening) {
                dictation.toggle()
                if !dictation.listening { draft = dictation.transcript }
            }
            .padding(.leading, 4)
            #endif

            CapsuleField(focused: typing) {
                TextField("habla o escribe", text: $draft)
                    .textFieldStyle(.plain)
                    .font(WX.mono(15))
                    .tracking(0.3)
                    .foregroundStyle(Color.white.opacity(0.9))
                    .focused($typing)
                    .onSubmit(submit)
                if wixis.thinking {
                    Button {
                        wixis.cancel()
                    } label: {
                        ZStack {
                            Circle().fill(Color.white.opacity(0.10))
                            Circle().strokeBorder(Color.white.opacity(0.22), lineWidth: 1)
                            RoundedRectangle(cornerRadius: 2)
                                .fill(Color.white.opacity(0.85))
                                .frame(width: 10, height: 10)
                        }
                        .frame(width: 30, height: 30)
                    }
                    .buttonStyle(PressStyle(scale: 0.9))
                    .help("cancelar")
                    .padding(.trailing, 4)
                } else {
                    SendButton(enabled: !draft.trimmingCharacters(in: .whitespaces).isEmpty, action: submit)
                        .padding(.trailing, 0)
                }
            }
        }
        .padding(.horizontal, sideInset)
        .padding(.bottom, 16)
        .padding(.top, 12)
        .staggered(0.12, y: 18)
    }

    // Panel de adjuntar: dentro de la app, con su animacion y su tipografia.
    private var attachPanel: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("AÑADIR")
                .font(WX.mono(8.5, .medium))
                .tracking(2.4)
                .foregroundStyle(Color.white.opacity(0.28))
            HStack(spacing: 10) {
                attachRow("photo.on.rectangle", "fotos y archivos") {
                    pickFiles()
                    withAnimation(.spring(response: 0.35, dampingFraction: 0.85)) { attachOpen = false }
                }
                attachRow("folder", "carpeta") {
                    pickFolder()
                    withAnimation(.spring(response: 0.35, dampingFraction: 0.85)) { attachOpen = false }
                }
                if !wixis.adjuntos.isEmpty || !wixis.carpeta.isEmpty {
                    attachRow("xmark", "quitar") {
                        withAnimation(.spring(response: 0.35, dampingFraction: 0.85)) {
                            wixis.adjuntos = []
                            wixis.carpeta = ""
                            attachOpen = false
                        }
                    }
                }
            }
        }
        .padding(14)
        .frame(maxWidth: 430)
        .background(RoundedRectangle(cornerRadius: 22, style: .continuous).fill(Color.black.opacity(0.94)))
        .overlay(RoundedRectangle(cornerRadius: 22, style: .continuous).strokeBorder(Color.white.opacity(0.11), lineWidth: 1))
        .shadow(color: .black.opacity(0.65), radius: 26, y: 12)
        .transition(.asymmetric(
            insertion: .scale(scale: 0.84, anchor: .bottomLeading)
                .combined(with: .opacity)
                .combined(with: .offset(y: 12)),
            removal: .scale(scale: 0.94, anchor: .bottomLeading).combined(with: .opacity)))
    }

    /// Un icono para el archivo, segun lo que sea.
    private func icono(_ nombre: String) -> String {
        switch (nombre as NSString).pathExtension.lowercased() {
        case "png", "jpg", "jpeg", "heic", "gif", "webp", "tiff", "bmp": return "photo"
        case "pdf": return "doc.richtext"
        case "mp4", "mov", "m4v", "avi", "mkv", "webm": return "film"
        case "swift", "py", "js", "ts", "json", "sh", "md", "txt", "html", "css": return "chevron.left.forwardslash.chevron.right"
        case "zip", "tar", "gz": return "archivebox"
        default: return "doc"
        }
    }

    private func attachRow(_ symbol: String, _ title: String, _ action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 8) {
                ZStack {
                    Circle().fill(Color.white.opacity(0.05))
                    Circle().strokeBorder(Color.white.opacity(0.12), lineWidth: 1)
                    Image(systemName: symbol)
                        .font(.system(size: 16, weight: .regular))
                        .foregroundStyle(Color.white.opacity(0.8))
                }
                .frame(width: 44, height: 44)
                Text(title)
                    .font(WX.mono(9.5))
                    .tracking(0.8)
                    .foregroundStyle(Color.white.opacity(0.65))
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Color.white.opacity(0.025)))
        }
        .buttonStyle(.plain)
    }

    private func open(_ p: PanelKind) {
        withAnimation(.spring(response: 0.44, dampingFraction: 0.86)) { panel = p }
    }

    private func startCycle() {
        guard !shapes.isEmpty else { return }
        Task {
            var i = 0
            while wixis.thinking {
                cycleShape = shapes[i % shapes.count].id
                i += 1
                try? await Task.sleep(nanoseconds: 500_000_000)
            }
            cycleShape = wixis.faceShape
        }
    }

    private func submit() {
        let t = draft
        draft = ""
        wixis.send(t)
    }
}

struct ApprovalCard: View {
    let approval: Approval
    let answer: (String) -> Void
    @State private var appear = false

    var body: some View {
        WXCard {
            VStack(alignment: .leading, spacing: 16) {
                MonoLabel("quiere ejecutar esto en tu mac")
                Text(approval.command)
                    .font(WX.mono(11.5))
                    .foregroundStyle(Color.white.opacity(0.88))
                    .padding(14)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(RoundedRectangle(cornerRadius: 12).fill(Color.black.opacity(0.6)))
                    .overlay(RoundedRectangle(cornerRadius: 12)
                        .strokeBorder(Color.white.opacity(0.08), lineWidth: 1))
                    .textSelection(.enabled)
                Text(approval.reason)
                    .font(WX.mono(11))
                    .foregroundStyle(Color.white.opacity(0.40))
                    .fixedSize(horizontal: false, vertical: true)
                HStack(spacing: 8) {
                    SecondaryButton(title: "no permitir") { answer("false") }
                    Spacer(minLength: 0)
                    SecondaryButton(title: "siempre") { answer("always") }
                    PrimaryButton(title: "permitir") { answer("true") }
                }
                .staggered(0.06, y: 8)
            }
        }
        .frame(maxWidth: 440)
        .padding(24)
        .breathingBorder(RoundedRectangle(cornerRadius: 20, style: .continuous), low: 0.06, high: 0.26)
        .scaleEffect(appear ? 1 : 0.96)
        .opacity(appear ? 1 : 0)
        .onAppear {
            withAnimation(.spring(response: 0.5, dampingFraction: 0.8)) { appear = true }
        }
    }
}
