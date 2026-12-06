/**
 * The `location` module: the Mac's position from Core Location, once with `current` or
 * as `location` events between `watch` and `unwatch`. The first call asks for permission
 * when the app declared `permissions.location`, and fails with `denied` once refused.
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
			service.authorize { status in
				guard status == "granted" else {
					return reply(.error(code: "denied", message: "The app may not read the location."))
				}
				if method == "watch" {
					service.watch(accuracy: accuracy, distance: args.number("distance"))
					reply(.done)
				} else {
					service.current(accuracy: accuracy, timeout: args.number("timeout") ?? 30, reply)
				}
			}
		case "unwatch":
			service.unwatch()
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}
}

/// The one location manager the `location` and `permissions` modules share, with the
/// calls waiting on an authorization answer or a position.
@MainActor
final class LocationService: NSObject, CLLocationManagerDelegate {
	static let shared = LocationService()

	private let manager = CLLocationManager()
	private var authorizationWaiters: [(String) -> Void] = []
	private var positionWaiters: [(NativeReply) -> Void] = []
	private var watching = false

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

	func status() -> String {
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
		let current = status()
		guard current == "not-determined" else { return done(current) }
		authorizationWaiters.append(done)
		manager.requestWhenInUseAuthorization()
	}

	/// One fix at `accuracy`, or `timeout` after `seconds` without one.
	func current(accuracy: CLLocationAccuracy, timeout seconds: Double, _ reply: @escaping (NativeReply) -> Void) {
		var answered = false
		let once: (NativeReply) -> Void = { result in
			guard !answered else { return }
			answered = true
			reply(result)
		}
		positionWaiters.append(once)
		if !watching { manager.desiredAccuracy = accuracy }
		manager.requestLocation()
		DispatchQueue.main.asyncAfter(deadline: .now() + max(1, seconds)) {
			once(.error(code: "timeout", message: "No position arrived in \(Int(seconds)) seconds."))
		}
	}

	func watch(accuracy: CLLocationAccuracy, distance: Double?) {
		manager.desiredAccuracy = accuracy
		manager.distanceFilter = distance ?? kCLDistanceFilterNone
		watching = true
		manager.startUpdatingLocation()
	}

	func unwatch() {
		watching = false
		manager.stopUpdatingLocation()
	}

	/// A position as plain JSON; readings Core Location marks invalid are `null`.
	static func position(_ location: CLLocation) -> [String: Any] {
		[
			"latitude": location.coordinate.latitude,
			"longitude": location.coordinate.longitude,
			"accuracy": location.horizontalAccuracy,
			"altitude": location.verticalAccuracy < 0 ? NSNull() : location.altitude as Any,
			"altitudeAccuracy": location.verticalAccuracy < 0 ? NSNull() : location.verticalAccuracy as Any,
			"speed": location.speed < 0 ? NSNull() : location.speed as Any,
			"course": location.course < 0 ? NSNull() : location.course as Any,
			"timestamp": location.timestamp.timeIntervalSince1970 * 1000,
		]
	}

	nonisolated func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
		MainActor.assumeIsolated {
			let current = status()
			guard current != "not-determined" else { return }
			let waiters = authorizationWaiters
			authorizationWaiters = []
			for waiter in waiters { waiter(current) }
		}
	}

	nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
		MainActor.assumeIsolated {
			guard let location = locations.last else { return }
			let position = Self.position(location)
			let waiters = positionWaiters
			positionWaiters = []
			for waiter in waiters { waiter(.value(position)) }
			if watching { Host.shared.emit("location", position) }
		}
	}

	nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
		let code = (error as? CLError)?.code
		MainActor.assumeIsolated {
			if code == .locationUnknown, watching { return }
			let reply = NativeReply.error(
				code: code == .denied ? "denied" : "failed",
				message: error.localizedDescription
			)
			let waiters = positionWaiters
			positionWaiters = []
			for waiter in waiters { waiter(reply) }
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
