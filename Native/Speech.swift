import Foundation
import AVFoundation

#if os(iOS)
import Speech

/// Dictado nativo con el marco de voz de Apple (iPhone).
@MainActor
final class Dictation: ObservableObject {
    @Published var listening = false
    @Published var transcript = ""
    @Published var failed = false

    /// El permiso del microfono, con la API nueva cuando el sistema la tiene.
    private func pedirMicrofono(_ respuesta: @escaping (Bool) -> Void) {
        if #available(iOS 17.0, *) {
            AVAudioApplication.requestRecordPermission(completionHandler: respuesta)
        } else {
            AVAudioSession.sharedInstance().requestRecordPermission(respuesta)
        }
    }

    private let engine = AVAudioEngine()
    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "es-ES"))
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?

    func toggle() {
        if listening { stop() } else { start() }
    }

    func start() {
        SFSpeechRecognizer.requestAuthorization { status in
            Task { @MainActor in
                guard status == .authorized else { self.failed = true; return }
                self.pedirMicrofono { ok in
                    Task { @MainActor in
                        guard ok else { self.failed = true; return }
                        self.begin()
                    }
                }
            }
        }
    }

    private func begin() {
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.record, mode: .measurement, options: .duckOthers)
            try session.setActive(true, options: .notifyOthersOnDeactivation)
            let req = SFSpeechAudioBufferRecognitionRequest()
            req.shouldReportPartialResults = true
            request = req
            let input = engine.inputNode
            let format = input.outputFormat(forBus: 0)
            input.removeTap(onBus: 0)
            input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in
                req.append(buffer)
            }
            engine.prepare()
            try engine.start()
            listening = true
            transcript = ""
            task = recognizer?.recognitionTask(with: req) { result, _ in
                Task { @MainActor in
                    if let r = result { self.transcript = r.bestTranscription.formattedString }
                }
            }
        } catch {
            failed = true
        }
    }

    func stop() {
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        request?.endAudio()
        task?.cancel()
        request = nil
        task = nil
        listening = false
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
}
#endif

/// Voz de las respuestas, en las dos apps.
final class Speaker {
    static let shared = Speaker()
    private let synth = AVSpeechSynthesizer()

    func speak(_ text: String) {
        guard !text.isEmpty else { return }
        synth.stopSpeaking(at: .immediate)
        let u = AVSpeechUtterance(string: String(text.prefix(600)))
        u.voice = AVSpeechSynthesisVoice(language: "es-ES")
        u.rate = 0.48
        synth.speak(u)
    }

    func stop() { synth.stopSpeaking(at: .immediate) }
}
