import CoreGraphics
import Foundation
import JavaScriptCore
import os

/// A JavaScript engine and the queue it lives on. Each has a virtual machine of its own, so they
/// run side by side. The first frame of a shape takes some 100 ms to prepare, and with a few lanes
/// that holds up only the avatars that share one.
final class Lane: @unchecked Sendable {
    let queue: DispatchQueue
    /// Made on first use. Use it only on the queue.
    private(set) lazy var engine = Engine()

    init(_ name: String) { queue = DispatchQueue(label: "Moodbots.\(name)", qos: .userInteractive) }

    /// For pictures made on request, so they never wait for the live ones.
    static let stills = Lane("stills")
}

/// The JavaScript core (Resources/engine.js) in a JavaScriptCore context of its own. It works out
/// every frame, exactly as on the web.
final class Engine {
    static let log = Logger(subsystem: "Moodbots", category: "engine")

    struct Failure: LocalizedError {
        let errorDescription: String?
    }

    private let context: JSContext
    private let object: JSObjectRef
    private let frameFunction: JSObjectRef
    private let bufferName = JSStringCreateWithUTF8CString("buffer")
    /// The outlines the engine names by slot. The engine bounds how many there are.
    private var outlines: [Outline?] = []

    init() {
        guard let url = Bundle.main.url(forResource: "engine", withExtension: "js"),
              let source = try? String(contentsOf: url, encoding: .utf8),
              let context = JSContext() else { fatalError("Moodbots: engine.js is missing from the package") }
        context.name = "Moodbots"
        context.exceptionHandler = { context, error in context?.exception = error }
        context.evaluateScript(source, withSourceURL: url)
        guard let engine = context.objectForKeyedSubscript("MoodbotEngine"), engine.isObject,
              let frame = engine.objectForKeyedSubscript("frame"), frame.isObject else {
            fatalError("Moodbots: engine.js did not load: \(context.exception?.toString() ?? "unknown error")")
        }
        self.context = context
        object = JSValueToObject(context.jsGlobalContextRef, engine.jsValueRef, nil)
        frameFunction = JSValueToObject(context.jsGlobalContextRef, frame.jsValueRef, nil)
        // The context keeps the engine alive through its global object; this keeps the function.
        JSValueProtect(context.jsGlobalContextRef, frame.jsValueRef)
    }

    private func call(_ name: String, _ arguments: [Any]) throws -> JSValue {
        context.exception = nil
        let result = context.objectForKeyedSubscript("MoodbotEngine").invokeMethod(name, withArguments: arguments)
        if let error = context.exception { throw Failure(errorDescription: error.toString()) }
        guard let result else { throw Failure(errorDescription: "\(name) returned nothing") }
        return result
    }

    /// Take in an avatar's options. `id` is 0 the first time; the result names it from then on.
    func configure(id: Int, _ options: EngineOptions) throws -> Int {
        Int(try call("configure", [id, options.json()]).toInt32())
    }

    func destroy(id: Int) {
        _ = try? call("destroy", [id])
    }

    /// The frame avatar `id` shows now. `now` drives the easing, `time` the motion; both in seconds.
    func frame(id: Int, now: Double, time: Double) throws -> Frame {
        let js = context.jsGlobalContextRef
        var error: JSValueRef?
        var arguments: [JSValueRef?] = [JSValueMakeNumber(js, Double(id)), JSValueMakeNumber(js, now * 1000), JSValueMakeNumber(js, time)]
        let result = JSObjectCallAsFunction(js, frameFunction, object, arguments.count, &arguments, &error)
        if let error { throw Failure(errorDescription: JSValue(jsValueRef: error, in: context).toString()) }
        return try read(result)
    }

    /// One frame from the core's own render options, as JSON with a `shape`.
    func still(json: String) throws -> Frame {
        try read(call("still", [json]).jsValueRef)
    }

    private func read(_ result: JSValueRef?) throws -> Frame {
        let js = context.jsGlobalContextRef
        var fresh = ""
        if let text = JSValueToStringCopy(js, result, nil) {
            if JSStringGetLength(text) > 0 { fresh = JSStringCopyCFString(nil, text) as String }
            JSStringRelease(text)
        }
        guard let buffer = JSValueToObject(js, JSObjectGetProperty(js, object, bufferName, nil), nil),
              let bytes = JSObjectGetTypedArrayBytesPtr(js, buffer, nil) else { throw Failure(errorDescription: "The engine has no buffer") }
        return Frame(numbers: bytes.assumingMemoryBound(to: Double.self), fresh: fresh, outlines: &outlines)
    }
}

/// What the engine takes for an avatar, as engine/entry.ts reads it.
struct EngineOptions: Encodable, Equatable {
    var shape: AvatarShape
    var state: AvatarState
    var mood: AvatarMood
    var color: String?
    var eyeColor: String?
    var depth: Double?
    var size: Double
    var look: [Double]?
    var view: [Double]?
    var reducedMotion: Bool

    func json() throws -> String {
        String(decoding: try JSONEncoder().encode(self), as: UTF8.self)
    }
}
