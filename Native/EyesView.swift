import SwiftUI

/// Un estado de los ojos. ps = apertura, rot/rot2 = inclinación, my = mirada, mouth = boca.
struct EyeState {
    var ps: Double = 1
    var rot: Double = 0
    var rot2: Double = 0
    var my: Double = 0
    var mouth: Double = 0
}

/// Los 65 estados que entiende el servidor.
let lensStates: [String: EyeState] = [
        "idle": EyeState(ps: 1.0, rot: 0, rot2: 0, my: 0, mouth: 0),
        "thinking": EyeState(ps: 0.58, rot: -1, rot2: 3, my: -8, mouth: 0),
        "working": EyeState(ps: 0.86, rot: 0, rot2: 2, my: -2, mouth: 0.15),
        "waiting": EyeState(ps: 0.95, rot: 0, rot2: 0, my: 2, mouth: 0),
        "blocked": EyeState(ps: 0.45, rot: 0, rot2: -6, my: 4, mouth: 0.1),
        "done": EyeState(ps: 0.35, rot: 0, rot2: 0, my: -4, mouth: 0.5),
        "coding": EyeState(ps: 0.5, rot: -2, rot2: 4, my: -6, mouth: 0.2),
        "researching": EyeState(ps: 0.7, rot: 1, rot2: -3, my: -4, mouth: 0),
        "reading": EyeState(ps: 0.62, rot: 0, rot2: 0, my: 3, mouth: 0.1),
        "writing": EyeState(ps: 0.68, rot: -1, rot2: 2, my: 2, mouth: 0.15),
        "searching": EyeState(ps: 0.8, rot: 2, rot2: -2, my: -3, mouth: 0),
        "cooking": EyeState(ps: 0.75, rot: 3, rot2: 0, my: 0, mouth: 0.25),
        "building": EyeState(ps: 0.6, rot: -2, rot2: 2, my: -5, mouth: 0.1),
        "debugging": EyeState(ps: 0.42, rot: 0, rot2: 7, my: 2, mouth: 0.05),
        "listening": EyeState(ps: 1.1, rot: 0, rot2: 0, my: 3, mouth: 0),
        "speaking": EyeState(ps: 0.9, rot: 0, rot2: 0, my: 0, mouth: 0.7),
        "calling": EyeState(ps: 0.95, rot: 0, rot2: 0, my: -2, mouth: 0.4),
        "syncing": EyeState(ps: 0.7, rot: 0, rot2: 0, my: 0, mouth: 0.1),
        "loading": EyeState(ps: 0.85, rot: 0, rot2: 0, my: 0, mouth: 0.05),
        "excited": EyeState(ps: 0.45, rot: 0, rot2: -3, my: -6, mouth: 0.7),
        "pissed": EyeState(ps: 0.35, rot: -4, rot2: 6, my: 4, mouth: 0.3),
        "angry": EyeState(ps: 0.3, rot: -6, rot2: 8, my: 5, mouth: 0.45),
        "furious": EyeState(ps: 0.18, rot: -9, rot2: 10, my: 6, mouth: 0.6),
        "annoyed": EyeState(ps: 0.4, rot: 3, rot2: -5, my: 3, mouth: 0.2),
        "urgent": EyeState(ps: 1.15, rot: 0, rot2: 0, my: -6, mouth: 0.3),
        "alert": EyeState(ps: 1.2, rot: 0, rot2: 0, my: -4, mouth: 0.15),
        "surprised": EyeState(ps: 1.25, rot: 0, rot2: 0, my: -2, mouth: 0.5),
        "shocked": EyeState(ps: 1.3, rot: 0, rot2: 0, my: -3, mouth: 0.7),
        "confused": EyeState(ps: 0.75, rot: 4, rot2: -8, my: 0, mouth: 0.2),
        "skeptical": EyeState(ps: 0.5, rot: -3, rot2: 2, my: 2, mouth: 0.1),
        "smug": EyeState(ps: 0.45, rot: 5, rot2: -2, my: -2, mouth: 0.25),
        "proud": EyeState(ps: 0.6, rot: 0, rot2: -2, my: -5, mouth: 0.35),
        "love": EyeState(ps: 0.55, rot: 0, rot2: 3, my: -4, mouth: 0.6),
        "blushing": EyeState(ps: 0.6, rot: 2, rot2: -2, my: -2, mouth: 0.45),
        "sad": EyeState(ps: 0.8, rot: 6, rot2: -5, my: 8, mouth: 0.15),
        "crying": EyeState(ps: 0.35, rot: 7, rot2: -4, my: 9, mouth: 0.5),
        "nervous": EyeState(ps: 0.9, rot: 3, rot2: -6, my: 2, mouth: 0.25),
        "worried": EyeState(ps: 0.7, rot: 4, rot2: -4, my: 4, mouth: 0.2),
        "relieved": EyeState(ps: 0.85, rot: 0, rot2: 0, my: 3, mouth: 0.3),
        "sleeping": EyeState(ps: 0.06, rot: 0, rot2: 0, my: 10, mouth: 0),
        "sleepy": EyeState(ps: 0.35, rot: 2, rot2: -2, my: 7, mouth: 0.1),
        "yawning": EyeState(ps: 0.9, rot: 0, rot2: 0, my: 2, mouth: 0.85),
        "bored": EyeState(ps: 0.4, rot: 3, rot2: -3, my: 4, mouth: 0.1),
        "zen": EyeState(ps: 0.2, rot: 0, rot2: 0, my: 2, mouth: 0.05),
        "meditating": EyeState(ps: 0.15, rot: 0, rot2: 0, my: 1, mouth: 0),
        "dancing": EyeState(ps: 0.7, rot: 5, rot2: -7, my: -3, mouth: 0.4),
        "vibing": EyeState(ps: 0.8, rot: 2, rot2: -4, my: -2, mouth: 0.3),
        "celebrating": EyeState(ps: 0.35, rot: 0, rot2: -4, my: -6, mouth: 0.8),
        "cheering": EyeState(ps: 0.4, rot: 0, rot2: -3, my: -5, mouth: 0.75),
        "laughing": EyeState(ps: 0.25, rot: 0, rot2: -2, my: -4, mouth: 0.9),
        "giggling": EyeState(ps: 0.45, rot: 2, rot2: -3, my: -3, mouth: 0.7),
        "wink": EyeState(ps: 1, rot: 0, rot2: 0, my: 0, mouth: 0),
        "curious": EyeState(ps: 0.95, rot: -3, rot2: 8, my: -4, mouth: 0.15),
        "scheming": EyeState(ps: 0.4, rot: 4, rot2: -6, my: -1, mouth: 0.3),
        "mischievous": EyeState(ps: 0.5, rot: 3, rot2: -5, my: -2, mouth: 0.4),
        "detective": EyeState(ps: 0.55, rot: -2, rot2: 3, my: 1, mouth: 0.05),
        "dizzy": EyeState(ps: 0.9, rot: 9, rot2: -9, my: 0, mouth: 0.4),
        "glitching": EyeState(ps: 1.15, rot: -6, rot2: 10, my: -2, mouth: 0.2),
        "frozen": EyeState(ps: 1.0, rot: 0, rot2: 0, my: 0, mouth: 0),
        "shy": EyeState(ps: 0.5, rot: 5, rot2: -3, my: 6, mouth: 0.2),
        "cool": EyeState(ps: 0.35, rot: 0, rot2: 0, my: 0, mouth: 0.2),
        "heroic": EyeState(ps: 0.55, rot: 0, rot2: -2, my: -6, mouth: 0.3),
        "rocket": EyeState(ps: 0.6, rot: 0, rot2: -3, my: -8, mouth: 0.5),
        "sparkle": EyeState(ps: 0.7, rot: 0, rot2: 0, my: -4, mouth: 0.55),
        "happy": EyeState(ps: 0.3, rot: 0, rot2: -2, my: -6, mouth: 0.55),
]

/// Los estados en los que los puntos se encienden en ola.
private let waveStates: Set<String> = ["thinking", "working", "researching", "building", "coding",
                                       "debugging", "searching", "loading", "syncing", "writing"]
/// Los estados en los que una franja de luz barre la matriz.
private let sweepStates: Set<String> = ["talking", "speaking", "calling", "celebrating", "laughing"]
/// Los estados en los que los ojos van y vienen como si escucharan.
private let listenStates: Set<String> = ["listening"]

/// Un panel de puntos: solo se encienden los que forman el ojo, el resto queda como rejilla apagada.
struct MatrixEye: View {
    var open: Double = 0.62
    var tilt: Double = 0
    var look: Double = 0
    var wave: Double = 0
    var sweep: Double = 0
    var flash: Double = 0
    var typing: Double = 0
    var time: Double = 0
    var cells: Int = 9

    var body: some View {
        Canvas { ctx, size in
            let side = min(size.width, size.height)
            let ox = (size.width - side) / 2
            let oy = (size.height - side) / 2
            let panel = Path(roundedRect: CGRect(x: ox, y: oy, width: side, height: side),
                             cornerRadius: side * 0.25)
            ctx.fill(panel, with: .color(Color.white.opacity(0.02 + 0.03 * flash)))
            ctx.stroke(panel, with: .color(Color.white.opacity(0.06 + 0.10 * flash)), lineWidth: 1)

            // Los puntos se recortan al panel: antes la rejilla cuadrada asomaba
            // por las esquinas redondeadas y se veia el borde recto.
            var puntos = ctx
            puntos.clip(to: panel)

            let n = Double(cells)
            let step = side * 0.92 / (n - 1)
            let radius = step * (0.30 + 0.015 * flash)
            let rad = tilt * Double.pi / 180
            let openClamped = max(0.05, min(1.15, open + 0.06 * flash + 0.05 * typing))

            for i in 0..<cells {
                for j in 0..<cells {
                    let nx = (Double(i) - (n - 1) / 2) / ((n - 1) / 2)
                    let ny = (Double(j) - (n - 1) / 2) / ((n - 1) / 2)
                    let px = ox + side / 2 + (Double(i) - (n - 1) / 2) * step
                    let py = oy + side / 2 + (Double(j) - (n - 1) / 2) * step

                    let tx = nx * cos(rad) - ny * sin(rad)
                    let ty = nx * sin(rad) + ny * cos(rad)
                    let inside = abs(ty + look) <= openClamped * pow(max(0, 1 - tx * tx), 1.6)

                    var opacity = inside ? (0.95 - 0.20 * abs(ty)) : 0.045
                    if !inside {
                        // la rejilla apagada también respira, muy poco
                        opacity += 0.018 * (0.5 + 0.5 * sin(time * 1.6 + Double(i) * 0.7 + Double(j) * 0.5))
                    }
                    if inside && wave > 0.01 {
                        let phase = (Double(i + j) / (2 * n)) * 6.283
                        let pulse = 0.5 + 0.5 * sin(time * 5.0 - phase)
                        opacity = opacity * (1 - 0.35 * wave) + wave * 0.75 * pulse
                    }
                    if sweep > 0.01 {
                        let band = 0.5 + 0.5 * sin(nx * 3.0 - time * 2.4)
                        opacity += sweep * 0.30 * band * (inside ? 1.0 : 0.25)
                    }
                    if flash > 0.01 && inside {
                        opacity += flash * 0.35
                    }
                    let clamped = max(0.0, min(1.0, opacity))
                    let rect = CGRect(x: px - radius, y: py - radius,
                                      width: radius * 2, height: radius * 2)
                    puntos.fill(Path(ellipseIn: rect), with: .color(Color.white.opacity(clamped)))
                }
            }
        }
    }
}

/// Los ojos de WiXis: dos matrices de puntos. También dibuja las caras de Moodbots si se eligen.
struct EyesView: View {
    var state: String = "idle"
    var style: String = "matriz"
    var shape: String = "bear"
    var material: String = "flat"
    var colorHex: String = "#ef4568"
    var flashCount: Int = 0
    var shakeCount: Int = 0
    var keystrokeCount: Int = 0
    var look: CGPoint? = nil

    @State private var animator = EyeAnimator()

    private var target: EyeState { lensStates[state] ?? lensStates["idle"]! }
    private var waveTarget: Double { waveStates.contains(state) ? 1 : 0 }
    private var sweepTarget: Double { sweepStates.contains(state) ? 1 : 0 }
    private var listenTarget: Double { listenStates.contains(state) ? 1 : 0 }

    var body: some View {
        GeometryReader { geo in
            let side = min(geo.size.height, geo.size.width / 2.6)
            TimelineView(.animation(minimumInterval: 1.0 / 120.0)) { timeline in
                let t = timeline.date.timeIntervalSinceReferenceDate
                let sample = animator.tick(target: target,
                                           wave: waveTarget,
                                           sweep: sweepTarget,
                                           listen: listenTarget,
                                           flashCount: flashCount,
                                           shakeCount: shakeCount,
                                           keystrokeCount: keystrokeCount,
                                           at: timeline.date)
                Group {
                    if style == "moodbots" {
                        MaterialFace(name: shape, material: material, colorHex: colorHex,
                                     time: t, state: state, look: look)
                            .frame(width: geo.size.width * 0.46, height: geo.size.height * 0.74)
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .scaleEffect(1 + 0.012 * sin(t * 1.3))
                    } else {
                        HStack(spacing: side * 0.24) {
                            MatrixEye(open: sample.s.ps * 0.62,
                                      tilt: sample.s.rot * 0.7,
                                      look: sample.s.my / 60 + sample.lookDown,
                                      wave: sample.wave,
                                      sweep: sample.sweep,
                                      flash: sample.flash,
                                      typing: sample.typing,
                                      time: t)
                                .frame(width: side, height: side)
                            MatrixEye(open: sample.s.ps * 0.62,
                                      tilt: -sample.s.rot * 0.7,
                                      look: sample.s.my / 60 + sample.lookDown,
                                      wave: sample.wave,
                                      sweep: sample.sweep,
                                      flash: sample.flash,
                                      typing: sample.typing,
                                      time: t + 0.35)
                                .frame(width: side, height: side)
                        }
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .scaleEffect(CGFloat(sample.scale))
                        .offset(x: sample.shakeX, y: sample.floatY)
                    }
                }
            }
        }
    }
}

/// Suaviza el paso de un estado a otro, le da vida propia y reacciona a lo que pasa.
final class EyeAnimator {
    struct Sample {
        var s: EyeState
        var wave: Double
        var sweep: Double
        var flash: Double
        var typing: Double
        var lookDown: Double
        var shakeX: Double
        var floatY: Double
        var scale: Double
    }

    private var cur = EyeState()
    private var wave = 0.0
    private var sweep = 0.0
    private var listen = 0.0
    private var flash = 0.0
    private var typing = 0.0
    private var shake = 0.0
    private var last: Date?
    private var nextBlink = Date().addingTimeInterval(2.2)
    private var blinking = false
    private var blinkStart: Date?
    private var blinkDouble = false
    private var nextGlance = Date().addingTimeInterval(1.4)
    private var glance = 0.0
    private var seenFlash = 0
    private var seenShake = 0
    private var seenKeystroke = 0

    func tick(target: EyeState,
              wave waveTarget: Double,
              sweep sweepTarget: Double,
              listen listenTarget: Double,
              flashCount: Int,
              shakeCount: Int,
              keystrokeCount: Int,
              at now: Date) -> Sample {
        let dt = min(0.05, max(0.001, now.timeIntervalSince(last ?? now)))
        last = now
        let k = min(1.0, dt * 9.0)
        cur.ps += (target.ps - cur.ps) * k
        cur.rot += (target.rot - cur.rot) * k
        cur.rot2 += (target.rot2 - cur.rot2) * k
        cur.my += (target.my - cur.my) * k
        cur.mouth += (target.mouth - cur.mouth) * k
        wave += (waveTarget - wave) * min(1.0, dt * 4.0)
        sweep += (sweepTarget - sweep) * min(1.0, dt * 4.0)
        listen += (listenTarget - listen) * min(1.0, dt * 5.0)

        // Reacciones: llega un mensaje, hay un error, está escribiendo.
        if flashCount != seenFlash { seenFlash = flashCount; flash = 1 }
        if shakeCount != seenShake { seenShake = shakeCount; shake = 1 }
        if keystrokeCount != seenKeystroke { seenKeystroke = keystrokeCount; typing = min(1.0, typing + 0.65) }
        flash = max(0, flash - dt * 2.2)
        shake = max(0, shake - dt * 2.6)
        typing = max(0, typing - dt * 1.1)

        let t = now.timeIntervalSinceReferenceDate
        if now > nextGlance {
            glance = Double.random(in: -1.8...1.8)
            nextGlance = now.addingTimeInterval(Double.random(in: 1.2...3.8))
        }

        var out = cur
        out.ps *= 1 + 0.02 * sin(t * 1.7)
        out.rot += glance + 0.8 * sin(t * 0.8)
        out.my += 2.2 * sin(t * 0.62)

        // Escuchando: los ojos se abren y se cierran con la voz.
        if listen > 0.01 {
            out.ps *= 1 + 0.10 * listen * (0.5 + 0.5 * sin(t * 3.4))
        }

        // Parpadeo, a veces doble.
        if now > nextBlink && !blinking {
            blinking = true
            blinkStart = now
            blinkDouble = Double.random(in: 0...1) < 0.3
        }
        if blinking, let start = blinkStart {
            let duration = blinkDouble ? 0.24 : 0.14
            if now.timeIntervalSince(start) > duration {
                blinking = false
                nextBlink = now.addingTimeInterval(Double.random(in: 2.2...5.4))
            } else {
                let phase = now.timeIntervalSince(start) / duration
                out.ps *= blinkDouble && phase > 0.45 && phase < 0.62 ? 1.0 : 0.04
            }
        }

        let shakeX = shake > 0.01 ? CGFloat(sin(t * 46) * 6 * shake) : 0
        let floatY = CGFloat(2.4 * sin(t * 0.9))
        let scale = 1 + 0.006 * sin(t * 1.25) + 0.02 * flash

        return Sample(s: out, wave: wave, sweep: sweep, flash: flash,
                      typing: typing, lookDown: typing * 0.22,
                      shakeX: shakeX, floatY: floatY, scale: scale)
    }
}


/// La cara con material. De momento el material lo pinta el motor en vivo
/// (el material real en 3D nativo esta en camino); no hay imagenes pegadas.
struct MaterialFace: View {
    let name: String
    var material: String = "flat"
    var colorHex: String = "#ef4568"
    var time: Double = 0
    var state: String = "idle"
    var look: CGPoint? = nil

    var body: some View {
        ShapeFace(name: name, time: time, state: state, material: material, colorHex: colorHex, look: look)
    }
}
