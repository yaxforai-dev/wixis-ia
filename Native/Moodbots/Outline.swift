import CoreGraphics
import Foundation

/// A parsed SVG path and the box round it.
struct Outline {
    let path: CGPath
    let box: CGRect

    init(path: CGPath) {
        self.path = path
        box = path.boundingBoxOfPath
    }

    init(svg: Substring) {
        self.init(path: PathReader.read(svg))
    }
}

/// Reads SVG path data. The engine writes absolute M, L, C, Q, A and Z; the rest of the grammar is
/// read too, so a path from anywhere else works. Reading stops at the first thing it can't read.
struct PathReader {
    private let bytes: UnsafeBufferPointer<UInt8>
    private var at = 0

    static func read(_ text: Substring) -> CGPath {
        var text = text
        return text.withUTF8 { bytes in
            var reader = PathReader(bytes: bytes)
            return reader.path()
        }
    }

    private init(bytes: UnsafeBufferPointer<UInt8>) { self.bytes = bytes }

    private mutating func skipSeparators() {
        while at < bytes.count, bytes[at] == 32 || bytes[at] == 44 || (bytes[at] >= 9 && bytes[at] <= 13) { at += 1 }
    }

    private static func isDigit(_ byte: UInt8) -> Bool { byte >= 48 && byte <= 57 }

    private mutating func number() -> CGFloat? {
        skipSeparators()
        var negative = false
        if at < bytes.count, bytes[at] == 45 || bytes[at] == 43 {
            negative = bytes[at] == 45
            at += 1
        }
        var mantissa = 0.0, decimals = 0, digits = 0
        while at < bytes.count, Self.isDigit(bytes[at]) {
            mantissa = mantissa * 10 + Double(bytes[at] - 48)
            digits += 1
            at += 1
        }
        if at < bytes.count, bytes[at] == 46 {
            at += 1
            while at < bytes.count, Self.isDigit(bytes[at]) {
                mantissa = mantissa * 10 + Double(bytes[at] - 48)
                digits += 1
                decimals += 1
                at += 1
            }
        }
        guard digits > 0 else { return nil }
        var exponent = 0
        if at + 1 < bytes.count, bytes[at] == 101 || bytes[at] == 69 {
            var next = at + 1, down = false
            if bytes[next] == 45 || bytes[next] == 43 {
                down = bytes[next] == 45
                next += 1
            }
            if next < bytes.count, Self.isDigit(bytes[next]) {
                while next < bytes.count, Self.isDigit(bytes[next]) {
                    exponent = min(exponent * 10 + Int(bytes[next] - 48), 400)
                    next += 1
                }
                if down { exponent = -exponent }
                at = next
            }
        }
        exponent -= decimals
        let value = exponent == 0 ? mantissa : exponent < 0 ? mantissa / pow(10, Double(-exponent)) : mantissa * pow(10, Double(exponent))
        return CGFloat(negative ? -value : value)
    }

    /// An arc's flag: one digit, which the next number may follow with nothing between.
    private mutating func flag() -> Bool? {
        skipSeparators()
        guard at < bytes.count, bytes[at] == 48 || bytes[at] == 49 else { return nil }
        at += 1
        return bytes[at - 1] == 49
    }

    private mutating func point(from origin: CGPoint) -> CGPoint? {
        guard let x = number(), let y = number() else { return nil }
        return CGPoint(x: origin.x + x, y: origin.y + y)
    }

    private mutating func path() -> CGPath {
        let path = CGMutablePath()
        var command: UInt8 = 0
        var current = CGPoint.zero, start = CGPoint.zero
        /// The last control point, for the smooth commands, and which kind of curve it belongs to.
        var control = CGPoint.zero, curve: UInt8 = 0

        while true {
            skipSeparators()
            guard at < bytes.count else { return path }
            let byte = bytes[at]
            if (byte >= 65 && byte <= 90) || (byte >= 97 && byte <= 122) {
                command = byte
                at += 1
            } else if command == 0 || command == 90 || command == 122 {
                return path
            }
            let relative = command >= 97
            let origin = relative ? current : .zero
            let upper = relative ? command - 32 : command
            guard upper == 77 || !path.isEmpty else { return path }
            var nextCurve: UInt8 = 0
            switch upper {
            case 77: // M
                guard let to = point(from: origin) else { return path }
                path.move(to: to)
                current = to
                start = to
                // More pairs after a move are lines.
                command = relative ? 108 : 76
            case 76: // L
                guard let to = point(from: origin) else { return path }
                path.addLine(to: to)
                current = to
            case 72: // H
                guard let x = number() else { return path }
                current.x = origin.x + x
                path.addLine(to: current)
            case 86: // V
                guard let y = number() else { return path }
                current.y = origin.y + y
                path.addLine(to: current)
            case 67, 83: // C, S
                let first: CGPoint?
                if upper == 67 { first = point(from: origin) }
                else { first = curve == 67 ? CGPoint(x: 2 * current.x - control.x, y: 2 * current.y - control.y) : current }
                guard let first, let second = point(from: origin), let to = point(from: origin) else { return path }
                path.addCurve(to: to, control1: first, control2: second)
                control = second
                current = to
                nextCurve = 67
            case 81, 84: // Q, T
                let bend: CGPoint?
                if upper == 81 { bend = point(from: origin) }
                else { bend = curve == 81 ? CGPoint(x: 2 * current.x - control.x, y: 2 * current.y - control.y) : current }
                guard let bend, let to = point(from: origin) else { return path }
                path.addQuadCurve(to: to, control: bend)
                control = bend
                current = to
                nextCurve = 81
            case 65: // A
                guard let rx = number(), let ry = number(), let turn = number(),
                      let large = flag(), let sweep = flag(), let to = point(from: origin) else { return path }
                Self.addArc(path, from: current, to: to, rx: rx, ry: ry, turn: turn, large: large, sweep: sweep)
                current = to
            case 90: // Z
                path.closeSubpath()
                current = start
            default:
                return path
            }
            curve = nextCurve
        }
    }

    /// An SVG arc by its end points, as Core Graphics takes it: by its centre (SVG notes, F.6.5).
    private static func addArc(_ path: CGMutablePath, from: CGPoint, to: CGPoint, rx: CGFloat, ry: CGFloat, turn: CGFloat, large: Bool, sweep: Bool) {
        var rx = abs(rx), ry = abs(ry)
        guard rx > 0, ry > 0, from != to else {
            path.addLine(to: to)
            return
        }
        let phi = turn * .pi / 180, c = cos(phi), s = sin(phi)
        let dx = (from.x - to.x) / 2, dy = (from.y - to.y) / 2
        let x = c * dx + s * dy, y = -s * dx + c * dy
        let reach = (x * x) / (rx * rx) + (y * y) / (ry * ry)
        if reach > 1 {
            rx *= reach.squareRoot()
            ry *= reach.squareRoot()
        }
        let above = rx * rx * ry * ry - rx * rx * y * y - ry * ry * x * x
        var k = max(0, above / (rx * rx * y * y + ry * ry * x * x)).squareRoot()
        if large == sweep { k = -k }
        let cx = k * rx * y / ry, cy = -k * ry * x / rx
        let start = atan2((y - cy) / ry, (x - cx) / rx), end = atan2((-y - cy) / ry, (-x - cx) / rx)
        let place = CGAffineTransform(translationX: c * cx - s * cy + (from.x + to.x) / 2, y: s * cx + c * cy + (from.y + to.y) / 2)
            .rotated(by: phi)
            .scaledBy(x: rx, y: ry)
        // With y pointing down, SVG's sweep is Core Graphics' counterclockwise.
        path.addArc(center: .zero, radius: 1, startAngle: start, endAngle: end, clockwise: !sweep, transform: place)
    }
}
