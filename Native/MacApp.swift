#if os(macOS)
import SwiftUI
import CoreGraphics
import AppKit

@main
struct WiXisMacApp: App {
    @StateObject private var server = ServerController()
    @StateObject private var wixis = WiXis(base: URL(string: "http://127.0.0.1:8791/")!)

    var body: some Scene {
        WindowGroup("WiXis IA") {
            ChatScreen(wixis: wixis)
                .frame(minWidth: 480, minHeight: 380)
                .onAppear {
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
