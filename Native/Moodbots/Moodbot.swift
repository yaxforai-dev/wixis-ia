import SwiftUI

/// A live avatar.
///
///     Moodbot(.cat, state: .debugging, size: 96)
///     Moodbot("piggy-bank", state: bot.isBusy ? .working : .idle, color: "#1f7cf2")
///
/// Props such as hearts and hammers reach up to about a quarter of its size outside its frame.
public struct Moodbot: View {
    private var options: AvatarOptions
    private let size: CGFloat?
    /// - Parameters:
    ///   - size: Width and height in points. Without it the avatar takes the space it is offered.
    ///   - lookAt: Where it looks, -1...1 each way (x right, y down). Without it the eyes wander.
    ///   - label: What VoiceOver reads: the shape's name without it, and nothing if it is empty.
    public init(
        _ shape: AvatarShape, state: AvatarState = .idle, mood: AvatarMood = .neutral, color: AvatarColor? = nil, eyeColor: AvatarColor? = nil,
        size: CGFloat? = nil, lookAt: CGPoint? = nil, animation: AvatarAnimation = .system, label: String? = nil
    ) {
        var options = AvatarOptions(shape)
        options.state = state
        options.mood = mood
        options.color = color
        options.eyeColor = eyeColor
        options.lookAt = lookAt
        options.animation = animation
        options.label = label
        self.init(options, size: size)
    }

    public init(_ options: AvatarOptions, size: CGFloat? = nil) {
        self.options = options
        self.size = size
    }

    public var body: some View {
        Representable(options: options)
            .aspectRatio(1, contentMode: .fit)
            .frame(width: size, height: size)
    }
}

#if canImport(UIKit)
private struct Representable: UIViewRepresentable {
    let options: AvatarOptions
    func makeUIView(context: Context) -> MoodbotView { MoodbotView(options) }
    func updateUIView(_ view: MoodbotView, context: Context) { view.options = options }
}
#else
private struct Representable: NSViewRepresentable {
    let options: AvatarOptions
    func makeNSView(context: Context) -> MoodbotView { MoodbotView(options) }
    func updateNSView(_ view: MoodbotView, context: Context) { view.options = options }
}
#endif

extension AvatarOptions {
    /// The avatar as a picture, for a widget, a notification or a share sheet: its calm pose, or
    /// the one at `time` seconds. `size` is the avatar's own width in points; the picture is larger
    /// by `margin` on every side, a share of the size, so props are not cut off.
    public func image(size: CGFloat, scale: CGFloat = 2, margin: CGFloat = 0.3, time: Double? = nil) throws -> CGImage {
        let options = engine(size: size, reducedMotion: time == nil)
        let frame = try Lane.stills.queue.sync { try Lane.stills.engine.still(json: options.json(time: time)) }
        let area = CGRect(x: 0, y: 0, width: 100, height: 100).insetBy(dx: -100 * margin, dy: -100 * margin)
        guard let picture = frame.image(covering: area, scale: size / 100 * scale) else { throw Engine.Failure(errorDescription: "The picture's size is out of range") }
        return picture.image
    }
}

extension EngineOptions {
    /// As the core's render options, for one frame.
    func json(time: Double?) throws -> String {
        struct Vector: Encodable { let x, y: Double }
        struct Turn: Encodable { let yaw, pitch: Double }
        struct Still: Encodable {
            let shape: AvatarShape, state: AvatarState, mood: AvatarMood, color, eyeColor: String?, depth: Double?
            let time: Double, gaze: Vector?, view: Turn?, reducedMotion: Bool
        }
        let still = Still(
            shape: shape, state: state, mood: mood, color: color, eyeColor: eyeColor, depth: depth, time: time ?? 0,
            gaze: look.map { Vector(x: $0[0], y: $0[1]) }, view: view.map { Turn(yaw: $0[0], pitch: $0[1]) }, reducedMotion: reducedMotion
        )
        return String(decoding: try JSONEncoder().encode(still), as: UTF8.self)
    }
}
