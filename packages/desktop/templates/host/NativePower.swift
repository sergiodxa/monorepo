/**
 * The `power` module: keeps the display or the system awake while a caller's hold lasts,
 * reports battery, thermal, Low Power Mode, idle time and screen lock, and emits `power`
 * events when the screen locks, the power source or Low Power Mode changes, or the Mac heats up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import IOKit.ps
import IOKit.pwr_mgt

final class PowerModule: NativeModule {
	let name = "power"

	/// Assertions this app holds by the caller's id, released on `cancel` or when the process exits.
	private var assertions: [String: IOPMAssertionID] = [:]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "keepAwake":
			guard let key = args.string("id") else { return reply(.invalid("keepAwake needs an id.")) }
			let type: String
			switch args.string("kind") {
			case "display": type = kIOPMAssertionTypePreventUserIdleDisplaySleep
			case "system": type = kIOPMAssertionTypePreventUserIdleSystemSleep
			default: return reply(.invalid("keepAwake needs kind display or system."))
			}
			let reason = args.string("reason") ?? "\(appName) is working"
			var id: IOPMAssertionID = 0
			let status = IOPMAssertionCreateWithName(
				type as CFString,
				IOPMAssertionLevel(kIOPMAssertionLevelOn),
				reason as CFString,
				&id
			)
			guard status == kIOReturnSuccess else {
				return reply(.error(code: "failed", message: "macOS refused the assertion (\(status))."))
			}
			if let previous = assertions.updateValue(id, forKey: key) { IOPMAssertionRelease(previous) }
			reply(.done)
		case "cancel":
			guard let key = args.string("id") else { return reply(.invalid("cancel needs an id.")) }
			if let id = assertions.removeValue(forKey: key) { IOPMAssertionRelease(id) }
			reply(.done)
		case "state":
			reply(.value(Self.state()))
		default:
			reply(.unknown(name, method))
		}
	}

	/// The power source, battery, thermal pressure, idle time and lock state right now.
	static func state() -> [String: Any] {
		var result: [String: Any] = [
			"source": "ac",
			"battery": NSNull(),
			"thermal": thermalName(ProcessInfo.processInfo.thermalState),
			"lowPowerMode": ProcessInfo.processInfo.isLowPowerModeEnabled,
			"idleSeconds": CGEventSource.secondsSinceLastEventType(
				.combinedSessionState,
				eventType: CGEventType(rawValue: UInt32.max) ?? .null
			),
			"locked": screenLocked().map { $0 as Any } ?? NSNull(),
		]
		guard let snapshot = IOPSCopyPowerSourcesInfo()?.takeRetainedValue() else { return result }
		result["source"] = sourceName(providingSource(snapshot))
		let sources = IOPSCopyPowerSourcesList(snapshot)?.takeRetainedValue() as? [CFTypeRef] ?? []
		for source in sources {
			guard let description = IOPSGetPowerSourceDescription(snapshot, source)?.takeUnretainedValue()
				as? [String: Any],
				description[kIOPSTypeKey] as? String == kIOPSInternalBatteryType
			else { continue }
			if let battery = battery(description) { result["battery"] = battery }
			break
		}
		return result
	}

	/// The internal battery's level, charging flag and estimate; `nil` without a capacity reading.
	private static func battery(_ description: [String: Any]) -> [String: Any]? {
		guard let current = description[kIOPSCurrentCapacityKey] as? Double,
			let maximum = description[kIOPSMaxCapacityKey] as? Double, maximum > 0
		else { return nil }
		let charging = description[kIOPSIsChargingKey] as? Bool ?? false
		let minutes = description[charging ? kIOPSTimeToFullChargeKey : kIOPSTimeToEmptyKey] as? Int ?? -1
		return [
			"level": min(1, max(0, current / maximum)),
			"charging": charging,
			"minutesRemaining": minutes > 0 ? minutes as Any : NSNull(),
		]
	}

	/// `ac`, `battery` or `ups` for an IOKit providing source; an unreported source reads as `ac`.
	private static func sourceName(_ source: String?) -> String {
		switch source {
		case kIOPSBatteryPowerValue: return "battery"
		case kIOPMUPSPowerKey: return "ups"
		default: return "ac"
		}
	}

	/// `kIOPSACPowerValue`, `kIOPSBatteryPowerValue` or `kIOPSUPSPowerValue`.
	private static func providingSource(_ snapshot: CFTypeRef) -> String? {
		IOPSGetProvidingPowerSourceType(snapshot)?.takeUnretainedValue() as String?
	}

	/// The login session's lock flag; `nil` when the session dictionary is unavailable.
	private static func screenLocked() -> Bool? {
		guard let session = CGSessionCopyCurrentDictionary() as? [String: Any] else { return nil }
		return session["CGSSessionScreenIsLocked"] as? Bool ?? false
	}

	/// The thermal state's name; a state newer than this host reads as `critical`, so an app
	/// that throttles on pressure keeps throttling.
	static func thermalName(_ state: ProcessInfo.ThermalState) -> String {
		switch state {
		case .nominal: return "nominal"
		case .fair: return "fair"
		case .serious: return "serious"
		case .critical: return "critical"
		@unknown default: return "critical"
		}
	}

	/// The source that powered the Mac at the last change, so a refresh of the same source stays quiet.
	private static var lastSource: String?
	private static var powerSourceLoop: CFRunLoopSource?
	/// Low Power Mode at the last change, so a repeated notification stays quiet.
	private static var lastLowPowerMode = false

	/// Starts the observers behind the `power` event's lock, unlock, battery, ac, ups, thermal
	/// and low-power states.
	static func observe() {
		let distributed = DistributedNotificationCenter.default()
		for (name, state) in [("com.apple.screenIsLocked", "lock"), ("com.apple.screenIsUnlocked", "unlock")] {
			distributed.addObserver(forName: Notification.Name(name), object: nil, queue: .main) { _ in
				MainActor.assumeIsolated { Host.shared.emit("power", ["state": state]) }
			}
		}
		NotificationCenter.default.addObserver(
			forName: ProcessInfo.thermalStateDidChangeNotification,
			object: nil,
			queue: .main
		) { _ in
			MainActor.assumeIsolated {
				let thermal = thermalName(ProcessInfo.processInfo.thermalState)
				Host.shared.emit("power", ["state": "thermal", "thermal": thermal])
			}
		}
		lastLowPowerMode = ProcessInfo.processInfo.isLowPowerModeEnabled
		NotificationCenter.default.addObserver(
			forName: .NSProcessInfoPowerStateDidChange,
			object: nil,
			queue: .main
		) { _ in
			MainActor.assumeIsolated { PowerModule.lowPowerModeChanged() }
		}
		if let snapshot = IOPSCopyPowerSourcesInfo()?.takeRetainedValue() {
			lastSource = providingSource(snapshot)
		}
		guard
			let loop = IOPSNotificationCreateRunLoopSource({ _ in
				MainActor.assumeIsolated { PowerModule.powerSourceChanged() }
			}, nil)?.takeRetainedValue()
		else { return }
		powerSourceLoop = loop
		CFRunLoopAddSource(CFRunLoopGetMain(), loop, .commonModes)
	}

	/// Emits `battery`, `ac` or `ups` when the providing source switches; capacity ticks stay quiet.
	private static func powerSourceChanged() {
		guard let snapshot = IOPSCopyPowerSourcesInfo()?.takeRetainedValue() else { return }
		let source = providingSource(snapshot)
		guard source != lastSource else { return }
		lastSource = source
		Host.shared.emit("power", ["state": sourceName(source)])
	}

	/// Emits `low-power` with the new setting when Low Power Mode turns on or off.
	private static func lowPowerModeChanged() {
		let enabled = ProcessInfo.processInfo.isLowPowerModeEnabled
		guard enabled != lastLowPowerMode else { return }
		lastLowPowerMode = enabled
		Host.shared.emit("power", ["state": "low-power", "lowPowerMode": enabled])
	}
}
