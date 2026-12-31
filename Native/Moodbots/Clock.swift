import CoreGraphics
import Foundation
import QuartzCore

#if canImport(UIKit)
import UIKit
#else
import AppKit
#endif

/// One display link for every avatar in the app. Each tick it hands the avatars that are due to
/// their lanes, where the frames are worked out and drawn, and puts the finished bitmaps on screen.
/// It sleeps when no avatar needs a frame.
@MainActor
final class Clock: NSObject {
    static let shared = Clock()

    private let views = NSHashTable<MoodbotView>.weakObjects()
    private let lanes = (0..<min(4, max(2, ProcessInfo.processInfo.activeProcessorCount / 2))).map { Lane("lane\($0)") }
    /// Lanes still drawing: their avatars skip ticks until they are done, so work never piles up.
    private var busy: Set<ObjectIdentifier> = []
    private var link: CADisplayLink?
    private var slow = false
    nonisolated static let start = CACurrentMediaTime()

    struct Job: @unchecked Sendable {
        let handle: Handle
        /// Set when the options changed since the last frame.
        let options: EngineOptions?
        let scale: CGFloat
    }

    /// An avatar as its lane knows it.
    final class Handle: @unchecked Sendable {
        /// Given by the clock with the first frame, and kept.
        var lane: Lane?
        /// The engine's id; only used on the lane's queue.
        var id = 0
        /// The error last logged, so one that repeats each frame is logged once.
        var failure: String?
        deinit {
            guard let lane else { return }
            let id = id
            lane.queue.async { if id != 0 { lane.engine.destroy(id: id) } }
        }
    }

    enum Result: @unchecked Sendable {
        case drawn(Drawn)
        /// The lane had spent its time on another avatar's first frame.
        case postponed
    }

    struct Drawn: @unchecked Sendable {
        var image: CGImage?
        var rect = CGRect.zero
        /// The last image stays.
        var reuse = false
        var motion = CGAffineTransform.identity
        var more = false
        var calm = false
    }

    private struct Target: @unchecked Sendable { weak var view: MoodbotView? }

    #if !canImport(UIKit)
    private override init() {
        super.init()
        // A display link belongs to a display, and ends with it.
        NotificationCenter.default.addObserver(self, selector: #selector(displaysChanged), name: NSApplication.didChangeScreenParametersNotification, object: nil)
    }

    @objc private func displaysChanged() {
        link?.invalidate()
        link = nil
        wake()
    }
    #endif

    func add(_ view: MoodbotView) {
        views.add(view)
        wake()
    }

    func remove(_ view: MoodbotView) { views.remove(view) }

    func wake() {
        if link == nil {
            #if canImport(UIKit)
            link = CADisplayLink(target: self, selector: #selector(tick))
            #else
            link = NSScreen.main?.displayLink(target: self, selector: #selector(tick))
            #endif
            link?.add(to: .main, forMode: .common)
            pace(slow: false, force: true)
        }
        link?.isPaused = false
    }

    /// With every moving avatar out of sight, only look now and then whether one is back.
    private func pace(slow: Bool, force: Bool = false) {
        guard force || self.slow != slow else { return }
        self.slow = slow
        link?.preferredFrameRateRange = slow ? CAFrameRateRange(minimum: 8, maximum: 15, preferred: 10) : CAFrameRateRange(minimum: 30, maximum: 60, preferred: 60)
    }

    /// The lane with the fewest avatars, or one nearly as free that has this shape ready.
    private func lane(for shape: AvatarShape) -> Lane {
        var counts: [ObjectIdentifier: (all: Int, same: Int)] = [:]
        for view in views.allObjects {
            guard let lane = view.handle.lane else { continue }
            counts[ObjectIdentifier(lane), default: (0, 0)].all += 1
            if view.options.shape == shape { counts[ObjectIdentifier(lane)]?.same += 1 }
        }
        let load = { (lane: Lane) in counts[ObjectIdentifier(lane)] ?? (0, 0) }
        return lanes.min { a, b in
            let a = load(a), b = load(b)
            return a.all - (a.same > 0 ? 3 : 0) < b.all - (b.same > 0 ? 3 : 0)
        }!
    }

    @objc private func tick() {
        let now = CACurrentMediaTime()
        var waiting = false, visible = false
        var work: [ObjectIdentifier: (lane: Lane, targets: [Target], jobs: [Job])] = [:]
        for view in views.allObjects where view.needsFrame {
            waiting = true
            guard view.isOnScreen else { continue }
            visible = true
            guard view.isDue(at: now) else { continue }
            let lane = view.handle.lane ?? lane(for: view.options.shape)
            view.handle.lane = lane
            let key = ObjectIdentifier(lane)
            if busy.contains(key) { continue }
            work[key, default: (lane, [], [])].targets.append(Target(view: view))
            work[key]?.jobs.append(view.job())
        }
        guard waiting else {
            link?.isPaused = true
            return
        }
        pace(slow: !visible)
        for (key, (lane, targets, jobs)) in work {
            busy.insert(key)
            lane.queue.async {
                let results = Clock.draw(jobs, on: lane.engine, now: now)
                DispatchQueue.main.async {
                    MainActor.assumeIsolated {
                        CATransaction.begin()
                        CATransaction.setDisableActions(true)
                        for (target, result) in zip(targets, results) {
                            switch result {
                            case .drawn(let drawn): target.view?.show(drawn, at: now)
                            case .postponed: target.view?.postpone()
                            }
                        }
                        CATransaction.commit()
                        Clock.shared.busy.remove(key)
                    }
                }
            }
        }
    }

    /// How long a batch may spend before avatars with changes wait for the next one, seconds.
    nonisolated private static let budget = 0.02

    nonisolated static func draw(_ jobs: [Job], on engine: Engine, now: Double) -> [Result] {
        let began = CACurrentMediaTime()
        return jobs.map { job in
            autoreleasepool {
                let handle = job.handle
                do {
                    if let options = job.options {
                        if CACurrentMediaTime() - began > budget { return .postponed }
                        handle.id = try engine.configure(id: handle.id, options)
                    }
                    guard handle.id != 0 else { return .drawn(Drawn()) }
                    let frame = try engine.frame(id: handle.id, now: now, time: now - start)
                    handle.failure = nil
                    // El abrigo de pelo: la misma malla y los mismos shaders que la web. Si no
                    // se puede dibujar, cae a la cara plana de abajo, nunca a un hueco.
                    // A pixel of room all round keeps the edges smooth when the bitmap is turned.
                    let bitmap = frame.reuse ? nil : frame.image(covering: frame.bounds.insetBy(dx: -1 / job.scale, dy: -1 / job.scale), scale: job.scale)
                    return .drawn(Drawn(image: bitmap?.image, rect: bitmap?.rect ?? .zero, reuse: frame.reuse, motion: frame.motion, more: frame.more, calm: frame.calm))
                } catch {
                    let message = error.localizedDescription
                    if handle.failure != message { Engine.log.error("\(message, privacy: .public)") }
                    handle.failure = message
                    return .drawn(Drawn())
                }
            }
        }
    }
}
