#if os(macOS)
import SwiftUI
import CoreGraphics
import AppKit

/// Solo para la compilacion automatica: si existe WIXIS_CAPTURA con una ruta,
/// la app se dibuja a si misma en un PNG y se cierra. Sin esa variable no hace nada.
enum Captura {
    static func instalarSiSePide() {
        let entorno = ProcessInfo.processInfo.environment
        guard let ruta = entorno["WIXIS_CAPTURA"], !ruta.isEmpty else { return }
        let espera = Double(entorno["WIXIS_CAPTURA_ESPERA"] ?? "5") ?? 5
        // Con FOTOGRAMAS > 1 se saca una serie (para poder juzgar animaciones en
        // el Mac de compilacion): deja la ventana avanzar entre foto y foto.
        let cuantos = max(1, Int(entorno["WIXIS_CAPTURA_FOTOGRAMAS"] ?? "1") ?? 1)
        let intervalo = max(0.02, Double(entorno["WIXIS_CAPTURA_INTERVALO"] ?? "0.09") ?? 0.09)
        DispatchQueue.main.asyncAfter(deadline: .now() + espera) {
            for k in 0..<cuantos {
                let destino: String
                if cuantos <= 1 {
                    destino = ruta
                } else {
                    let base = (ruta as NSString).deletingPathExtension
                    destino = "\(base)-\(k + 1).png"
                }
                escribir(destino)
                if k < cuantos - 1 {
                    // Deja correr el run loop: asi la animacion avanza de verdad.
                    RunLoop.current.run(until: Date().addingTimeInterval(intervalo))
                }
            }
            NSApp.terminate(nil)
        }
    }

    private static func escribir(_ ruta: String) {
        guard let ventana = NSApp.windows.first(where: { $0.isVisible }),
              let vista = ventana.contentView else { return }
        let caja = vista.bounds
        guard caja.width > 1, caja.height > 1,
              let rep = vista.bitmapImageRepForCachingDisplay(in: caja) else { return }
        vista.cacheDisplay(in: caja, to: rep)
        if let datos = rep.representation(using: .png, properties: [:]) {
            try? datos.write(to: URL(fileURLWithPath: ruta))
        }
    }
}

@main
struct WiXisMacApp: App {
    @StateObject private var server = ServerController()
    @StateObject private var wixis = WiXis(base: URL(string: "http://127.0.0.1:8791/")!)

    var body: some Scene {
        WindowGroup("WiXis IA") {
            ChatScreen(wixis: wixis)
                .frame(minWidth: 480, minHeight: 380)
                .onAppear {
                    Captura.instalarSiSePide()
                    server.onPort = { newPort in
                        wixis.setBase(URL(string: "http://127.0.0.1:\(newPort)/")!)
                    }
                    wixis.restartServer = { server.stop(); server.start() }
                    server.start()
                }
                .onChange(of: server.ready) { _, isReady in
                    if isReady {
                        Task {
                            await wixis.loadConfig()
                            // La pantalla la pide y la comprueba la APP, no un ayudante suelto:
                            // TCC apunta el permiso a WiXis, y un binario aparte no lo hereda.
                            wixis.revisarPermisoPantalla(pedir: true)
                        }
                    }
                }
                .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in
                    // Al volver a la app se vuelve a mirar: si acaba de activarlo, ya cuenta.
                    wixis.revisarPermisoPantalla(pedir: false)
                }
                .onChange(of: server.error) { _, message in
                    if let message { wixis.error = message }
                }
        }
        .windowStyle(.hiddenTitleBar)
        .defaultSize(width: 820, height: 900)
        .windowResizability(.contentMinSize)
        .commands { CommandGroup(replacing: .newItem) {} }
    }
}
#endif
