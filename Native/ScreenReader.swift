#if os(macOS)
import Foundation
import AppKit
import Vision

/// Lee el texto de la pantalla con Vision (en el Mac, gratis, sin clave).
/// Solo texto: no describe imágenes.
enum ScreenReader {
    static func captureImage() -> CGImage? {
        guard let screen = NSScreen.main else { return nil }
        let rect = screen.frame
        return CGWindowListCreateImage(rect, .optionOnScreenOnly, kCGNullWindowID, [.bestResolution])
    }

    static func readText() async -> String {
        guard let img = captureImage() else {
            return "__NO_PERMISO__"
        }
        return await withCheckedContinuation { cont in
            let request = VNRecognizeTextRequest { req, _ in
                let lines = (req.results as? [VNRecognizedTextObservation])?
                    .compactMap { $0.topCandidates(1).first?.string } ?? []
                cont.resume(returning: lines.joined(separator: "\n"))
            }
            request.recognitionLevel = .accurate
            request.recognitionLanguages = ["es-ES", "en-US"]
            request.usesLanguageCorrection = true
            let handler = VNImageRequestHandler(cgImage: img, options: [:])
            do { try handler.perform([request]) } catch { cont.resume(returning: "") }
        }
    }
}
#endif
