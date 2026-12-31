import CoreGraphics
import Foundation

/// One frame of an avatar, ready to draw: what the engine wrote (engine/entry.ts), with its
/// outlines parsed. Lengths are in the engine's units, 100 to the avatar's width, y down.
struct Frame {
    enum Paint {
        case fill(evenOdd: Bool)
        case stroke(width: CGFloat)
        case gradient(from: CGPoint, to: CGPoint, stops: [UInt32])
    }

    struct Shape {
        let outline: Outline
        let transform: CGAffineTransform
        let color: UInt32
        let paint: Paint
    }

    let shapes: [Shape]
    /// La tinta del frame: los ojos y las marcas se pintan con ella.
    let ink: UInt32
    /// The box round everything the frame draws. Props reach outside the avatar's own 0...100.
    let bounds: CGRect
    /// The avatar keeps moving after this frame, and slowly enough for half the frame rate.
    let more: Bool
    let calm: Bool
    /// The bitmap of the frame before still fits, moved by `motion`; there are no shapes.
    let reuse: Bool
    /// Where to move the finished bitmap. It is apart while the body only hops and leans, so a
    /// calm avatar is drawn anew just now and then.
    let motion: CGAffineTransform

    /// How many numbers come before the first shape.
    private static let header = 10

    init(numbers: UnsafePointer<Double>, fresh: String, outlines: inout [Outline?]) {
        let count = Int(numbers[0]), flags = Int(numbers[1])
        let transform = { (at: Int) in
            CGAffineTransform(a: numbers[at], b: numbers[at + 1], c: numbers[at + 2], d: numbers[at + 3], tx: numbers[at + 4], ty: numbers[at + 5])
        }
        let loose = flags & 8 != 0
        let root = loose ? .identity : transform(2)
        let color = UInt32(numbers[8]), ink = UInt32(numbers[9])
        var texts = fresh.isEmpty ? [] : fresh.split(separator: "\n", omittingEmptySubsequences: false)[...]

        // A slot is filled in the order the frame names it, so one that is used again later in the
        // same frame still gives each shape its own outline.
        func outline(_ value: Double) -> Outline {
            var slot = Int(value)
            if slot < 0 {
                slot = -slot - 1
                let parsed = Outline(svg: texts.popFirst() ?? "")
                while outlines.count <= slot { outlines.append(nil) }
                outlines[slot] = parsed
                return parsed
            }
            return slot < outlines.count ? outlines[slot] ?? Outline(path: CGMutablePath()) : Outline(path: CGMutablePath())
        }

        var shapes: [Shape] = []
        var bounds = CGRect.null
        func add(_ outline: Outline, _ transform: CGAffineTransform, _ color: UInt32, _ paint: Paint) {
            guard !outline.box.isNull else { return }
            var box = outline.box
            if case .stroke(let width) = paint { box = box.insetBy(dx: -width / 2, dy: -width / 2) }
            shapes.append(Shape(outline: outline, transform: transform, color: color, paint: paint))
            bounds = bounds.union(box.applying(transform))
        }

        var at = Self.header
        while at + 8 <= count {
            let length = Int(numbers[at + 1])
            guard length > 0 else { break }
            let matrix = transform(at + 2).concatenating(root)
            let rest = at + 8
            switch Int(numbers[at]) {
            case 1: add(outline(numbers[rest]), matrix, color, .fill(evenOdd: false))
            case 2: add(outline(numbers[rest]), matrix, color, .fill(evenOdd: true))
            case 3:
                let rect = CGRect(x: numbers[rest], y: numbers[rest + 1], width: numbers[rest + 2], height: numbers[rest + 3])
                let radius = min(numbers[rest + 4], rect.width / 2, rect.height / 2)
                add(Outline(path: CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)), matrix, ink, .fill(evenOdd: false))
            case 4: add(outline(numbers[rest]), matrix, ink, .stroke(width: numbers[rest + 1]))
            case 5: add(outline(numbers[rest]), matrix, ink, .fill(evenOdd: false))
            case 6:
                let stops = Int(numbers[rest + 4])
                let points = rest + 5 + stops
                let path = CGMutablePath()
                for i in stride(from: points, to: at + length - 1, by: 2) {
                    let point = CGPoint(x: numbers[i], y: numbers[i + 1])
                    if i == points { path.move(to: point) } else { path.addLine(to: point) }
                }
                if !path.isEmpty { path.closeSubpath() }
                add(Outline(path: path), matrix, color, .gradient(
                    from: CGPoint(x: numbers[rest], y: numbers[rest + 1]),
                    to: CGPoint(x: numbers[rest + 2], y: numbers[rest + 3]),
                    stops: (0..<stops).map { UInt32(numbers[rest + 5 + $0]) }
                ))
            case 7: add(outline(numbers[rest]), matrix, UInt32(numbers[rest + 1]), .fill(evenOdd: false))
            default: break // A kind this version does not know.
            }
            at += length
        }
        self.shapes = shapes
        self.ink = ink
        self.bounds = bounds
        more = flags & 1 != 0
        calm = flags & 2 != 0
        reuse = flags & 4 != 0
        motion = loose ? transform(2) : .identity
    }

    // MARK: Drawing

    static let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!

    static func cgColor(_ rgb: UInt32) -> CGColor {
        CGColor(colorSpace: colorSpace, components: [CGFloat(rgb >> 16 & 255) / 255, CGFloat(rgb >> 8 & 255) / 255, CGFloat(rgb & 255) / 255, 1])!
    }

    /// Draw into a context whose units are the frame's, y down.
    func draw(in context: CGContext) {
        for shape in shapes {
            let path = shape.outline.path
            context.saveGState()
            context.concatenate(shape.transform)
            context.addPath(path)
            switch shape.paint {
            case .fill(let evenOdd):
                context.setFillColor(Self.cgColor(shape.color))
                context.fillPath(using: evenOdd ? .evenOdd : .winding)
            case .stroke(let width):
                context.setStrokeColor(Self.cgColor(shape.color))
                context.setLineWidth(width)
                context.setLineCap(.round)
                context.strokePath()
            case .gradient(let from, let to, let stops):
                context.clip()
                if let gradient = CGGradient(colorsSpace: Self.colorSpace, colors: stops.map(Self.cgColor) as CFArray, locations: nil) {
                    context.drawLinearGradient(gradient, start: from, end: to, options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
                }
            }
            context.restoreGState()
        }
    }

    /// The frame as a bitmap of `scale` pixels per unit that covers `rect`, which is moved out to whole pixels.
    func image(covering rect: CGRect, scale: CGFloat) -> (image: CGImage, rect: CGRect)? {
        guard !rect.isNull, scale > 0 else { return nil }
        let pixels = CGRect(x: rect.minX * scale, y: rect.minY * scale, width: rect.width * scale, height: rect.height * scale).integral
        guard pixels.width >= 1, pixels.height >= 1, pixels.width <= 8192, pixels.height <= 8192,
              let context = CGContext(
                  data: nil, width: Int(pixels.width), height: Int(pixels.height), bitsPerComponent: 8, bytesPerRow: 0, space: Self.colorSpace,
                  bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue
              ) else { return nil }
        context.translateBy(x: 0, y: pixels.height)
        context.scaleBy(x: scale, y: -scale)
        context.translateBy(x: -pixels.minX / scale, y: -pixels.minY / scale)
        draw(in: context)
        guard let image = context.makeImage() else { return nil }
        return (image, CGRect(x: pixels.minX / scale, y: pixels.minY / scale, width: pixels.width / scale, height: pixels.height / scale))
    }
}
