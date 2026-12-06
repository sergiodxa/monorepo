/**
 * The `location` module: the Mac's position from Core Location, once with `current` or as
 * `location` events for each `watch` until its caller's signal aborts. The first call asks
 * for permission when the app declared `permissions.location`, and fails with `denied` once refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_LOCATION
import CoreLocation

final class LocationModule: NativeModule {
	let name = "location"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let service = LocationService.shared
		switch method {
		case "current", "watch":
			guard Privacy.declared("location") else { return reply(Privacy.undeclared("location")) }
			guard CLLocationManager.locationServicesEnabled() else {
				return reply(.error(code: "disabled", message: "Location Services are off on this Mac."))
			}
			let accuracy = LocationService.accuracy(args.string("accuracy"))
			if method == "watch" {
				guard let id = args.string("id") else { return reply(.invalid("watch needs an id.")) }
				NativeCancellation.track(args, ongoing: true) { service.stopWatching(id) }
				service.watch(id: id, args: args, accuracy: accuracy, distance: args.number("distance"), reply)
			} else {
				let id = args.string("callId") ?? UUID().uuidString
				NativeCancellation.track(args) { service.abort(id) }
				service.current(
					id: id,
					accuracy: accuracy,
					timeout: args.number("timeout") ?? 30_000,
					maximumAge: args.number("maximumAge") ?? 0,
					reply
				)
			}
		default:
			reply(.unknown(name, method))
		}
	}
}

/// The one location manager the `location` and `permissions` modules share. Core Location runs
/// at the tightest accuracy any pending call or watch asked for, and each watch keeps its own distance.
@MainActor
final class LocationService: NSObject, CLLocationManagerDelegate {
	static let shared = LocationService()

	/// A `current` call: answers once, whether a fix, its deadline, a failure or an abort comes first.
	private final class Request {
		let accuracy: CLLocationAccuracy
		private var reply: ((NativeReply) -> Void)?

		init(accuracy: CLLocationAccuracy, reply: @escaping (NativeReply) -> Void) {
			self.accuracy = accuracy
			self.reply = reply
		}

		func answer(_ result: NativeReply) {
			reply?(result)
			reply = nil
		}
	}

	/// A running `watch`; `last` is the position it was last sent, which its `distance` is measured from.
	private struct Watcher {
		let args: NativeArgs
		let accuracy: CLLocationAccuracy
		let distance: Double
		var last: CLLocation?
	}

	private let manager = CLLocationManager()
	private var authorizationWaiters: [(String) -> Void] = []
	private var statusWaiters: [(String) -> Void] = []
	/// Set once Core Location reported the saved permission, which it does shortly after the
	/// manager is created; until then `authorizationStatus` reads `notDetermined` for every app.
	private var reported = false
	private var requests: [String: Request] = [:]
	private var watchers: [String: Watcher] = [:]
	private var updating = false

	override init() {
		super.init()
		manager.delegate = self
	}

	/// `best`, `high`, `medium` or `low`, as Core Location's desired accuracy.
	static func accuracy(_ name: String?) -> CLLocationAccuracy {
		switch name {
		case "best": return kCLLocationAccuracyBest
		case "medium": return kCLLocationAccuracyHundredMeters
		case "low": return kCLLocationAccuracyKilometer
		default: return kCLLocationAccuracyNearestTenMeters
		}
	}

	/// The saved permission, answered once Core Location has reported it, or after a second
	/// should it stay silent.
	func status(_ done: @escaping (String) -> Void) {
		guard !reported else { return done(reading()) }
		statusWaiters.append(done)
		DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.flushStatus() }
	}

	/// Answers every `status` call still waiting with what Core Location reads now.
	private func flushStatus() {
		let waiters = statusWaiters
		statusWaiters = []
		for waiter in waiters { waiter(reading()) }
	}

	private func reading() -> String {
		switch manager.authorizationStatus {
		case .authorizedAlways, .authorized: return "granted"
		case .denied: return "denied"
		case .restricted: return "restricted"
		case .notDetermined: return "not-determined"
		@unknown default: return "denied"
		}
	}

	/// Answers the status at once when it is decided, else asks and answers the user's choice.
	func authorize(_ done: @escaping (String) -> Void) {
		status { current in
			guard current == "not-determined" else { return done(current) }
			self.authorizationWaiters.append(done)
			self.manager.requestWhenInUseAuthorization()
		}
	}

	/// The failure a refused or restricted status answers.
	private static func refusal(_ status: String) -> NativeReply {
		status == "restricted"
			? .error(code: "denied", message: "A device policy keeps this Mac from sharing its location.")
			: .error(code: "denied", message: "The app may not read the location.")
	}

	/// One fix at `accuracy`: a held one within `maximumAge` milliseconds answers at once, else the
	/// next one, or `timeout` after `timeout` milliseconds, at once for 0. Registered before asking
	/// for permission, so an abort while the prompt is open still answers.
	func current(
		id: String,
		accuracy: CLLocationAccuracy,
		timeout: Double,
		maximumAge: Double,
		_ reply: @escaping (NativeReply) -> Void
	) {
		let request = Request(accuracy: accuracy, reply: reply)
		requests[id] = request
		authorize { status in
			guard self.requests[id] === request else { return }
			guard status == "granted" else { return self.finish(id, Self.refusal(status)) }
			if let held = self.manager.location,
				-held.timestamp.timeIntervalSinceNow * 1000 <= maximumAge,
				held.horizontalAccuracy >= 0,
				held.horizontalAccuracy <= max(accuracy, 10)
			{
				return self.finish(id, .value(self.position(held)))
			}
			let late = NativeReply.error(code: "timeout", message: "No position arrived within \(Int(timeout)) ms.")
			guard timeout > 0 else { return self.finish(id, late) }
			DispatchQueue.main.asyncAfter(deadline: .now() + max(0, timeout) / 1000) {
				self.finish(id, late)
			}
			self.apply()
			if !self.updating { self.manager.requestLocation() }
		}
	}

	/// Starts sending `location` events for `id`, answering once permission is settled.
	func watch(
		id: String,
		args: NativeArgs,
		accuracy: CLLocationAccuracy,
		distance: Double?,
		_ reply: @escaping (NativeReply) -> Void
	) {
		watchers[id] = Watcher(args: args, accuracy: accuracy, distance: max(0, distance ?? 0), last: nil)
		authorize { status in
			guard self.watchers[id] != nil else { return reply(.aborted("The location watch was aborted.")) }
			guard status == "granted" else {
				self.watchers[id] = nil
				NativeCancellation.end(args)
				return reply(Self.refusal(status))
			}
			self.apply()
			reply(.done)
		}
	}

	/// Fails the `current` call `id` with `aborted`, as its caller's signal asked.
	func abort(_ id: String) {
		finish(id, .aborted("The location request was aborted."))
	}

	/// Ends the watch `id`, letting Core Location relax or stop once no other watch needs it.
	func stopWatching(_ id: String) {
		guard watchers.removeValue(forKey: id) != nil else { return }
		apply()
	}

	/// Answers and forgets the `current` call `id`, then lets Core Location relax to what is left.
	private func finish(_ id: String, _ result: NativeReply) {
		guard let request = requests.removeValue(forKey: id) else { return }
		request.answer(result)
		apply()
	}

	/// Runs Core Location at the tightest accuracy asked for; a pending `current` call drops the
	/// distance filter so the next update answers it, and updates stop once no watch is left.
	private func apply() {
		let accuracies = requests.values.map(\.accuracy) + watchers.values.map(\.accuracy)
		if let tightest = accuracies.min() { manager.desiredAccuracy = tightest }
		let distances = watchers.values.map(\.distance)
		manager.distanceFilter = requests.isEmpty ? (distances.min() ?? kCLDistanceFilterNone) : kCLDistanceFilterNone
		if manager.distanceFilter == 0 { manager.distanceFilter = kCLDistanceFilterNone }
		let running = watchers.isEmpty == false && reading() == "granted"
		guard running != updating else { return }
		updating = running
		if running { manager.startUpdatingLocation() } else { manager.stopUpdatingLocation() }
	}

	/// A position as plain JSON; readings Core Location marks invalid are `null`.
	private func position(_ location: CLLocation) -> [String: Any] {
		[
			"latitude": location.coordinate.latitude,
			"longitude": location.coordinate.longitude,
			"accuracy": location.horizontalAccuracy,
			"altitude": location.verticalAccuracy < 0 ? NSNull() : location.altitude as Any,
			"altitudeAccuracy": location.verticalAccuracy < 0 ? NSNull() : location.verticalAccuracy as Any,
			"speed": location.speed < 0 ? NSNull() : location.speed as Any,
			"heading": location.course < 0 ? NSNull() : location.course as Any,
			"approximate": manager.accuracyAuthorization == .reducedAccuracy,
			"timestamp": (location.timestamp.timeIntervalSince1970 * 1000).rounded(),
		]
	}

	/// Ends every pending call and watch with `result`, as when permission is withdrawn.
	private func failAll(_ result: NativeReply) {
		let pending = requests
		requests = [:]
		for request in pending.values { request.answer(result) }
		if case .error(let code, let message) = result {
			for (id, watcher) in watchers {
				NativeCancellation.end(watcher.args)
				Host.shared.emit("location", ["id": id, "error": ["code": code, "message": message]])
			}
		}
		watchers = [:]
		apply()
	}

	nonisolated func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
		MainActor.assumeIsolated {
			reported = true
			flushStatus()
			let current = reading()
			guard current != "not-determined" else { return }
			let waiters = authorizationWaiters
			authorizationWaiters = []
			for waiter in waiters { waiter(current) }
			if current != "granted" { failAll(Self.refusal(current)) }
		}
	}

	nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
		MainActor.assumeIsolated {
			guard let location = locations.last else { return }
			let sent = position(location)
			for id in Array(requests.keys) { finish(id, .value(sent)) }
			for (id, watcher) in watchers {
				if let last = watcher.last, location.distance(from: last) < watcher.distance { continue }
				watchers[id]?.last = location
				Host.shared.emit("location", ["id": id, "position": sent])
			}
		}
	}

	nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
		let code = (error as? CLError)?.code
		MainActor.assumeIsolated {
			if code == .denied { return failAll(Self.refusal(reading())) }
			if code == .locationUnknown, updating { return }
			let reply = NativeReply.error(code: "failed", message: error.localizedDescription)
			for id in Array(requests.keys) { finish(id, reply) }
		}
	}
}
#else
/// Answers `undeclared` for every call, since the config declares no `permissions.location`
/// and the app links no framework for it.
final class LocationModule: NativeModule {
	let name = "location"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		reply(Privacy.undeclared("location"))
	}
}
#endif
