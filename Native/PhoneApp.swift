#if os(iOS)
import SwiftUI

@main
struct WiXisPhoneApp: App {
    @StateObject private var link = MacLink()
    var body: some Scene {
        WindowGroup {
            Group {
                if link.connected {
                    PhoneChat(link: link)
                } else {
                    PhoneConnect(link: link)
                }
            }
            .preferredColorScheme(.dark)
            .onOpenURL { link.accept($0) }
        }
    }
}

final class MacLink: ObservableObject {
    @Published var connected = false
    @Published var address: String
    @Published var code: String
    @Published var connecting = false
    @Published var failure: String?
    /// El Mac responde ahora mismo.
    @Published var reachable = true
    private let d = UserDefaults.standard

    init() {
        address = d.string(forKey: "wixis.address") ?? ""
        code = d.string(forKey: "wixis.code") ?? ""
    }

    var hostPort: String {
        var h = address.trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: "http://", with: "")
            .replacingOccurrences(of: "https://", with: "")
        while h.hasSuffix("/") { h.removeLast() }
        if !h.contains(":") { h += ":8791" }
        return h
    }

    var baseURL: URL { URL(string: "http://\(hostPort)/") ?? URL(string: "http://127.0.0.1:8791/")! }

    func connect() {
        d.set(address, forKey: "wixis.address")
        d.set(code, forKey: "wixis.code")
        failure = nil
        connecting = true
        let c = code.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? code
        Task { @MainActor in
            var ok = false
            if let u = URL(string: "http://\(hostPort)/api/state?code=\(c)") {
                if let (_, resp) = try? await URLSession.shared.data(from: u),
                   let http = resp as? HTTPURLResponse, http.statusCode == 200 {
                    ok = true
                }
            }
            connecting = false
            if ok {
                connected = true
                await Self.guardarCredenciales(hostPort: hostPort, code: c)
            } else {
                failure = "no encuentro tu mac. mira la dirección y el código, y que los dos estéis en la misma wifi."
            }
        }
    }

    /// Al emparejar se trae lo necesario para hablar sin el Mac y se guarda en el Keychain.
    private static func guardarCredenciales(hostPort: String, code: String) async {
        guard let u = URL(string: "http://\(hostPort)/api/pair?code=\(code)") else { return }
        var req = URLRequest(url: u)
        req.timeoutInterval = 6
        guard let (data, _) = try? await URLSession.shared.data(for: req),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
        if let base = obj["proveedor"] as? String, !base.isEmpty { PhoneKeychain.save(base, for: PhoneKeychain.proveedor) }
        if let modelo = obj["modelo"] as? String, !modelo.isEmpty { PhoneKeychain.save(modelo, for: PhoneKeychain.modelo) }
        if let clave = obj["clave"] as? String, !clave.isEmpty { PhoneKeychain.save(clave, for: PhoneKeychain.clave) }
    }

    func accept(_ url: URL) {
        guard url.scheme == "wixis",
              let comps = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return }
        let items = comps.queryItems ?? []
        if let h = items.first(where: { $0.name == "host" })?.value, !h.isEmpty { address = h }
        if let k = items.first(where: { $0.name == "code" })?.value, !k.isEmpty { code = k }
        connect()
    }

    /// Comprueba si el Mac sigue ahi, sin molestar: una peticion corta cada pocos segundos.
    func probe() async {
        var req = URLRequest(url: baseURL.appendingPathComponent("api/state"))
        req.timeoutInterval = 3
        let ok: Bool
        if let (_, resp) = try? await URLSession.shared.data(for: req),
           let http = resp as? HTTPURLResponse, http.statusCode == 200 {
            ok = true
        } else {
            ok = false
        }
        await MainActor.run {
            if reachable != ok { reachable = ok }
        }
    }

    func watch() {
        Task {
            while !Task.isCancelled {
                await probe()
                try? await Task.sleep(nanoseconds: 4_000_000_000)
            }
        }
    }

    func disconnect() {
        d.removeObject(forKey: "wixis.address")
        d.removeObject(forKey: "wixis.code")
        address = ""; code = ""
        connected = false
    }
}

struct PhoneChat: View {
    @ObservedObject var link: MacLink
    @StateObject private var wixis: WiXis
    @State private var drawer = false
    @State private var arrastre: CGFloat = 0

    init(link: MacLink) {
        self.link = link
        _wixis = StateObject(wrappedValue: WiXis(base: link.baseURL))
    }

    var body: some View {
        ZStack(alignment: .leading) {
            ChatScreen(wixis: wixis)
                .overlay(alignment: .topLeading) {
                    Button {
                        withAnimation(.spring(response: 0.32, dampingFraction: 0.86)) { drawer = true }
                    } label: {
                        Image(systemName: "line.3.horizontal")
                            .font(.system(size: 17, weight: .semibold))
                            .foregroundStyle(Color.white.opacity(0.55))
                            .frame(width: 44, height: 44)
                    }
                    .buttonStyle(.plain)
                    .padding(.leading, 8)
                    .padding(.top, 8)
                }
                .overlay(alignment: .top) {
                    if !link.reachable {
                        Text("tu ordenador se ha apagado")
                            .font(WX.mono(10))
                            .tracking(1.4)
                            .foregroundStyle(Color.white.opacity(0.55))
                            .padding(.vertical, 8)
                            .padding(.horizontal, 14)
                            .background(Capsule().fill(Color.white.opacity(0.06)))
                            .padding(.top, 54)
                            .transition(.opacity)
                    }
                }
                .gesture(
                    DragGesture(minimumDistance: 18)
                        .onEnded { g in
                            if g.translation.width > 60 && g.startLocation.x < 40 {
                                withAnimation(.spring(response: 0.32, dampingFraction: 0.86)) { drawer = true }
                            }
                        }
                )

            if drawer {
                Color.black.opacity(0.45)
                    .ignoresSafeArea()
                    .onTapGesture { withAnimation(.easeOut(duration: 0.2)) { drawer = false } }
                PhoneDrawer(wixis: wixis, link: link) {
                    withAnimation(.easeOut(duration: 0.2)) { drawer = false }
                }
                .frame(width: 290)
                .transition(.move(edge: .leading))
            }
        }
        .onAppear { link.watch() }
    }
}

/// El cajon que entra por la izquierda: conectores, historial y ajustes.
struct PhoneDrawer: View {
    @ObservedObject var wixis: WiXis
    @ObservedObject var link: MacLink
    let close: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text("wixis")
                    .font(WX.mono(13))
                    .tracking(3)
                    .foregroundStyle(Color.white.opacity(0.85))
                Spacer()
                Button { close() } label: {
                    Image(systemName: "xmark")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(Color.white.opacity(0.5))
                        .frame(width: 36, height: 36)
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 18)
            .padding(.top, 18)

            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    seccion("conectores") {
                        if wixis.connectors.isEmpty {
                            Text("no puedo comprobarlo ahora mismo")
                                .font(WX.mono(10))
                                .foregroundStyle(Color.white.opacity(0.35))
                        } else {
                            ForEach(wixis.connectors.prefix(12)) { item in
                                HStack(spacing: 10) {
                                    Circle()
                                        .fill(Color.white.opacity(item.state == "activo" ? 0.85 : 0.18))
                                        .frame(width: 6, height: 6)
                                    Text(item.name.lowercased())
                                        .font(WX.mono(11))
                                        .foregroundStyle(Color.white.opacity(0.75))
                                    Spacer()
                                }
                                .padding(.vertical, 5)
                            }
                        }
                    }
                    seccion("historial") {
                        if wixis.messages.isEmpty {
                            Text("todavia no hay nada")
                                .font(WX.mono(10))
                                .foregroundStyle(Color.white.opacity(0.35))
                        } else {
                            ForEach(wixis.messages.suffix(12).reversed()) { m in
                                Text(String(m.text.prefix(60)).lowercased())
                                    .font(WX.mono(10.5))
                                    .foregroundStyle(Color.white.opacity(0.6))
                                    .lineLimit(2)
                                    .frame(maxWidth: .infinity, alignment: .leading)
                                    .padding(.vertical, 4)
                            }
                        }
                    }
                    seccion("ajustes") {
                        Button {
                            link.disconnect()
                            close()
                        } label: {
                            Text("cambiar de mac")
                                .font(WX.mono(11))
                                .foregroundStyle(Color.white.opacity(0.75))
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(.vertical, 6)
                        }
                        .buttonStyle(.plain)
                        Text(link.reachable ? "mac conectado" : "mac apagado")
                            .font(WX.mono(9.5))
                            .tracking(1)
                            .foregroundStyle(Color.white.opacity(0.3))
                    }
                }
                .padding(.horizontal, 18)
                .padding(.top, 14)
                .padding(.bottom, 30)
            }
        }
        .frame(maxHeight: .infinity)
        .background(Color(white: 0.04))
        .ignoresSafeArea()
    }

    @ViewBuilder
    private func seccion<Content: View>(_ titulo: String, @ViewBuilder _ content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(titulo)
                .font(WX.mono(9))
                .tracking(2)
                .foregroundStyle(Color.white.opacity(0.28))
            content()
        }
    }
}

struct PhoneConnect: View {
    @ObservedObject var link: MacLink

    var body: some View {
        ZStack {
            AmbientBackground()
            VStack(spacing: 26) {
                VStack(spacing: 14) {
                    Text("WIXIS")
                        .font(WX.mono(12.5, .medium))
                        .tracking(5)
                        .foregroundStyle(Color.white.opacity(0.85))
                    Text("conéctate a tu mac")
                        .font(WX.mono(10.5))
                        .tracking(1.6)
                        .foregroundStyle(Color.white.opacity(0.30))
                }
                .padding(.top, 40)
                .staggered(0.0, y: 14)

                EyesView(state: "curious").frame(width: 240, height: 120)
                    .staggered(0.08, y: 16)

                VStack(spacing: 12) {
                    CapsuleField {
                        TextField("dirección del mac", text: $link.address)
                            .textFieldStyle(.plain)
                            .font(WX.mono(11.5))
                            .tracking(0.5)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .keyboardType(.URL)
                            .foregroundStyle(Color.white.opacity(0.9))
                    }
                    CapsuleField {
                        TextField("código de 6 cifras", text: $link.code)
                            .textFieldStyle(.plain)
                            .font(WX.mono(11.5))
                            .tracking(1.6)
                            .keyboardType(.numberPad)
                            .foregroundStyle(Color.white.opacity(0.9))
                    }
                }
                .padding(.horizontal, 30)
                .staggered(0.16, y: 14)

                Button {
                    link.connect()
                } label: {
                    Text(link.connecting ? "buscando…" : "entrar")
                        .font(WX.mono(11.5, .medium))
                        .tracking(1.6)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(Capsule().fill(Color.white.opacity(0.92)))
                        .foregroundStyle(Color.black)
                }
                .pressable()
                .hoverLift(1.02, lift: -1)
                .padding(.horizontal, 30)
                .staggered(0.24, y: 14)
                .disabled(link.address.isEmpty || link.code.isEmpty || link.connecting)
                .opacity(link.address.isEmpty || link.code.isEmpty ? 0.4 : 1)

                if let f = link.failure {
                    Text(f)
                        .font(WX.mono(9.5))
                        .foregroundStyle(Color.white.opacity(0.45))
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 34)
                }

                Text("los dos datos están en tu mac, en ajustes.\ntambién puedes escanear el qr con la cámara. misma wifi.")
                    .font(WX.mono(9.5))
                    .foregroundStyle(Color.white.opacity(0.24))
                    .multilineTextAlignment(.center)
                    .lineSpacing(3)
                    .padding(.horizontal, 34)
                    .staggered(0.32, y: 12)
                Spacer()
            }
        }
    }
}
#endif
