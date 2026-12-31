//
//  WebFace.swift
//  La cara y el selector, dibujados por el codigo original de moodbots dentro de una WKWebView
//  local (Native/Web: bundle.js, defs.js, face.html, grid.html). Sin red y sin copiar pixeles:
//  es el mismo motor que la web, con sus materiales, sus ojos y su animacion.
//
#if canImport(WebKit)
import SwiftUI
import WebKit

/// Una cadena como literal de JavaScript.
private func js(_ texto: String) -> String {
    let escapado = texto
        .replacingOccurrences(of: "\\", with: "\\\\")
        .replacingOccurrences(of: "\"", with: "\\\"")
    return "\"\(escapado)\""
}

#if os(macOS)
/// La cara grande no recibe clics: si la vista se los come, los botones de al lado no
/// responden aunque esten fuera de su marco.
final class PassthroughWebView: WKWebView {
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
}
#endif

private enum WebAssets {
    /// Las paginas y su bundle van sueltos en Recursos (asi los copia Xcode), no en una
    /// subcarpeta: se cargan por nombre y se da permiso de lectura a su misma carpeta, que es
    /// donde estan bundle.js y defs.js.
    static func cargar(_ pagina: String, en vista: WKWebView, handler: WKScriptMessageHandler? = nil,
                       ancla: String = "") {
        guard let url = Bundle.main.url(forResource: pagina, withExtension: "html") else {
            return
        }
        if let handler {
            vista.configuration.userContentController.add(handler, name: "pick")
        }
        // El estado puede ir en el ancla (#forma|material|color|estado): si el puente fallara,
        // recargar con el ancla ya deja la cara como tiene que estar.
        var destino = url
        if !ancla.isEmpty, let conAncla = URL(string: url.absoluteString + "#" + ancla) {
            destino = conAncla
        }
        vista.loadFileURL(destino, allowingReadAccessTo: url.deletingLastPathComponent())
    }

    /// El ancla con el estado, sin la almohadilla del color (que partiria la direccion).
    static func ancla(_ shape: String, _ material: String, _ color: String, _ state: String) -> String {
        [shape, material, color.replacingOccurrences(of: "#", with: ""), state].joined(separator: "|")
    }

    /// Una vista transparente, para que detras se vea el negro del panel.
    static func lienzo(interactivo: Bool) -> WKWebView {
        let config = WKWebViewConfiguration()
        #if os(macOS)
        let vista: WKWebView = interactivo
            ? WKWebView(frame: .zero, configuration: config)
            : PassthroughWebView(frame: .zero, configuration: config)
        // En macOS isOpaque es de solo lectura: el fondo se apaga por KVC.
        vista.setValue(false, forKey: "drawsBackground")
        #else
        let vista = WKWebView(frame: .zero, configuration: config)
        vista.isOpaque = false
        vista.backgroundColor = .clear
        vista.scrollView.isOpaque = false
        vista.scrollView.backgroundColor = .clear
        vista.isUserInteractionEnabled = interactivo
        #endif
        return vista
    }
}

#if os(macOS)
typealias WebLienzo = NSViewRepresentable
#else
typealias WebLienzo = UIViewRepresentable
#endif

/// La cara principal: una WKWebView que carga face.html SIN ancla (el ancla en una URL de
/// archivo puede no cargar) y le manda el estado en cuanto la pagina termina de cargar.
struct WebFace: WebLienzo {
    var shape: String
    var material: String
    var color: String
    var state: String = "idle"

    func makeCoordinator() -> Coordinator { Coordinator() }

    final class Coordinator: NSObject, WKNavigationDelegate {
        var listo = false
        var ultimo: (shape: String, material: String, color: String, state: String)?
        var reintentos = 0
        var reintentado = false

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            listo = true
            if let u = ultimo { aplicar(en: webView, u) }
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            // Si no carga, se intenta otra vez una vez (una ruta rara, un recurso a medias).
            if reintentos < 1 {
                reintentos += 1
                listo = false
                WebAssets.cargar("face", en: webView)
            }
        }

        func aplicar(en vista: WKWebView, _ p: (shape: String, material: String, color: String, state: String)) {
            guard listo else { ultimo = p; return }
            ultimo = p
            let script = "window.wixisSet ? window.wixisSet(\(js(p.shape)), \(js(p.material)), \(js(p.color)), \(js(p.state))) : 'no'"
            // Si la pagina no confirma el cambio, se reintenta una vez y, si tampoco, se
            // recarga: al cargar se le vuelve a mandar el estado. Asi un boton nunca queda mudo.
            vista.evaluateJavaScript(script) { [weak self, weak vista] resultado, error in
                guard let self, let vista else { return }
                if error == nil, (resultado as? String) == "ok" {
                    self.reintentado = false
                    return
                }
                if !self.reintentado {
                    self.reintentado = true
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
                        self.aplicar(en: vista, p)
                    }
                } else {
                    self.reintentado = false
                    self.listo = false
                    WebAssets.cargar("face", en: vista)
                }
            }
        }
    }

    private func preparar(_ vista: WKWebView, _ contexto: Context) {
        contexto.coordinator.ultimo = (shape, material, color, state)
        vista.navigationDelegate = contexto.coordinator
        WebAssets.cargar("face", en: vista)
    }

    #if os(macOS)
    func makeNSView(context: Context) -> WKWebView {
        let vista = WebAssets.lienzo(interactivo: false)
        preparar(vista, context)
        return vista
    }

    func updateNSView(_ vista: WKWebView, context: Context) {
        context.coordinator.aplicar(en: vista, (shape, material, color, state))
    }
    #else
    func makeUIView(context: Context) -> WKWebView {
        let vista = WebAssets.lienzo(interactivo: false)
        preparar(vista, context)
        return vista
    }

    func updateUIView(_ vista: WKWebView, context: Context) {
        context.coordinator.aplicar(en: vista, (shape, material, color, state))
    }
    #endif
}

/// El selector: una sola WKWebView con todas las formas, y el toque vuelve a Swift.
struct WebShapeGrid: WebLienzo {
    var material: String
    var color: String
    var selected: String
    var onPick: (String) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(onPick: onPick) }

    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
        var onPick: (String) -> Void
        var listo = false
        var ultimo: (material: String, color: String, selected: String)?

        init(onPick: @escaping (String) -> Void) { self.onPick = onPick }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let id = message.body as? String, !id.isEmpty else { return }
            onPick(id)
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            listo = true
            let u = ultimo ?? (material: "fluffy", color: "#ef4568", selected: "")
            aplicar(en: webView, material: u.material, color: u.color, selected: u.selected, forzar: true)
        }

        func aplicar(en vista: WKWebView, material: String, color: String, selected: String,
                     forzar: Bool = false) {
            guard listo else {
                ultimo = (material, color, selected)
                return
            }
            if !forzar, let u = ultimo, u.material == material, u.color == color, u.selected == selected {
                return
            }
            ultimo = (material, color, selected)
            let script = "window.wixisGrid ? window.wixisGrid(\(js(material)), \(js(color)), \(js(selected))) : 0"
            vista.evaluateJavaScript(script, completionHandler: nil)
        }
    }

    private func preparar(_ vista: WKWebView, _ contexto: Context) {
        vista.navigationDelegate = contexto.coordinator
        contexto.coordinator.ultimo = (material, color, selected)
        WebAssets.cargar("grid", en: vista, handler: contexto.coordinator)
    }

    #if os(macOS)
    func makeNSView(context: Context) -> WKWebView {
        let vista = WebAssets.lienzo(interactivo: true)
        preparar(vista, context)
        return vista
    }

    func updateNSView(_ vista: WKWebView, context: Context) {
        context.coordinator.onPick = onPick
        context.coordinator.aplicar(en: vista, material: material, color: color, selected: selected)
    }
    #else
    func makeUIView(context: Context) -> WKWebView {
        let vista = WebAssets.lienzo(interactivo: true)
        preparar(vista, context)
        return vista
    }

    func updateUIView(_ vista: WKWebView, context: Context) {
        context.coordinator.onPick = onPick
        context.coordinator.aplicar(en: vista, material: material, color: color, selected: selected)
    }
    #endif
}
#endif
