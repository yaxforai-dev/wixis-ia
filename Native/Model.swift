import Foundation
import SwiftUI
import ImageIO
import UniformTypeIdentifiers
#if canImport(AVFoundation)
import AVFoundation
#endif
#if canImport(Speech)
import Speech
#endif
#if os(macOS)
import AppKit
#endif

struct ChatMessage: Identifiable, Equatable {
    let id = UUID()
    var mine: Bool
    var text: String
    var at: Date = Date()
    /// Los archivos que se mandaron con este mensaje. Se enseñan en el chat, no solo en la barra.
    var files: [Adjunto] = []
}

/// Lo que se puede sacar de un video sin instalar nada: fotogramas repartidos por todo el
/// metraje (AVFoundation, que va con macOS) y lo que se dice (reconocimiento de voz del sistema).
enum Pistas {
    static func esVideo(_ nombre: String) -> Bool {
        ["mp4", "mov", "m4v", "avi", "mkv", "webm"].contains((nombre as NSString).pathExtension.lowercased())
    }

    static func jpeg(_ imagen: CGImage, calidad: Double = 0.72) -> Data? {
        let datos = NSMutableData()
        guard let destino = CGImageDestinationCreateWithData(datos, UTType.jpeg.identifier as CFString, 1, nil) else {
            return nil
        }
        CGImageDestinationAddImage(destino, imagen, [kCGImageDestinationLossyCompressionQuality: calidad] as CFDictionary)
        guard CGImageDestinationFinalize(destino) else { return nil }
        return datos as Data
    }

    /// Hasta `maximo` fotogramas repartidos por igual por todo el video.
    static func fotogramas(_ url: URL, maximo: Int = 8) async -> [Data] {
        let asset = AVURLAsset(url: url)
        let duracion = (try? await asset.load(.duration).seconds) ?? 0
        guard duracion > 0.05 else { return [] }
        let generador = AVAssetImageGenerator(asset: asset)
        generador.appliesPreferredTrackTransform = true
        generador.maximumSize = CGSize(width: 1280, height: 1280)
        generador.requestedTimeToleranceBefore = CMTime(seconds: 0.4, preferredTimescale: 600)
        generador.requestedTimeToleranceAfter = CMTime(seconds: 0.4, preferredTimescale: 600)
        var salida: [Data] = []
        let n = max(1, min(maximo, 12))
        for i in 0..<n {
            let t = duracion * (Double(i) + 0.5) / Double(n)
            let tiempo = CMTime(seconds: t, preferredTimescale: 600)
            if let cuadro = try? await generador.image(at: tiempo).image,
               let datos = jpeg(cuadro) {
                salida.append(datos)
            }
        }
        return salida
    }

    /// Trozos de como mucho `segundos`: el modelo de video acepta hasta dos minutos por trozo,
    /// asi que un video largo se parte y se ve entero.
    static func partes(_ url: URL, segundos: Double = 110, maximo: Int = 60) async -> [Data] {
        let asset = AVURLAsset(url: url)
        guard let duracion = try? await asset.load(.duration).seconds, duracion > 0.1 else { return [] }
        var salida: [Data] = []
        var t = 0.0
        while t < duracion && salida.count < maximo {
            let largo = min(segundos, duracion - t)
            guard let export = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetPassthrough) else { break }
            let salidaUrl = FileManager.default.temporaryDirectory
                .appendingPathComponent("wixis-parte-" + UUID().uuidString + ".mp4")
            export.outputURL = salidaUrl
            export.outputFileType = .mp4
            export.timeRange = CMTimeRange(start: CMTime(seconds: t, preferredTimescale: 600),
                                           duration: CMTime(seconds: largo, preferredTimescale: 600))
            await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
                export.exportAsynchronously { c.resume() }
            }
            if let datos = try? Data(contentsOf: salidaUrl), !datos.isEmpty { salida.append(datos) }
            try? FileManager.default.removeItem(at: salidaUrl)
            t += segundos
        }
        return salida
    }

    /// Un trozo de audio, para transcribir por partes (el reconocedor tiene un tope por peticion).
    static func corte(_ url: URL, _ rango: CMTimeRange) async -> URL? {
        let asset = AVURLAsset(url: url)
        guard let export = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetAppleM4A) else { return nil }
        let salida = FileManager.default.temporaryDirectory
            .appendingPathComponent("wixis-corte-" + UUID().uuidString + ".m4a")
        export.outputURL = salida
        export.outputFileType = .m4a
        export.timeRange = rango
        await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
            export.exportAsynchronously { c.resume() }
        }
        return FileManager.default.fileExists(atPath: salida.path) ? salida : nil
    }

    /// TODO el audio, por tramos de 45 segundos y unidos. El reconocedor no acepta una hora de
    /// golpe, asi que se parte; si un tramo falla, se sigue con el siguiente.
    static func transcripcionCompleta(_ video: URL, tope: Double = 1800, aviso: @escaping (Double) -> Void = { _ in }) async -> String {
        guard let audio = await audioDe(video) else { return "" }
        defer { try? FileManager.default.removeItem(at: audio) }
        let asset = AVURLAsset(url: audio)
        let duracion = (try? await asset.load(.duration).seconds) ?? 0
        guard duracion > 0 else { return "" }
        var trozos: [String] = []
        var t = 0.0
        let limite = min(duracion, tope)
        while t < limite {
            let largo = min(45.0, limite - t)
            aviso(t / max(limite, 1))
            if let parte = await corte(audio, CMTimeRange(start: CMTime(seconds: t, preferredTimescale: 600),
                                                          duration: CMTime(seconds: largo, preferredTimescale: 600))) {
                let texto = await transcripcion(parte)
                if !texto.isEmpty { trozos.append(texto) }
                try? FileManager.default.removeItem(at: parte)
            }
            t += 45
        }
        return trozos.joined(separator: " ")
    }

    /// El audio del video en un m4a temporal, para poder transcribirlo.
    static func audioDe(_ url: URL) async -> URL? {
        let asset = AVURLAsset(url: url)
        guard let export = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetAppleM4A) else { return nil }
        let salida = FileManager.default.temporaryDirectory
            .appendingPathComponent("wixis-audio-" + UUID().uuidString + ".m4a")
        export.outputURL = salida
        export.outputFileType = .m4a
        await withCheckedContinuation { (c: CheckedContinuation<Void, Never>) in
            export.exportAsynchronously { c.resume() }
        }
        return FileManager.default.fileExists(atPath: salida.path) ? salida : nil
    }

    /// Lo que se dice en el audio, con el reconocimiento del sistema (gratis y en el Mac).
    static func transcripcion(_ url: URL) async -> String {
        let autorizado = await withCheckedContinuation { (c: CheckedContinuation<Bool, Never>) in
            SFSpeechRecognizer.requestAuthorization { estado in c.resume(returning: estado == .authorized) }
        }
        guard autorizado else { return "" }
        let idioma = Locale.preferredLanguages.first ?? "es-ES"
        guard let reconocedor = SFSpeechRecognizer(locale: Locale(identifier: idioma)) ?? SFSpeechRecognizer(),
              reconocedor.isAvailable else { return "" }
        let peticion = SFSpeechURLRecognitionRequest(url: url)
        peticion.shouldReportPartialResults = false
        if reconocedor.supportsOnDeviceRecognition { peticion.requiresOnDeviceRecognition = true }
        return await withCheckedContinuation { (c: CheckedContinuation<String, Never>) in
            let cerrado = Caja()
            reconocedor.recognitionTask(with: peticion) { resultado, error in
                if cerrado.v { return }
                if let r = resultado, r.isFinal {
                    cerrado.v = true
                    c.resume(returning: r.bestTranscription.formattedString)
                } else if error != nil {
                    cerrado.v = true
                    c.resume(returning: "")
                }
            }
        }
    }
}

/// Una caja para que la continuacion se cierre una sola vez.
final class Caja: @unchecked Sendable {
    var v = false
}

/// El reloj del vigilante: cuando llego el ultimo dato del servidor.
final class Reloj: @unchecked Sendable {
    var t = Date()
}

struct Adjunto: Identifiable, Equatable {
    let id = UUID()
    var name: String
    var text: String
    var path: String
}

struct Approval: Identifiable, Equatable {
    let id: String
    let command: String
    let reason: String
}

struct AppConfig: Codable {
    var onboarded: Bool?
    var base_url: String?
    var model: String?
    var name: String?
    var age: Int?
    var personality: String?
    var assistant_name: String?
    var google_email: String?
    var google_ready: Bool?
    var voice: Bool?
    var face_shape: String?
    var face_style: String?
    var face_material: String?
    var face_defaults: String?
    var face_color: String?
    var pair_code: String?
    var carpeta: String?
    var lan_url: String?
    var allow_lan: Bool?
}

/// Un modelo de IA que se puede elegir, con lo que sabe hacer.
struct ModeloIA: Identifiable, Decodable, Equatable {
    var id: String
    var nombre: String
    var vision: Bool
    var video: Bool
    var nota: String
}

struct Connector: Identifiable, Decodable {
    let id: String
    let name: String
    let detail: String
    let state: String
    let toggle: String
    var icon: String? = nil
    var app: String? = nil
    var url: String? = nil
    var group: String? = nil
}

struct MCPServer: Identifiable, Decodable, Equatable {
    let id: String
    let nombre: String
    var auth: String = "oauth"
    var nota: String = ""
    var verificado: Bool = false
    var conectado: Bool = false
}

struct ClaveServicio: Identifiable, Decodable, Equatable {
    let id: String
    let nombre: String
    var ayuda: String = ""
    var listo: Bool = false
}

struct ClavesReply: Decodable {
    let servicios: [ClaveServicio]
}

struct MCPReply: Decodable {
    let servidores: [MCPServer]
}

struct ConnectorsReply: Decodable {
    let items: [Connector]
    let allow_web: Bool
    let allow_mac: Bool
    let activos: Int
}

enum Model {
    static let colorNames: [String: String] = [
        "white": "#f2f2f4", "brown": "#a9714b", "red": "#ef4568", "orange": "#ff8a3d",
        "amber": "#ffc247", "green": "#3ecf6b", "teal": "#2ec4b6", "blue": "#3d8bff",
        "purple": "#a97bff", "pink": "#ff7bc2", "gray": "#8b8b93",
    ]

    static func normalizeColor(_ value: String) -> String {
        let v = value.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        if let hex = colorNames[v] { return hex }
        if v.hasPrefix("#") { return v }
        return "#ef4568"
    }
}

enum AppBuild {
    static let number = "b75"
    static let label = "0.0 · b75"
}

enum WiXisHost {
    static var base = URL(string: "http://127.0.0.1:8791/")!
}

@MainActor
final class WiXis: ObservableObject {
    @Published var messages: [ChatMessage] = []
    @Published var thinking = false
    @Published var mood = "idle"
    @Published var approval: Approval?
    @Published var config = AppConfig()
    @Published var error: String?
    @Published var notice: String?
    @Published var googleLoading = false
    @Published var adjuntos: [Adjunto] = []
    /// El archivo que se esta subiendo ahora mismo, para poder enseñarlo.
    @Published var subiendo: String = ""
    /// Los modelos que puede usar con su clave.
    @Published var modelos: [ModeloIA] = []
    @Published var modeloAviso: String = ""
    @Published var carpeta: String = ""
    @Published var faceShape = "bear"
    @Published var faceStyle = "moodbots"
    @Published var faceMaterial = "fluffy"
    @Published var faceColor = "#ef4568"
    @Published var serverReady = false
    @Published var connectors: [Connector] = []
    @Published var mcpServers: [MCPServer] = []
    @Published var clavesServicios: [ClaveServicio] = []
    @Published var activeConnectors = 0

    private(set) var base: URL
    var restartServer: (() -> Void)?
    private var task: Task<Void, Never>?

    nonisolated init(base: URL) {
        self.base = base
        WiXisHost.base = base
    }

    func url(_ path: String) -> URL { base.appendingPathComponent(path) }

    func setBase(_ newBase: URL) {
        base = newBase
        WiXisHost.base = newBase
        Task { await loadConfig() }
    }

    func loadConfig() async {
        do {
            var req = URLRequest(url: url("api/state"))
            req.timeoutInterval = 4
            let (data, resp) = try await URLSession.shared.data(for: req)
            guard let http = resp as? HTTPURLResponse, http.statusCode == 200 else {
                throw URLError(.badServerResponse)
            }
            config = try JSONDecoder().decode(AppConfig.self, from: data)
            if let s = config.face_shape, !s.isEmpty { faceShape = s }
            if let st = config.face_style, !st.isEmpty { faceStyle = st }
            if let mt = config.face_material, !mt.isEmpty { faceMaterial = mt }
            if let cl = config.face_color, !cl.isEmpty { faceColor = cl }
            recordarCarpeta()
            await asegurarModeloBueno()
            // Una sola vez: si venia de la cara vieja (matriz) sin material, se pasa al
            // personaje de verdad con su material. Despues manda lo que el elija.
            // v3: si venia con un material de los viejos (pixel, clay, holo, chrome, glass o
            // plano), se pasa al pelo de verdad una vez. Despues manda lo que el elija.
            if config.face_defaults != "v3" {
                let viejos = ["pixel", "clay", "holo", "chrome", "glass", "flat", ""]
                if viejos.contains(faceMaterial) { faceMaterial = "fluffy" }
                if faceStyle == "matriz" { faceStyle = "moodbots" }
                Task { await save(["face_material": faceMaterial, "face_style": faceStyle,
                                   "face_defaults": "v3"]) }
            }
            serverReady = true
            error = nil
        } catch {
            serverReady = false
            self.error = "No encuentro el servidor de WiXis."
        }
    }

    func loadConnectors() async {
        do {
            var req = URLRequest(url: url("api/connectors"))
            req.timeoutInterval = 14
            let (data, _) = try await URLSession.shared.data(for: req)
            let reply = try JSONDecoder().decode(ConnectorsReply.self, from: data)
            connectors = reply.items
            activeConnectors = reply.activos
        } catch {
            connectors = []
            activeConnectors = 0
        }
    }

    func loadMCP() async {
        do {
            var req = URLRequest(url: url("api/mcp/estado"))
            req.timeoutInterval = 14
            let (data, _) = try await URLSession.shared.data(for: req)
            let reply = try JSONDecoder().decode(MCPReply.self, from: data)
            await MainActor.run { self.mcpServers = reply.servidores }
        } catch {
            await MainActor.run { self.mcpServers = [] }
        }
    }

    func loadClaves() async {
        do {
            var req = URLRequest(url: url("api/claves"))
            req.timeoutInterval = 14
            let (data, _) = try await URLSession.shared.data(for: req)
            let reply = try JSONDecoder().decode(ClavesReply.self, from: data)
            await MainActor.run { self.clavesServicios = reply.servicios }
        } catch {
            await MainActor.run { self.clavesServicios = [] }
        }
    }

    func guardarClave(_ id: String, clave: String) {
        guard !clave.isEmpty else { return }
        var req = URLRequest(url: url("api/claves"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["servicio": id, "clave": clave])
        Task {
            _ = try? await URLSession.shared.data(for: req)
            await self.loadClaves()
        }
    }

    /// Abre el navegador para que el dueno entre con su cuenta. El token vuelve solo.
    func mcpConectar(_ id: String) {
        var req = URLRequest(url: url("api/mcp/login?servidor=\(id)"))
        req.timeoutInterval = 25
        Task {
            if let (d, _) = try? await URLSession.shared.data(for: req),
               let raw = try? JSONSerialization.jsonObject(with: d),
               let obj = raw as? [String: Any] {
                if let link = obj["url"] as? String, let u = URL(string: link) {
                    #if os(macOS)
                    await MainActor.run { NSWorkspace.shared.open(u) }
                    #endif
                } else if let err = obj["error"] as? String {
                    await MainActor.run { self.notice = err }
                }
            }
            try? await Task.sleep(nanoseconds: 2_000_000_000)
            await self.loadMCP()
        }
    }

    /// Guarda una clave pegada a mano (Clipy y compania).
    func mcpGuardarToken(_ id: String, token: String) {
        guard !token.isEmpty else { return }
        var req = URLRequest(url: url("api/mcp/token"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["servidor": id, "token": token])
        Task {
            _ = try? await URLSession.shared.data(for: req)
            await self.loadMCP()
        }
    }

    func attach(_ urls: [URL]) {
        guard !urls.isEmpty else { notice = "no me llego ningun archivo"; return }
        for u in urls.prefix(10) {
            let nombre = u.lastPathComponent
            // El chip sale al instante; la subida va por detras. Antes se leia el archivo
            // entero en el hilo de la ventana y la app se quedaba congelada.
            let nuevo = Adjunto(name: nombre, text: "", path: "")
            adjuntos.append(nuevo)
            subiendo = nombre
            Task { await self.subir(u, nombre: nombre, id: nuevo.id) }
        }
    }

    private func quitarAdjunto(_ id: UUID) {
        adjuntos.removeAll { $0.id == id }
    }

    private func subir(_ u: URL, nombre: String, id: UUID) async {
        let datos: Data? = await Task.detached(priority: .userInitiated) {
            let permiso = u.startAccessingSecurityScopedResource()
            defer { if permiso { u.stopAccessingSecurityScopedResource() } }
            return try? Data(contentsOf: u)
        }.value
        guard let data = datos else {
            await MainActor.run {
                self.notice = "no pude leer \(nombre) (permiso o ruta)"
                self.quitarAdjunto(id)
                self.subiendo = ""
            }
            return
        }
        guard data.count <= 200 * 1024 * 1024 else {
            await MainActor.run {
                self.notice = "\(nombre) pesa demasiado (máximo 200 MB)"
                self.quitarAdjunto(id)
                self.subiendo = ""
            }
            return
        }
        // Una copia temporal: asi el archivo se puede leer aunque el permiso del selector
        // ya se haya cerrado (en el iPhone pasa siempre).
        let copia = FileManager.default.temporaryDirectory
            .appendingPathComponent("wixis-subida-" + UUID().uuidString + "." + (nombre as NSString).pathExtension)
        try? data.write(to: copia)
        let video = Pistas.esVideo(nombre)
        var cuerpo: [String: Any] = ["name": nombre, "data": data.base64EncodedString()]

        if video {
            // 1) El audio ENTERO, por tramos de 45 segundos.
            let dicho = await Pistas.transcripcionCompleta(copia) { fraccion in
                Task { @MainActor in
                    self.subiendo = nombre + " · audio " + String(Int(fraccion * 100)) + "%"
                }
            }
            // 2) El video ENTERO: si el modelo acepta video, troceado (dos minutos por trozo).
            if self.proveedorConVideo {
                let trozos = await Pistas.partes(copia, segundos: 110)
                var ruta = ""
                for (i, trozo) in trozos.enumerated() {
                    await MainActor.run { self.subiendo = "\(nombre) · trozo \(i + 1) de \(trozos.count)" }
                    if let p = await self.enviarTrozo(video: nombre, parte: i, datos: trozo) { ruta = p }
                }
                if !ruta.isEmpty {
                    try? FileManager.default.removeItem(at: copia)
                    await MainActor.run {
                        if let i = self.adjuntos.firstIndex(where: { $0.id == id }) {
                            self.adjuntos[i].path = ruta
                            self.adjuntos[i].text = dicho
                        }
                        self.notice = "adjuntado \(nombre) (\(trozos.count) trozos)"
                        self.subiendo = ""
                    }
                    return
                }
            }
            // 3) Sin video nativo: fotogramas repartidos y el audio transcrito.
            await MainActor.run { self.subiendo = nombre + " · fotogramas" }
            let fotos = await Pistas.fotogramas(copia, maximo: 8)
            if !fotos.isEmpty { cuerpo["frames"] = fotos.map { $0.base64EncodedString() } }
            if !dicho.isEmpty { cuerpo["transcript"] = dicho }
        }
        try? FileManager.default.removeItem(at: copia)

        guard let payload = try? JSONSerialization.data(withJSONObject: cuerpo) else {
            await MainActor.run { self.notice = "no pude preparar \(nombre)"; self.quitarAdjunto(id); self.subiendo = "" }
            return
        }
        var req = URLRequest(url: self.url("api/attach"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = payload
        req.timeoutInterval = 150
        do {
            let (d, resp) = try await URLSession.shared.data(for: req)
            let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
            guard code == 200 else {
                await MainActor.run {
                    self.notice = "el servidor dijo \(code) al subir \(nombre)"
                    self.quitarAdjunto(id)
                    self.subiendo = ""
                }
                return
            }
            guard let obj = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else {
                await MainActor.run { self.notice = "respuesta rara al subir \(nombre)"; self.quitarAdjunto(id); self.subiendo = "" }
                return
            }
            if let err = obj["error"] as? String {
                await MainActor.run {
                    self.notice = "no subi \(nombre): " + err
                    self.quitarAdjunto(id)
                    self.subiendo = ""
                }
                return
            }
            let name = obj["name"] as? String ?? nombre
            let text = obj["text"] as? String ?? ""
            let path = obj["path"] as? String ?? ""
            await MainActor.run {
                if let i = self.adjuntos.firstIndex(where: { $0.id == id }) {
                    self.adjuntos[i].name = name
                    self.adjuntos[i].text = text
                    self.adjuntos[i].path = path
                }
                self.notice = "adjuntado " + name
                self.subiendo = ""
            }
        } catch {
            await MainActor.run {
                self.notice = "no pude subir \(nombre) a tiempo: " + error.localizedDescription
                self.quitarAdjunto(id)
                self.subiendo = ""
            }
        }
    }


    /// Comprueba (y si hace falta pide) el permiso de grabacion de pantalla desde la app.
    /// Antes lo miraba un ayudante compilado aparte, con su propia identidad: aunque WiXis
    /// estuviera activado en Ajustes, el ayudante decia que no.
    #if os(macOS)
    func revisarPermisoPantalla(pedir: Bool) {
        let yaEsta = CGPreflightScreenCaptureAccess()
        reportarPermisoPantalla(yaEsta)
        if !yaEsta && pedir {
            _ = CGRequestScreenCaptureAccess()
            reportarPermisoPantalla(CGPreflightScreenCaptureAccess())
        }
    }

    private func reportarPermisoPantalla(_ ok: Bool) {
        var req = URLRequest(url: url("api/pantalla_permiso"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["ok": ok])
        req.timeoutInterval = 8
        Task { _ = try? await URLSession.shared.data(for: req) }
    }
    #endif

    /// Si el proveedor que tiene puesto acepta video de verdad (NVIDIA Nemotron Omni).
    private var proveedorConVideo: Bool {
        let base = (config.base_url ?? "").lowercased()
        let modelo = (config.model ?? "").lowercased()
        return base.contains("nvidia") || base.contains("integrate.api")
            || modelo.contains("omni") || modelo.contains("vision") || modelo.contains("vl")
    }

    /// Sube un trozo de video (dos minutos como mucho) y devuelve la ruta que usa el servidor.
    private func enviarTrozo(video: String, parte: Int, datos: Data) async -> String? {
        var req = URLRequest(url: url("api/video_parte"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let cuerpo: [String: Any] = ["video": video, "parte": parte, "data": datos.base64EncodedString()]
        guard let payload = try? JSONSerialization.data(withJSONObject: cuerpo) else { return nil }
        req.httpBody = payload
        req.timeoutInterval = 300
        guard let (d, resp) = try? await URLSession.shared.data(for: req),
              (resp as? HTTPURLResponse)?.statusCode == 200,
              let obj = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] else { return nil }
        return obj["path"] as? String
    }

    /// El modelo nuevo que ve imagen y video. Si estaba con el viejo, se pone una vez, y solo
    /// si su clave puede con el (si no, se queda el que tenia y sale el aviso).
    private var migradoModelo = false
    func asegurarModeloBueno() async {
        guard !migradoModelo else { return }
        migradoModelo = true
        let base = (config.base_url ?? "").lowercased()
        guard base.contains("nvidia") || base.contains("integrate.api") else { return }
        let preferido = "nvidia/nemotron-3.5-super-vl-120b-a12b"
        if (config.model ?? "") == preferido { return }
        await usarModelo(preferido)
    }

    /// Pide al servidor la lista de modelos de su proveedor, con lo que ve cada uno.
    func cargarModelos() async {
        guard let (d, resp) = try? await URLSession.shared.data(from: url("api/modelos")),
              (resp as? HTTPURLResponse)?.statusCode == 200 else { return }
        struct Respuesta: Decodable {
            var modelos: [ModeloIA]
            var actual: String?
            var aviso: String?
        }
        guard let r = try? JSONDecoder().decode(Respuesta.self, from: d) else { return }
        await MainActor.run {
            self.modelos = r.modelos
            self.modeloAviso = r.aviso ?? ""
        }
    }

    /// Cambia el modelo y lo guarda. Si su clave no puede con el, se avisa y no se cambia.
    func usarModelo(_ id: String) async {
        var req = URLRequest(url: url("api/modelo"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["model": id])
        req.timeoutInterval = 40
        guard let (d, resp) = try? await URLSession.shared.data(for: req) else {
            await MainActor.run { self.error = "no pude hablar con el servidor para cambiar el modelo" }
            return
        }
        let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
        let obj = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] ?? [:]
        if let err = obj["error"] as? String {
            await MainActor.run { self.error = "no he cambiado el modelo: " + err }
            return
        }
        guard code == 200 else {
            await MainActor.run { self.error = "el servidor no cambio el modelo (\(code))" }
            return
        }
        await MainActor.run { self.notice = "modelo: " + id.split(separator: "/").last.map(String.init)! }
        await loadConfig()
        await cargarModelos()
    }

    /// La carpeta de trabajo que ya tenia el servidor, al arrancar la app.
    func recordarCarpeta() {
        if let c = config.carpeta, !c.isEmpty, carpeta.isEmpty { carpeta = c }
    }

    func setFolder(_ path: String) {
        guard !path.isEmpty else { return }
        var req = URLRequest(url: url("api/folder"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["path": path])
        req.timeoutInterval = 20
        Task {
            do {
                let (d, resp) = try await URLSession.shared.data(for: req)
                let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
                let obj = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any] ?? [:]
                if let err = obj["error"] as? String {
                    await MainActor.run { self.error = "esa carpeta no la puedo usar: " + err }
                    return
                }
                guard code == 200 else {
                    await MainActor.run { self.error = "el servidor no acepto la carpeta (\(code))" }
                    return
                }
                let n = obj["archivos"] as? Int ?? 0
                await MainActor.run {
                    self.carpeta = path
                    self.notice = "carpeta de trabajo: " + (path as NSString).lastPathComponent + " (\(n) archivos)"
                }
            } catch {
                await MainActor.run { self.error = "no pude hablar con el servidor para la carpeta" }
            }
        }
    }

    func cancel() {
        var req = URLRequest(url: url("api/cancel"))
        req.httpMethod = "POST"
        req.timeoutInterval = 4
        req.httpBody = Data("{}".utf8)
        Task { _ = try? await URLSession.shared.data(for: req) }
        notice = "cancelado"
    }

    func useConnector(_ id: String) {
        var req = URLRequest(url: url("api/conector?id=\(id)"))
        req.timeoutInterval = 12
        Task {
            if let (d, _) = try? await URLSession.shared.data(for: req),
               let obj = try? JSONSerialization.jsonObject(with: d) as? [String: Any],
               let hecho = obj["hecho"] as? String {
                await MainActor.run { self.notice = hecho }
            }
        }
    }

    func openSpotifyLogin() {
        Task {
            var req = URLRequest(url: url("api/spotify/login"))
            req.timeoutInterval = 12
            if let (d, _) = try? await URLSession.shared.data(for: req),
               let obj = try? JSONSerialization.jsonObject(with: d) as? [String: Any],
               let link = obj["url"] as? String, let u = URL(string: link) {
                openURL(u.absoluteString)
                notice = "entra con tu cuenta de spotify y vuelve aqui"
            } else {
                notice = "para spotify hace falta el client id de una app de developer.spotify.com"
            }
        }
    }

    func openGoogleLogin() {
        openURL(url("api/google/login").absoluteString)
        googleLoading = true
        Task {
            for _ in 0..<40 {
                try? await Task.sleep(nanoseconds: 1_500_000_000)
                await loadConfig()
                if !(config.google_email ?? "").isEmpty { break }
            }
            googleLoading = false
        }
        notice = "te he abierto google en el navegador. entra con tu cuenta y acepta los permisos; luego vuelve aquí."
    }

    func requestPermission() async {
        var req = URLRequest(url: url("api/permiso"))
        req.httpMethod = "POST"
        req.timeoutInterval = 20
        if let (data, _) = try? await URLSession.shared.data(for: req),
           let reply = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let text = reply["texto"] as? String {
            notice = text
        } else {
            notice = "No pude abrir los ajustes de permisos."
        }
    }

    func setConnector(_ key: String, on: Bool) async {
        guard !key.isEmpty else { return }
        await save([key: on])
        await loadConnectors()
    }

    func waitForServer(attempts: Int = 12) async {
        for i in 0..<attempts {
            await loadConfig()
            if serverReady { return }
            try? await Task.sleep(nanoseconds: UInt64(400_000_000) + UInt64(i) * 200_000_000)
        }
    }

    func save(_ patch: [String: Any]) async {
        var req = URLRequest(url: url("api/config"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: patch)
        _ = try? await URLSession.shared.data(for: req)
        await loadConfig()
    }

    func send(_ text: String) {
        let clean = text.trimmingCharacters(in: .whitespacesAndNewlines)
        let enviando = adjuntos
        // Un archivo tambien es un mensaje: antes, sin texto, no salia nada y parecia que no se enviaba.
        guard !clean.isEmpty || !enviando.isEmpty, !thinking else { return }
        let cuerpo = clean.isEmpty ? "te mando un archivo" : clean
        messages.append(ChatMessage(mine: true, text: cuerpo, files: enviando))
        adjuntos = []
        thinking = true
        mood = "thinking"
        let history: [[String: String]] = messages.map {
            ["role": $0.mine ? "user" : "assistant", "content": $0.text]
        }
        task?.cancel()
        task = Task { await stream(history, adjuntos: enviando) }
    }

    private func stream(_ history: [[String: String]], adjuntos enviando: [Adjunto] = []) async {
        var req = URLRequest(url: url("api/chat"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        var body: [String: Any] = ["messages": history]
        if !enviando.isEmpty {
            body["adjuntos"] = enviando.map { ["name": $0.name, "text": $0.text, "path": $0.path] }
        }
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)
        var index: Int?
        var event = ""
        var fallo = false
        // Una caja, no una variable suelta: asi el vigilante puede mirarla desde otra tarea.
        let reloj = Reloj()
        req.timeoutInterval = 300
        let vigilante = Task {
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 15_000_000_000)
                if Date().timeIntervalSince(reloj.t) > 300 {
                    await MainActor.run {
                        if self.thinking {
                            self.error = "la IA se ha quedado callada. Prueba otra vez o cambia de modelo."
                            self.thinking = false
                            self.mood = "error"
                        }
                    }
                    return
                }
            }
        }
        defer { vigilante.cancel() }
        do {
            let (bytes, _) = try await URLSession.shared.bytes(for: req)
            for try await line in bytes.lines {
                if line.hasPrefix("event:") {
                    event = line.replacingOccurrences(of: "event:", with: "")
                        .trimmingCharacters(in: .whitespaces)
                    continue
                }
                guard line.hasPrefix("data:") else { continue }
                let raw = line.replacingOccurrences(of: "data:", with: "")
                    .trimmingCharacters(in: .whitespaces)
                reloj.t = Date()
                guard let data = raw.data(using: .utf8),
                      let parsed = try? JSONSerialization.jsonObject(with: data),
                      let obj = parsed as? [String: Any] else { continue }
                switch event {
                case "delta":
                    guard let piece = obj["t"] as? String, !piece.isEmpty else { break }
                    if let i = index, i < messages.count {
                        messages[i].text += piece
                    } else {
                        messages.append(ChatMessage(mine: false, text: piece))
                        index = messages.count - 1
                    }
                    mood = "talking"
                case "approval":
                    approval = Approval(id: obj["id"] as? String ?? "",
                                        command: obj["comando"] as? String ?? "",
                                        reason: obj["motivo"] as? String ?? "")
                    mood = "waiting"
                case "tool":
                    mood = "working"
                case "face":
                    if let s = obj["forma"] as? String, !s.isEmpty { faceShape = s; faceStyle = "moodbots" }
                    if let s = obj["estilo"] as? String, !s.isEmpty {
                        faceStyle = s == "lente" ? "matriz" : s
                    }
                    if let s = obj["material"] as? String, !s.isEmpty { faceMaterial = s }
                    if let s = obj["color"] as? String, !s.isEmpty {
                        faceColor = Model.normalizeColor(s)
                    }
                case "error":
                    // El servidor avisa por aqui. Antes se ignoraba y la app se quedaba muda.
                    let msg = obj["msg"] as? String ?? "la IA no ha contestado"
                    self.error = msg
                    if let i = index, i < messages.count, messages[i].text.isEmpty {
                        messages.remove(at: i)
                    }
                    mood = "error"
                    fallo = true
                case "done":
                    break
                case "notice":
                    notice = obj["text"] as? String
                default:
                    break
                }
            }
        } catch {
            #if os(iOS)
            // Sin el Mac: se avisa y se sigue hablando con el proveedor directamente.
            if DirectChat.available {
                notice = "tu ordenador se ha apagado"
                do {
                    let previos = history.map { DirectMessage(role: $0["role"] ?? "user", content: $0["content"] ?? "") }
                    let respuesta = try await DirectChat.ask(previos)
                    messages.append(ChatMessage(mine: false, text: respuesta))
                    mood = "talking"
                    self.error = nil
                } catch {
                    self.error = "tu ordenador se ha apagado y la IA tampoco contesta."
                    mood = "error"
                }
            } else {
                self.error = "tu ordenador se ha apagado."
                mood = "error"
            }
            #else
            self.error = "La IA no responde ahora mismo. Prueba otra vez."
            mood = "error"
            #endif
        }
        thinking = false
        if !fallo { mood = "idle" }
    }

    func approve(_ allow: String) async {
        guard let a = approval else { return }
        approval = nil
        var req = URLRequest(url: url("api/approve"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["id": a.id, "allow": allow])
        _ = try? await URLSession.shared.data(for: req)
    }
}
