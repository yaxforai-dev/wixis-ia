import SwiftUI
import CoreImage
import CoreImage.CIFilterBuiltins
#if os(macOS)
import AppKit
#endif

/// Los colores y el aire de WiXis 0.0 (dirección C · Matriz).
/// Negro puro, nada de color, tipografía monoespaciada para las etiquetas.
enum WX {
    static let bg = Color.black
    static let fg = Color.white.opacity(0.92)
    static let fgSoft = Color.white.opacity(0.62)
    static let dim = Color.white.opacity(0.38)
    static let dim2 = Color.white.opacity(0.22)
    static let hair = Color.white.opacity(0.10)
    static let panel = Color.white.opacity(0.022)
    static let panelStroke = Color.white.opacity(0.06)
    static let capsule = Color.white.opacity(0.045)
    static let capsuleStroke = Color.white.opacity(0.09)
    static let solid = Color.white.opacity(0.92)

    static func mono(_ size: CGFloat, _ weight: Font.Weight = .regular) -> Font {
        .system(size: size, weight: weight, design: .monospaced)
    }
    static func sans(_ size: CGFloat, _ weight: Font.Weight = .light) -> Font {
        .system(size: size, weight: weight)
    }

    static var hairGradient: LinearGradient {
        LinearGradient(stops: [
            .init(color: .white.opacity(0), location: 0),
            .init(color: .white.opacity(0.15), location: 0.12),
            .init(color: .white.opacity(0.15), location: 0.88),
            .init(color: .white.opacity(0), location: 1),
        ], startPoint: .leading, endPoint: .trailing)
    }
}

/// Fondo: negro puro y un brillo blanco muy suave que respira. Nada más.
struct AmbientBackground: View {
    var mood: String = "idle"
    // Existe en las dos plataformas: en el iPhone se queda a cero y el brillo no se mueve.
    // (Antes solo existia en macOS y el modificador de abajo se compilaba tambien en iOS.)
    @State private var pointer: CGPoint = .zero

    private var strength: Double {
        switch mood {
        case "thinking", "working", "researching", "building": return 0.075
        case "talking", "speaking": return 0.062
        case "error": return 0.05
        default: return 0.05
        }
    }

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 60.0)) { timeline in
            let t = timeline.date.timeIntervalSinceReferenceDate
            GeometryReader { geo in
                let w = geo.size.width, h = geo.size.height
                #if os(macOS)
                let px = (pointer.x / max(1, w) - 0.5) * 26
                let py = (pointer.y / max(1, h) - 0.5) * 20
                #else
                let px: CGFloat = 0
                let py: CGFloat = 0
                #endif
                ZStack {
                    Color.black
                    RadialGradient(colors: [Color.white.opacity(strength), Color.white.opacity(0)],
                                   center: .center, startRadius: 0, endRadius: w * 0.62)
                        .frame(width: w * 1.8, height: w * 1.8)
                        .offset(x: CGFloat(sin(t * 0.22)) * w * 0.05 + px,
                                y: CGFloat(cos(t * 0.17)) * h * 0.05 - h * 0.10 + py)
                        .blur(radius: 120)
                        .animation(.easeOut(duration: 0.5), value: pointer)
                }
                .ignoresSafeArea()
                #if os(macOS)
                .onContinuousHover { phase in
                    switch phase {
                    case .active(let p): pointer = p
                    case .ended: pointer = .zero
                    }
                }
                #endif
            }
        }
    }
}

/// Un aviso de WiXis: texto mono y una barrita que respira. Nada de banners ni ruedas del
/// sistema: es la misma voz que el resto de la app.
struct WXInlineStatus: View {
    var text: String
    var done: Bool = false

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30.0)) { timeline in
            let t = timeline.date.timeIntervalSinceReferenceDate
            HStack(spacing: 9) {
                if done {
                    Image(systemName: "checkmark")
                        .font(.system(size: 8, weight: .bold))
                        .foregroundStyle(Color.white.opacity(0.6))
                } else {
                    // tres barras que suben y bajan en cadena
                    HStack(spacing: 2.5) {
                        ForEach(0..<3, id: \.self) { i in
                            let wave = 0.5 + 0.5 * sin(t * 4.6 - Double(i) * 0.9)
                            Capsule()
                                .fill(Color.white.opacity(0.55 + 0.35 * wave))
                                .frame(width: 2, height: 4 + 7 * wave)
                        }
                    }
                    .frame(width: 14, height: 12, alignment: .center)
                }
                Text(text)
                    .font(WX.mono(9.5, .medium))
                    .tracking(1.2)
                    .foregroundStyle(Color.white.opacity(0.5))
                    .lineLimit(1)
            }
            .padding(.horizontal, 12)
            .frame(height: 26)
            .background(Capsule().fill(Color.white.opacity(0.035)))
            .overlay(Capsule().strokeBorder(Color.white.opacity(0.09), lineWidth: 1))
        }
    }
}

/// La línea fina que separa la cabecera, como en los mockups.
struct HairLine: View {
    var body: some View {
        Rectangle()
            .fill(WX.hairGradient)
            .frame(height: 1)
            .opacity(0.75)
    }
}

/// Cabecera: WIXIS a la izquierda, el estado del Mac a la derecha.
struct TopBar: View {
    var right: String

    var body: some View {
        VStack(spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                Text("WIXIS")
                    .font(WX.mono(12.5, .medium))
                    .tracking(5)
                    .foregroundStyle(Color.white.opacity(0.88))
                Spacer()
                Text(right)
                    .font(WX.mono(11.5))
                    .tracking(1.4)
                    .foregroundStyle(Color.white.opacity(0.32))
            }
            .padding(.horizontal, 28)
            .padding(.top, 20)
            .padding(.bottom, 14)
            HairLine()
        }
    }
}

/// El indicador de que WiXis está pensando: tres puntos y la palabra en mono.
struct ThinkingBadge: View {
    var label: String = "pensando"

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30.0)) { timeline in
            let t = timeline.date.timeIntervalSinceReferenceDate
            HStack(spacing: 5) {
                ForEach(0..<3, id: \.self) { i in
                    let wave = 0.5 + 0.5 * sin(t * 4.4 - Double(i) * 0.8)
                    Circle()
                        .fill(Color.white)
                        .frame(width: 4.5, height: 4.5)
                        .opacity(0.20 + 0.70 * wave)
                        .scaleEffect(0.8 + 0.35 * wave)
                }
                Text(label)
                    .font(WX.mono(10.5, .medium))
                    .tracking(1.4)
                    .foregroundStyle(Color.white.opacity(0.62))
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 7)
            .background(Capsule().fill(WX.capsule))
            .overlay(Capsule().strokeBorder(WX.capsuleStroke, lineWidth: 1))
        }
    }
}

/// El cursor que parpadea mientras WiXis escribe.
struct BlinkingCaret: View {
    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 12.0)) { timeline in
            let t = timeline.date.timeIntervalSinceReferenceDate
            let on = sin(t * 5.2) > 0
            Text("▌")
                .font(WX.mono(16, .medium))
                .foregroundStyle(Color.white.opacity(on ? 0.85 : 0.12))
        }
    }
}

/// Texto de pista que respira, para cuando la pantalla está vacía.
struct HintText: View {
    let text: String

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 20.0)) { timeline in
            let t = timeline.date.timeIntervalSinceReferenceDate
            let wave = 0.5 + 0.5 * sin(t * 0.9)
            Text(text)
                .font(WX.mono(11))
                .tracking(2.4)
                .foregroundStyle(Color.white.opacity(0.14 + 0.12 * wave))
        }
    }
}

/// Un aviso de verdad: fondo sólido, texto grande y legible, con su icono.
struct NoticeCard: View {
    enum Kind { case info, error }

    let text: String
    var kind: Kind = .info
    var onClose: (() -> Void)? = nil

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            ZStack {
                Circle().fill(Color.white.opacity(0.07))
                Circle().strokeBorder(Color.white.opacity(0.14), lineWidth: 1)
                Image(systemName: kind == .error ? "exclamationmark" : "info")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.85))
            }
            .frame(width: 28, height: 28)

            VStack(alignment: .leading, spacing: 4) {
                Text(kind == .error ? "AVISO" : "WIXIS")
                    .font(WX.mono(8.5, .medium))
                    .tracking(2.2)
                    .foregroundStyle(Color.white.opacity(0.40))
                Text(text)
                    .font(WX.sans(13.5, .regular))
                    .foregroundStyle(Color.white.opacity(0.96))
                    .lineSpacing(2.5)
                    .fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: 0)
            if let onClose {
                CloseButton(action: onClose)
                    .scaleEffect(0.85)
            }
        }
        .padding(15)
        .background(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .fill(Color(red: 0.055, green: 0.055, blue: 0.062))
        )
        .overlay(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .strokeBorder(Color.white.opacity(0.13), lineWidth: 1)
        )
        .shadow(color: .black.opacity(0.65), radius: 24, y: 12)
    }
}

/// Cápsula de cristal fina: la entrada de texto y los botones de las esquinas.
struct CapsuleField<Content: View>: View {
    var focused: Bool = false
    @ViewBuilder var content: Content

    var body: some View {
        HStack(spacing: 12) { content }
            .padding(.horizontal, 20)
            .frame(height: 64)
            .background(Capsule().fill(Color.white.opacity(focused ? 0.055 : 0.035)))
            .overlay(
                Capsule().strokeBorder(focused ? Color.white.opacity(0.28) : Color.white.opacity(0.08), lineWidth: 1)
            )
            .animation(.easeOut(duration: 0.2), value: focused)
    }
}

/// Botón redondo de enviar, blanco y sólido.
struct SendButton: View {
    var enabled: Bool = true
    var action: () -> Void

    var body: some View {
        Button(action: action) {
            ZStack {
                Circle().fill(Color.white.opacity(enabled ? 0.92 : 0.18))
                Image(systemName: "arrow.right")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(Color.black.opacity(enabled ? 1 : 0.5))
            }
            .frame(width: 44, height: 44)
        }
        .buttonStyle(.plain)
        .disabled(!enabled)
    }
}

/// Botón de icono: círculo fino que se ilumina al pasar por encima.
struct IconButton: View {
    let symbol: String
    var active: Bool = false
    let action: () -> Void
    @State private var hover = false

    var body: some View {
        Button(action: action) {
            ZStack {
                Circle()
                    .fill(Color.white.opacity(active ? 0.12 : (hover ? 0.07 : 0.03)))
                Circle()
                    .strokeBorder(Color.white.opacity(active ? 0.28 : (hover ? 0.16 : 0.08)), lineWidth: 1)
                Image(systemName: symbol)
                    .font(.system(size: 12, weight: .regular))
                    .foregroundStyle(Color.white.opacity(active ? 0.95 : (hover ? 0.8 : 0.52)))
            }
            .frame(width: 32, height: 32)
            .scaleEffect(hover ? 1.06 : 1)
        }
        .buttonStyle(PressStyle(scale: 0.9))
        .onHover { hover = $0 }
        .animation(.spring(response: 0.3, dampingFraction: 0.7), value: hover)
        .animation(.spring(response: 0.3, dampingFraction: 0.7), value: active)
    }
}

/// Tarjeta para el permiso: panel negro con borde fino.
struct WXCard<Content: View>: View {
    @ViewBuilder var content: Content

    var body: some View {
        content
            .padding(20)
            .background(
                RoundedRectangle(cornerRadius: 20, style: .continuous)
                    .fill(Color.white.opacity(0.03))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 20, style: .continuous)
                    .strokeBorder(Color.white.opacity(0.09), lineWidth: 1)
            )
            .shadow(color: .black.opacity(0.8), radius: 30, y: 18)
    }
}

/// Etiqueta pequeña en mono, la que usan todos los paneles.
struct MonoLabel: View {
    let text: String

    init(_ text: String) { self.text = text }

    var body: some View {
        Text(text)
            .font(WX.mono(10.5, .medium))
            .tracking(1.6)
            .foregroundStyle(Color.white.opacity(0.34))
    }
}

/// QR dibujado en la app, sin nada de web.
enum QR {
    static func cgImage(_ s: String) -> CGImage? {
        guard !s.isEmpty else { return nil }
        let f = CIFilter.qrCodeGenerator()
        f.message = Data(s.utf8)
        f.correctionLevel = "M"
        guard let out = f.outputImage else { return nil }
        let big = out.transformed(by: CGAffineTransform(scaleX: 12, y: 12))
        return CIContext().createCGImage(big, from: big.extent)
    }
}

struct QRView: View {
    let text: String

    var body: some View {
        Group {
            if let cg = QR.cgImage(text) {
                #if os(macOS)
                Image(nsImage: NSImage(cgImage: cg, size: NSSize(width: cg.width, height: cg.height)))
                    .interpolation(.none)
                    .resizable()
                #else
                Image(uiImage: UIImage(cgImage: cg))
                    .interpolation(.none)
                    .resizable()
                #endif
            } else {
                RoundedRectangle(cornerRadius: 8).fill(Color.white.opacity(0.05))
            }
        }
        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
    }
}

/// Colores por hex, para las caras.
extension Color {
    init(hex: String) {
        var h = hex.trimmingCharacters(in: .whitespacesAndNewlines)
        if h.hasPrefix("#") { h.removeFirst() }
        if h.count == 3 { h = h.map { "\($0)\($0)" }.joined() }
        var value: UInt64 = 0
        Scanner(string: h).scanHexInt64(&value)
        let r = Double((value & 0xFF0000) >> 16) / 255.0
        let g = Double((value & 0x00FF00) >> 8) / 255.0
        let b = Double(value & 0x0000FF) / 255.0
        self.init(red: r, green: g, blue: b)
    }
}
