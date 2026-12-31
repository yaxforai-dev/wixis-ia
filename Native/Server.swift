import Foundation
import AppKit

/// Arranca el servidor de WiXis (wixis.py) dentro del bundle, escucha en qué puerto
/// ha quedado y cuenta exactamente por qué falla si falla.
final class ServerController: ObservableObject {
    @Published var ready = false
    @Published var error: String?
    @Published var port: Int = 8791

    var onPort: ((Int) -> Void)?

    private var process: Process?
    private var pipe: Pipe?
    private var log = ""
    private var tries = 0
    private var replacedOldServer = false
    private let preferredPort = 8791

    var baseURL: URL { URL(string: "http://127.0.0.1:\(port)/")! }

    func start() {
        guard process == nil else { return }
        tries = 0
        replacedOldServer = false
        ready = false
        error = nil
        log = ""
        NotificationCenter.default.addObserver(forName: NSApplication.willTerminateNotification,
                                              object: nil, queue: .main) { [weak self] _ in
            self?.stop()
        }
        // Nunca se reutiliza un servidor que ya estuviera vivo: puede ser de una build vieja
        // y entonces faltan herramientas nuevas. Se mata lo que haya en el puerto y se arranca
        // el servidor de ESTA app.
        killStale()
    }

    func stop() {
        if let p = pipe {
            p.fileHandleForReading.readabilityHandler = nil
        }
        pipe = nil
        process?.terminate()
        process = nil
        ready = false
        let killer = Process()
        killer.executableURL = URL(fileURLWithPath: "/bin/sh")
        killer.arguments = ["-c", "for pid in $(/usr/sbin/lsof -ti tcp:\(port) 2>/dev/null); do kill -9 $pid 2>/dev/null; done"]
        try? killer.run()
    }

    // MARK: - arranque

    /// Build del servidor que esta app espera. Tiene que coincidir con BUILD en wixis.py.
    static let build = "0.0.35"

    private func killStale() {
        let killer = Process()
        killer.executableURL = URL(fileURLWithPath: "/bin/sh")
        killer.arguments = ["-c",
            "for pid in $(/usr/sbin/lsof -ti tcp:\(preferredPort) 2>/dev/null); do kill -9 $pid 2>/dev/null; done; sleep 0.4"]
        try? killer.run()
        killer.waitUntilExit()
        launch()
    }

    private func launch() {
        guard let script = Bundle.main.url(forResource: "wixis", withExtension: "py",
                                          subdirectory: "server") else {
            error = "falta el servidor dentro de la app. vuelve a descargarla."
            return
        }
        guard let python = Self.pythonPath() else {
            error = "no hay python3 en este mac. abre terminal, escribe xcode-select --install y vuelve a abrir wixis."
            return
        }

        let p = Process()
        p.executableURL = URL(fileURLWithPath: python)
        p.arguments = ["-u", script.path]
        p.currentDirectoryURL = script.deletingLastPathComponent()
        var env = ProcessInfo.processInfo.environment
        env["WIXIS_PORT"] = String(preferredPort)
        env["WIXIS_NO_BROWSER"] = "1"
        env["PYTHONUNBUFFERED"] = "1"
        p.environment = env

        let newPipe = Pipe()
        p.standardOutput = newPipe
        p.standardError = newPipe
        newPipe.fileHandleForReading.readabilityHandler = { [weak self] handle in
            let data = handle.availableData
            guard !data.isEmpty, let text = String(data: data, encoding: .utf8) else { return }
            DispatchQueue.main.async { self?.ingest(text) }
        }

        p.terminationHandler = { [weak self] proc in
            DispatchQueue.main.async {
                guard let self else { return }
                if !self.ready {
                    let tail = self.log.trimmingCharacters(in: .whitespacesAndNewlines)
                    if tail.isEmpty {
                        self.error = "el servidor se cerró al arrancar (código \(proc.terminationStatus))."
                    } else {
                        self.error = "el servidor no arrancó: " + String(tail.suffix(400))
                    }
                }
                self.process = nil
            }
        }

        do {
            try p.run()
        } catch {
            self.error = "no pude arrancar el servidor: \(error.localizedDescription)"
            return
        }
        process = p
        pipe = newPipe
        waitForServer()
    }

    private func ingest(_ chunk: String) {
        log += chunk
        if log.count > 6000 { log = String(log.suffix(6000)) }
        for line in chunk.split(separator: "\n") where line.hasPrefix("WIXIS_PORT=") {
            if let value = Int(line.dropFirst("WIXIS_PORT=".count)), value != port {
                port = value
                onPort?(value)
            }
        }
    }

    private func waitForServer() {
        tries += 1
        if tries > 90 {
            let tail = log.trimmingCharacters(in: .whitespacesAndNewlines)
            error = "el servidor no responde en el puerto \(port)." + (tail.isEmpty ? "" : " " + String(tail.suffix(300)))
            return
        }
        var req = URLRequest(url: baseURL.appendingPathComponent("api/state"))
        req.timeoutInterval = 1.5
        URLSession.shared.dataTask(with: req) { [weak self] _, resp, _ in
            DispatchQueue.main.async {
                guard let self else { return }
                if let http = resp as? HTTPURLResponse, http.statusCode == 200 {
                    self.checkBuild()
                } else {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.waitForServer() }
                }
            }
        }.resume()
    }

    /// Si el servidor que responde no es de esta build, se tira y se arranca otra vez.
    private func checkBuild() {
        var req = URLRequest(url: baseURL.appendingPathComponent("api/version"))
        req.timeoutInterval = 1.5
        URLSession.shared.dataTask(with: req) { [weak self] data, resp, _ in
            DispatchQueue.main.async {
                guard let self else { return }
                var serverBuild = ""
                if let data, let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
                    serverBuild = obj["build"] as? String ?? ""
                }
                let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
                if code == 200 && serverBuild == Self.build {
                    self.ready = true
                    self.onPort?(self.port)
                    return
                }
                // servidor viejo o sin version: fuera y a arrancar el nuestro, una sola vez
                if self.replacedOldServer {
                    self.ready = true
                    self.onPort?(self.port)
                    return
                }
                self.replacedOldServer = true
                self.process?.terminate()
                self.process = nil
                self.ready = false
                self.killStale()
            }
        }.resume()
    }

    static func pythonPath() -> String? {
        let candidates = ["/opt/homebrew/bin/python3", "/usr/local/bin/python3",
                          "/usr/bin/python3", "/opt/local/bin/python3"]
        return candidates.first { FileManager.default.isExecutableFile(atPath: $0) }
    }
}
