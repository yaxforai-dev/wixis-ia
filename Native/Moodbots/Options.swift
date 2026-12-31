import CoreGraphics
import Foundation
import SwiftUI

#if canImport(UIKit)
import UIKit
public typealias PlatformColor = UIColor
#else
import AppKit
public typealias PlatformColor = NSColor
#endif

/// An avatar's body: a built-in one by name (`.cat`, or "cat"), or a definition of your own.
public struct AvatarShape: Hashable, Sendable, Identifiable {
    enum Source: Hashable, Sendable {
        case builtIn
        case custom(AvatarDefinition)
    }

    public let id: String
    public let name: String
    /// The color it is drawn in unless another is given.
    public let color: AvatarColor?
    let source: Source

    init(id: String, name: String, color: AvatarColor) {
        self.id = id
        self.name = name
        self.color = color
        source = .builtIn
    }

    /// An avatar of your own.
    public init(_ definition: AvatarDefinition, color: AvatarColor? = nil) {
        id = definition.id
        name = definition.name
        self.color = color
        source = .custom(definition)
    }

    /// The built-in avatar with this id, e.g. "piggy-bank"; nil if there is none.
    public init?(named id: String) {
        guard let known = Self.byId[id] else { return nil }
        self = known
    }

    private static let byId = Dictionary(uniqueKeysWithValues: all.map { ($0.id, $0) })
}

extension AvatarShape: ExpressibleByStringLiteral {
    /// A built-in avatar by its id. An id nothing has draws nothing and is logged.
    public init(stringLiteral id: String) {
        self = AvatarShape(named: id) ?? AvatarShape(id: id, name: id, color: "#ff6a1a")
    }
}

extension AvatarShape: Encodable {
    public func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        switch source {
        case .builtIn: try container.encode(id)
        case .custom(let definition): try container.encode(definition)
        }
    }
}

/// An avatar as data: one filled SVG path in a 100 by 100 box, and where the eyes go. The same JSON
/// as on the web.
public struct AvatarDefinition: Hashable, Sendable, Codable {
    public struct Body: Hashable, Sendable, Codable {
        public var path: String
        public init(path: String) { self.path = path }
    }

    public struct Eyes: Hashable, Sendable, Codable {
        /// The middle of the pair, the distance between the two, and their size (1 is about 4 by 11).
        public var x, y, spacing, scale: Double
        public init(x: Double, y: Double, spacing: Double, scale: Double = 1) {
            self.x = x
            self.y = y
            self.spacing = spacing
            self.scale = scale
        }
    }

    public var version = 1
    /// A lowercase slug, e.g. "my-bot".
    public var id: String
    public var name: String
    public var body: Body
    public var eyes: Eyes

    public init(id: String, name: String, path: String, eyes: Eyes) {
        self.id = id
        self.name = name
        body = Body(path: path)
        self.eyes = eyes
    }

    public init(json: Data) throws { self = try JSONDecoder().decode(Self.self, from: json) }
}

/// How the avatar feels: it shapes the eyes on top of any state.
public enum AvatarMood: String, CaseIterable, Sendable, Codable {
    case neutral
    case happy
}

/// Whether the avatar moves.
public enum AvatarAnimation: Sendable {
    /// It does, unless Reduce Motion is on.
    case system
    case always
    /// It holds a calm pose. A change of state still shows, at once.
    case never
}

/// A color as hex (`"#1f7cf2"`) or a system one, which follows light and dark mode.
public struct AvatarColor: Hashable, @unchecked Sendable, ExpressibleByStringLiteral {
    private enum Value: Hashable {
        case hex(String)
        case platform(PlatformColor)
    }

    private let value: Value

    public init(hex: String) { value = .hex(hex) }
    public init(stringLiteral hex: String) { self.init(hex: hex) }
    public init(_ color: Color) { self.init(PlatformColor(color)) }
    public init(_ color: PlatformColor) { value = .platform(color) }

    /// As hex, in the appearance that is current.
    var hex: String {
        switch value {
        case .hex(let hex): return hex
        case .platform(let color):
            let space = Frame.colorSpace
            guard let parts = color.cgColor.converted(to: space, intent: .defaultIntent, options: nil)?.components, parts.count >= 3 else { return "#ff6a1a" }
            let bytes = parts.prefix(3).map { Int((min(max($0, 0), 1) * 255).rounded()) }
            return String(format: "#%02x%02x%02x", bytes[0], bytes[1], bytes[2])
        }
    }
}

/// Everything about how an avatar is drawn.
public struct AvatarOptions: Equatable, Sendable {
    public var shape: AvatarShape
    /// What it is doing. Changes ease from what is on screen.
    public var state: AvatarState = .idle
    public var mood: AvatarMood = .neutral
    /// The body's color; the shape's own without it.
    public var color: AvatarColor?
    /// The eyes' color; near-black without it.
    public var eyeColor: AvatarColor?
    /// Where it looks, -1...1 each way (x right, y down). Without it the eyes wander.
    public var lookAt: CGPoint?
    /// Extra turn in radians: `width` left and right, `height` up and down.
    public var turn: CGSize = .zero
    /// How thick the body is, 0 (flat) to 14; 6 is natural.
    public var depth: Double = 6
    public var animation: AvatarAnimation = .system
    /// What VoiceOver reads: the shape's name without it, and nothing if it is empty.
    public var label: String?

    public init(_ shape: AvatarShape) { self.shape = shape }

    func engine(size: CGFloat, reducedMotion: Bool) -> EngineOptions {
        EngineOptions(
            shape: shape, state: state, mood: mood, color: (color ?? shape.color)?.hex, eyeColor: eyeColor?.hex, depth: depth, size: Double(size),
            look: lookAt.map { [Double($0.x), Double($0.y)] }, view: turn == .zero ? nil : [Double(turn.width), Double(turn.height)],
            reducedMotion: reducedMotion
        )
    }
}
