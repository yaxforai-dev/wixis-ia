import SwiftUI

/// La forma REAL de Moodbots, dibujada por el motor original de kitze/moodbots
/// (JavaScriptCore + engine.js, MIT). Estados, expresiones y morphing son los de verdad.
/// Los materiales son la capa de WiXis: filtros de Core Image en la capa, no un dibujo aparte.
struct ShapeFace: View {
    let name: String
    var time: Double = 0
    var state: String = "idle"
    var material: String = "flat"
    var colorHex: String = "#ef4568"
    var look: CGPoint? = nil

    /// Los estados del motor tienen sus nombres: "talking" no existe (es "speaking") y
    /// "error" tampoco (es "blocked"). Si no se traducen, el boton no cambia nada.
    static func estadoWeb(_ s: String) -> String {
        switch s {
        case "talking", "speaking": return "speaking"
        case "error", "blocked": return "blocked"
        case "idle", "thinking", "working", "waiting", "done": return s
        case "excited", "listening", "coding", "debugging", "searching", "building": return s
        default: return "idle"
        }
    }

    var body: some View {
        // El motor de la web coloca la figura por el ancho del lienzo, asi que el lienzo
        // tiene que ser CUADRADO: en una vista mas ancha que alta se salia por abajo y
        // aparecia el corte recto. Cuadrado y sin sombra ni velo encima, que dibujaban el
        // rectangulo de la vista.
        WebFace(shape: name, material: material, color: colorHex, state: Self.estadoWeb(state))
            .aspectRatio(1, contentMode: .fit)
            // Sin .id: el muñeco se dibuja en la misma vista y el estado se le manda al cargar
            // y en cada cambio. Con .id no se veia nada (la URL con ancla no cargaba).
    }
}

// MARK: - Materiales con filtros de Core Image sobre la capa (macOS).
// En iOS se queda el dibujo tal cual, sin filtros.

#if os(macOS)
import AppKit
import QuartzCore

struct MaterialLayer<Content: View>: NSViewRepresentable {
    let material: String
    @ViewBuilder var content: Content

    func makeNSView(context: Context) -> FilterHost {
        let host = FilterHost()
        let inner = NSHostingView(rootView: content)
        inner.translatesAutoresizingMaskIntoConstraints = false
        host.addSubview(inner)
        NSLayoutConstraint.activate([
            inner.leadingAnchor.constraint(equalTo: host.leadingAnchor),
            inner.trailingAnchor.constraint(equalTo: host.trailingAnchor),
            inner.topAnchor.constraint(equalTo: host.topAnchor),
            inner.bottomAnchor.constraint(equalTo: host.bottomAnchor),
        ])
        host.filters = Self.filters(for: material)
        return host
    }

    func updateNSView(_ host: FilterHost, context: Context) {
        host.filters = Self.filters(for: material)
    }

    static func filters(for material: String) -> [CIFilter] {
        func make(_ name: String, _ params: [String: Any]) -> CIFilter? {
            guard let f = CIFilter(name: name) else { return nil }
            for (k, v) in params { f.setValue(v, forKey: k) }
            return f
        }
        var out: [CIFilter] = []
        switch material {
        case "pixel":
            if let f = make("CIPixellate", ["inputScale": 4.2, "inputCenter": CIVector(x: 0, y: 0)]) { out.append(f) }
            if let f = make("CIColorPosterize", ["inputLevels": 6.0]) { out.append(f) }
        case "fluffy":
            // El abrigo de pelo ya se dibuja en Metal con sus propias luces: nada de filtros
            // encima, que lo emborronarian.
            break
        case "glass":
            if let f = make("CIBloom", ["inputRadius": 12.0, "inputIntensity": 0.55]) { out.append(f) }
            if let f = make("CIGaussianBlur", ["inputRadius": 1.1]) { out.append(f) }
        case "clay":
            if let f = make("CIColorControls", ["inputSaturation": 0.94, "inputContrast": 1.06, "inputBrightness": 0.02]) { out.append(f) }
            if let f = make("CIGaussianBlur", ["inputRadius": 0.6]) { out.append(f) }
        case "chrome":
            if let f = make("CIColorControls", ["inputSaturation": 0.0, "inputContrast": 1.28, "inputBrightness": 0.06]) { out.append(f) }
            if let f = make("CIBloom", ["inputRadius": 10.0, "inputIntensity": 0.5]) { out.append(f) }
        case "holo":
            if let f = make("CIColorControls", ["inputSaturation": 1.45, "inputContrast": 1.05]) { out.append(f) }
            if let f = make("CIBloom", ["inputRadius": 14.0, "inputIntensity": 0.6]) { out.append(f) }
        default:
            break
        }
        return out
    }
}

final class FilterHost: NSView {
    var filters: [CIFilter] = [] {
        didSet { apply() }
    }

    override init(frame frameRect: NSRect) {
        super.init(frame: frameRect)
        wantsLayer = true
        layerUsesCoreImageFilters = true
    }

    required init?(coder: NSCoder) {
        super.init(coder: coder)
        wantsLayer = true
        layerUsesCoreImageFilters = true
    }

    private func apply() {
        guard let layer else { return }
        layer.filters = filters.isEmpty ? nil : filters
    }
}
#else
struct MaterialLayer<Content: View>: View {
    let material: String
    @ViewBuilder var content: Content

    /// Los estados del motor tienen sus nombres: "talking" no existe (es "speaking") y
    /// "error" tampoco (es "blocked"). Si no se traducen, el boton no cambia nada.
    static func estadoWeb(_ s: String) -> String {
        switch s {
        case "talking", "speaking": return "speaking"
        case "error", "blocked": return "blocked"
        case "idle", "thinking", "working", "waiting", "done": return s
        case "excited", "listening", "coding", "debugging", "searching", "building": return s
        default: return "idle"
        }
    }

    var body: some View {
        content
    }
}
#endif
