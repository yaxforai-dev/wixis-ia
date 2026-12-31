import QuartzCore

#if canImport(UIKit)
import UIKit
public typealias PlatformView = UIView
#else
import AppKit
public typealias PlatformView = NSView
#endif

/// A live avatar as a UIView or NSView. It fills the largest square in its bounds, and its props
/// reach up to about a quarter of that outside, so don't clip it to its bounds.
@MainActor
public final class MoodbotView: PlatformView {
    /// Everything about how it is drawn. Changes show with the next frame.
    public var options: AvatarOptions {
        didSet {
            guard options != oldValue else { return }
            if options.shape != oldValue.shape || options.label != oldValue.label { syncAccessibility() }
            setNeedsFrame()
        }
    }

    private let picture = CALayer()
    /// The top left corner of what the picture covers, in the engine's units.
    private var corner = CGPoint.zero
    let handle = Clock.Handle()
    /// What the engine was last given.
    private var sent: EngineOptions?
    /// The options, size or surroundings may have changed.
    private var changed = true
    /// The last frame said another follows.
    private var more = false
    private var due = 0.0

    /// Below this many points, or in calm steady motion, an avatar redraws at half rate.
    private static let smallSize: CGFloat = 128

    public init(_ options: AvatarOptions) {
        self.options = options
        super.init(frame: .zero)
        picture.anchorPoint = .zero
        #if canImport(UIKit)
        isUserInteractionEnabled = false
        backgroundColor = .clear
        layer.addSublayer(picture)
        if #available(iOS 17, *) {
            registerForTraitChanges([UITraitUserInterfaceStyle.self, UITraitDisplayScale.self]) { (view: MoodbotView, _) in view.setNeedsFrame() }
        }
        let motion = UIAccessibility.reduceMotionStatusDidChangeNotification, center = NotificationCenter.default
        center.addObserver(self, selector: #selector(setNeedsFrame), name: UIApplication.willEnterForegroundNotification, object: nil)
        #else
        wantsLayer = true
        layer?.masksToBounds = false
        layer?.addSublayer(picture)
        let motion = NSWorkspace.accessibilityDisplayOptionsDidChangeNotification, center = NSWorkspace.shared.notificationCenter
        #endif
        center.addObserver(self, selector: #selector(setNeedsFrame), name: motion, object: nil)
        syncAccessibility()
    }

    public convenience init(_ shape: AvatarShape, state: AvatarState = .idle) {
        var options = AvatarOptions(shape)
        options.state = state
        self.init(options)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("MoodbotView is not made in Interface Builder") }

    @objc private func setNeedsFrame() {
        changed = true
        if window != nil { Clock.shared.wake() }
    }

    // MARK: What the clock asks

    var needsFrame: Bool { window != nil && (changed || more) }

    func isDue(at now: Double) -> Bool { changed || now >= due - 0.002 }

    private var side: CGFloat { min(bounds.width, bounds.height) }
    private var pixelScale: CGFloat {
        #if canImport(UIKit)
        max(1, traitCollection.displayScale)
        #else
        window?.backingScaleFactor ?? 2
        #endif
    }

    private var reducedMotion: Bool {
        switch options.animation {
        case .always: return false
        case .never: return true
        case .system:
            #if canImport(UIKit)
            return UIAccessibility.isReduceMotionEnabled
            #else
            return NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
            #endif
        }
    }

    /// In a window that shows, in or near the part of it on screen, and not hidden by a view above it.
    var isOnScreen: Bool {
        guard let window, side > 0 else { return false }
        #if canImport(UIKit)
        if let scene = window.windowScene, scene.activationState == .background { return false }
        let area = window.bounds
        #else
        guard window.occlusionState.contains(.visible), let area = window.contentView?.bounds else { return false }
        #endif
        var view: PlatformView? = self
        while let current = view {
            #if canImport(UIKit)
            if current.isHidden || current.alpha < 0.01 { return false }
            #else
            if current.isHidden || current.alphaValue < 0.01 { return false }
            #endif
            view = current.superview
        }
        return convert(bounds, to: nil).insetBy(dx: -100, dy: -100).intersects(area)
    }

    func job() -> Clock.Job {
        var given: EngineOptions?
        if changed {
            var current: EngineOptions?
            let size = side, reducedMotion = reducedMotion
            #if canImport(UIKit)
            traitCollection.performAsCurrent { current = options.engine(size: size, reducedMotion: reducedMotion) }
            #else
            effectiveAppearance.performAsCurrentDrawingAppearance { current = options.engine(size: size, reducedMotion: reducedMotion) }
            #endif
            if current != sent { given = current }
            sent = current
            changed = false
        }
        return Clock.Job(handle: handle, options: given, scale: side / 100 * pixelScale)
    }

    /// The engine had no time left for a change: hand it over again.
    func postpone() {
        changed = true
        sent = nil
    }

    func show(_ drawn: Clock.Drawn, at now: Double) {
        more = drawn.more
        let step = side < Self.smallSize || drawn.calm ? 1.0 / 30 : 1.0 / 60
        // Counted from when it was due, so waiting for the display does not add up.
        due = max(due + step, now + step / 2)
        let unit = side / 100
        if !drawn.reuse {
            picture.contents = drawn.image
            corner = drawn.rect.origin
            picture.bounds = CGRect(x: 0, y: 0, width: drawn.rect.width * unit, height: drawn.rect.height * unit)
        }
        // The layer hangs from its top left corner: that goes where the motion takes it, and the
        // rest turns and stretches about it.
        let motion = drawn.motion, at = corner.applying(motion)
        picture.position = CGPoint(x: bounds.midX - side / 2 + at.x * unit, y: bounds.midY - side / 2 + at.y * unit)
        picture.setAffineTransform(CGAffineTransform(a: motion.a, b: motion.b, c: motion.c, d: motion.d, tx: 0, ty: 0))
    }

    // MARK: The view's surroundings

    private func windowChanged() {
        if window == nil { Clock.shared.remove(self) } else {
            changed = true
            Clock.shared.add(self)
        }
    }

    #if canImport(UIKit)
    public override func didMoveToWindow() {
        super.didMoveToWindow()
        windowChanged()
    }

    public override func layoutSubviews() {
        super.layoutSubviews()
        setNeedsFrame()
    }

    public override func traitCollectionDidChange(_ previous: UITraitCollection?) {
        super.traitCollectionDidChange(previous)
        if #unavailable(iOS 17) { setNeedsFrame() }
    }

    private func syncAccessibility() {
        let label = options.label ?? options.shape.name
        isAccessibilityElement = !label.isEmpty
        accessibilityLabel = label
        accessibilityTraits = .image
    }
    #else
    /// y down, as the engine counts.
    public override var isFlipped: Bool { true }
    public override func hitTest(_ point: NSPoint) -> NSView? { nil }

    public override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        windowChanged()
    }

    public override func layout() {
        super.layout()
        setNeedsFrame()
    }

    public override func viewDidChangeEffectiveAppearance() {
        super.viewDidChangeEffectiveAppearance()
        setNeedsFrame()
    }

    public override func viewDidChangeBackingProperties() {
        super.viewDidChangeBackingProperties()
        setNeedsFrame()
    }

    private func syncAccessibility() {
        let label = options.label ?? options.shape.name
        setAccessibilityElement(!label.isEmpty)
        setAccessibilityRole(.image)
        setAccessibilityLabel(label)
    }
    #endif
}
