import SwiftUI

/// El idioma de movimiento de WiXis: todo lo que se mueve pasa por aqui para
/// que la app entera se sienta de una pieza. Respuestas cortas, casi sin rebote
/// en lo estructural, y un poco mas vivas en lo que se toca.
enum Anim {
    /// Cambios de estado que deben sentirse inmediatos (avisos, iconos).
    static let snap = Animation.spring(response: 0.22, dampingFraction: 0.86)
    /// Botones, interruptores, hover.
    static let touch = Animation.spring(response: 0.28, dampingFraction: 0.72)
    /// Paneles, cajones y cambios de pantalla.
    static let panel = Animation.spring(response: 0.44, dampingFraction: 0.90)
    /// Aparicion de contenido: mensajes, filas, tarjetas.
    static let rise = Animation.spring(response: 0.40, dampingFraction: 0.88)
    /// Lo que celebra algo.
    static let pop = Animation.spring(response: 0.34, dampingFraction: 0.66)
    /// Desvanecidos y cruces cortos.
    static let fade = Animation.easeOut(duration: 0.18)
    /// Escalonado de listas: 28 ms entre elementos, con tope de 300 ms.
    static func stagger(_ index: Int, step: Double = 0.028, tope: Double = 0.30) -> Animation {
        rise.delay(min(Double(index) * step, tope))
    }
}

/// Todo lo que se mueve cuando tocas algo.
struct PressStyle: ButtonStyle {
    var scale: CGFloat = 0.955
    var dim: Double = 0.82

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? scale : 1)
            .opacity(configuration.isPressed ? dim : 1)
            .animation(Anim.touch, value: configuration.isPressed)
    }
}

/// Se levanta un poco al pasar el ratón por encima.
struct HoverLift: ViewModifier {
    @State private var hover = false
    var scale: CGFloat = 1.025
    var lift: CGFloat = -2

    func body(content: Content) -> some View {
        content
            .scaleEffect(hover ? scale : 1)
            .offset(y: hover ? lift : 0)
            .animation(Anim.touch, value: hover)
            .onHover { hover = $0 }
    }
}

/// Aparece escalonado, para que las listas no salgan de golpe.
struct Staggered: ViewModifier {
    @State private var shown = false
    var delay: Double
    var offsetY: CGFloat = 14
    var scale: CGFloat = 0.985

    func body(content: Content) -> some View {
        content
            .opacity(shown ? 1 : 0)
            .offset(y: shown ? 0 : offsetY)
            .scaleEffect(shown ? 1 : scale)
            .onAppear {
                withAnimation(Anim.rise.delay(delay)) {
                    shown = true
                }
            }
    }
}

/// Un latido suave alrededor de una forma, para lo que está esperando respuesta.
struct BreathingBorder<S: InsettableShape>: ViewModifier {
    let shape: S
    var low: Double = 0.10
    var high: Double = 0.34

    func body(content: Content) -> some View {
        content.overlay(
            TimelineView(.animation(minimumInterval: 1.0 / 30.0)) { timeline in
                let t = timeline.date.timeIntervalSinceReferenceDate
                let wave = 0.5 + 0.5 * sin(t * 1.9)
                shape.strokeBorder(Color.white.opacity(low + (high - low) * wave), lineWidth: 1)
            }
            .allowsHitTesting(false)
        )
    }
}

/// Sacudida corta, para cuando algo va mal.
struct Shake: GeometryEffect {
    var amount: CGFloat = 7
    var shakesPerUnit: CGFloat = 3
    var animatableData: CGFloat

    func effectValue(size: CGSize) -> ProjectionTransform {
        ProjectionTransform(CGAffineTransform(
            translationX: amount * sin(animatableData * .pi * shakesPerUnit * 2), y: 0))
    }
}

extension View {
    func pressable(scale: CGFloat = 0.955) -> some View { buttonStyle(PressStyle(scale: scale)) }
    func hoverLift(_ scale: CGFloat = 1.025, lift: CGFloat = -2) -> some View {
        modifier(HoverLift(scale: scale, lift: lift))
    }
    func staggered(_ delay: Double, y: CGFloat = 14, scale: CGFloat = 0.985) -> some View {
        modifier(Staggered(delay: delay, offsetY: y, scale: scale))
    }
    func breathingBorder<S: InsettableShape>(_ shape: S, low: Double = 0.10, high: Double = 0.34) -> some View {
        modifier(BreathingBorder(shape: shape, low: low, high: high))
    }
}

// MARK: - botones

struct PrimaryButton: View {
    let title: String
    var wide: Bool = false
    var enabled: Bool = true
    var action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(WX.mono(11.5, .medium))
                .tracking(1.8)
                .padding(.horizontal, 22)
                .frame(height: 40)
                .frame(maxWidth: wide ? .infinity : nil)
                .background(
                    Capsule().fill(Color.white.opacity(enabled ? 0.94 : 0.08))
                )
                .overlay(
                    Capsule().strokeBorder(Color.white.opacity(enabled ? 0.28 : 0.10), lineWidth: 0.75)
                )
                .foregroundStyle(enabled ? Color.black : Color.white.opacity(0.35))
                .shadow(color: Color.white.opacity(enabled ? 0.10 : 0), radius: 14, y: 3)
        }
        .pressable()
        .hoverLift(enabled ? 1.02 : 1.0, lift: enabled ? -1 : 0)
        .disabled(!enabled)
    }
}

struct SecondaryButton: View {
    let title: String
    var action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(WX.mono(10.5, .medium))
                .tracking(1.6)
                .padding(.horizontal, 20)
                .frame(height: 38)
                .background(Capsule().fill(Color.white.opacity(0.045)))
                .overlay(Capsule().strokeBorder(Color.white.opacity(0.14), lineWidth: 1))
                .foregroundStyle(Color.white.opacity(0.78))
        }
        .pressable()
        .hoverLift(1.02, lift: -1)
    }
}

struct CloseButton: View {
    var action: () -> Void

    var body: some View {
        Button(action: action) {
            ZStack {
                Circle().fill(Color.white.opacity(0.05))
                Circle().strokeBorder(Color.white.opacity(0.12), lineWidth: 1)
                Image(systemName: "xmark")
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.6))
            }
            .frame(width: 30, height: 30)
        }
        .pressable(scale: 0.9)
        .hoverLift(1.08, lift: 0)
    }
}

/// El estado de un conector, tal y como lo dice el servidor.
struct StatusPill: View {
    enum Tone { case on, off, missing, soon }

    let text: String
    let tone: Tone

    private var color: Color {
        switch tone {
        case .on: return Color.white.opacity(0.85)
        case .off: return Color.white.opacity(0.34)
        case .missing: return Color.white.opacity(0.26)
        case .soon: return Color.white.opacity(0.20)
        }
    }

    var body: some View {
        HStack(spacing: 6) {
            switch tone {
            case .on:
                Circle().fill(Color.white.opacity(0.9)).frame(width: 4.5, height: 4.5)
            case .off:
                Circle().strokeBorder(Color.white.opacity(0.4), lineWidth: 1).frame(width: 5, height: 5)
            case .missing:
                Rectangle().fill(Color.white.opacity(0.3)).frame(width: 6, height: 1)
            case .soon:
                HStack(spacing: 2) {
                    ForEach(0..<3, id: \.self) { _ in
                        Circle().fill(Color.white.opacity(0.22)).frame(width: 2.2, height: 2.2)
                    }
                }
            }
            Text(text)
                .font(WX.mono(9, .medium))
                .tracking(1.2)
                .foregroundStyle(color)
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 5)
        .background(Capsule().fill(Color.white.opacity(0.03)))
        .overlay(Capsule().strokeBorder(Color.white.opacity(0.07), lineWidth: 1))
    }
}

/// Icono dentro de un círculo fino, para las filas de los paneles.
struct GlyphBadge: View {
    let symbol: String

    var body: some View {
        ZStack {
            Circle().fill(Color.white.opacity(0.035))
            Circle().strokeBorder(Color.white.opacity(0.07), lineWidth: 1)
            Image(systemName: symbol)
                .font(.system(size: 12, weight: .regular))
                .foregroundStyle(Color.white.opacity(0.62))
        }
        .frame(width: 34, height: 34)
    }
}
