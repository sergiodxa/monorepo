/**
 * The `bluetooth` module: the Bluetooth radio's state and a timed scan for nearby Low
 * Energy devices through Core Bluetooth. The first use asks for permission when the app
 * declared `permissions.bluetooth`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_BLUETOOTH
import CoreBluetooth

final class BluetoothModule: NativeModule {
	let name = "bluetooth"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard Privacy.declared("bluetooth") else { return reply(Privacy.undeclared("bluetooth")) }
		let service = BluetoothService.shared
		switch method {
		case "state":
			service.whenReady { reply(.value($0)) }
		case "scan":
			let services = (args.strings("services") ?? []).map { CBUUID(string: $0) }
			service.scan(seconds: min(60, max(1, args.number("seconds") ?? 5)), services: services, reply)
		default:
			reply(.unknown(name, method))
		}
	}
}

/// The one central manager, created on first use because creating it is what prompts.
@MainActor
final class BluetoothService: NSObject, CBCentralManagerDelegate {
	static let shared = BluetoothService()

	private var central: CBCentralManager?
	private var stateWaiters: [(String) -> Void] = []
	private var found: [UUID: [String: Any]] = [:]
	private var scanning = false

	nonisolated static func status() -> String {
		switch CBManager.authorization {
		case .allowedAlways: return "granted"
		case .denied: return "denied"
		case .restricted: return "restricted"
		case .notDetermined: return "not-determined"
		@unknown default: return "denied"
		}
	}

	/// Prompts when undecided by starting the manager, and answers the permission once
	/// Core Bluetooth reports a state.
	func authorize(_ done: @escaping (String) -> Void) {
		whenReady { _ in done(Self.status()) }
	}

	/// Answers the radio's state, `on`, `off`, `unauthorized`, `unsupported` or `resetting`,
	/// once the manager has one.
	func whenReady(_ done: @escaping (String) -> Void) {
		if let central, central.state != .unknown { return done(Self.state(central.state)) }
		stateWaiters.append(done)
		if central == nil { central = CBCentralManager(delegate: self, queue: .main) }
	}

	/// Scans for `seconds` and answers every device seen, strongest signal first.
	func scan(seconds: Double, services: [CBUUID], _ reply: @escaping (NativeReply) -> Void) {
		guard !scanning else {
			return reply(.error(code: "busy", message: "A scan is already running."))
		}
		whenReady { [self] state in
			guard state == "on", let central else {
				let code = state == "unauthorized" ? "denied" : state
				return reply(.error(code: code, message: "Bluetooth is \(state)."))
			}
			scanning = true
			found = [:]
			central.scanForPeripherals(withServices: services.isEmpty ? nil : services)
			DispatchQueue.main.asyncAfter(deadline: .now() + seconds) { [self] in
				central.stopScan()
				scanning = false
				let devices = found.values.sorted {
					($0["rssi"] as? Int ?? -999) > ($1["rssi"] as? Int ?? -999)
				}
				reply(.value(devices))
			}
		}
	}

	nonisolated static func state(_ state: CBManagerState) -> String {
		switch state {
		case .poweredOn: return "on"
		case .poweredOff: return "off"
		case .unauthorized: return "unauthorized"
		case .unsupported: return "unsupported"
		case .resetting: return "resetting"
		default: return "unknown"
		}
	}

	nonisolated func centralManagerDidUpdateState(_ central: CBCentralManager) {
		let state = Self.state(central.state)
		MainActor.assumeIsolated {
			guard state != "unknown" else { return }
			let waiters = stateWaiters
			stateWaiters = []
			for waiter in waiters { waiter(state) }
		}
	}

	nonisolated func centralManager(
		_ central: CBCentralManager,
		didDiscover peripheral: CBPeripheral,
		advertisementData: [String: Any],
		rssi RSSI: NSNumber
	) {
		let id = peripheral.identifier
		let name = peripheral.name ?? advertisementData[CBAdvertisementDataLocalNameKey] as? String
		let rssi = RSSI.intValue
		MainActor.assumeIsolated {
			found[id] = ["id": id.uuidString, "name": name ?? NSNull(), "rssi": rssi]
		}
	}
}
#else
/// Answers `undeclared` for every call, since the config declares no `permissions.bluetooth`
/// and the app links no framework for it.
final class BluetoothModule: NativeModule {
	let name = "bluetooth"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		reply(Privacy.undeclared("bluetooth"))
	}
}
#endif
