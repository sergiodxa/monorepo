/**
 * The `bluetooth` module: the radio's state, a timed scan for nearby Low Energy devices, and
 * connections that read, write and subscribe to GATT characteristics through Core Bluetooth.
 * Every call needs a permission the app asked for with `permissions.request("bluetooth")`.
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
			service.radio(reply)
		case "scan":
			guard let services = BluetoothService.uuids(args.strings("services") ?? []) else {
				return reply(.invalid("A service is not a Bluetooth UUID."))
			}
			let seconds = min(60, max(1, (args.number("duration") ?? 5000) / 1000))
			service.scan(args, seconds: seconds, services: services, reply)
		case "connect":
			guard let id = args.string("peripheral").flatMap(UUID.init(uuidString:)) else {
				return reply(.invalid("connect needs the id of a device from scan."))
			}
			service.connect(args, id: id, seconds: max(0, (args.number("timeout") ?? 15000) / 1000), reply)
		case "disconnect":
			if let id = args.string("peripheral").flatMap(UUID.init(uuidString:)) { service.disconnect(id) }
			reply(.done)
		case "services", "read", "write", "subscribe", "rssi":
			guard let link = args.string("peripheral").flatMap(UUID.init(uuidString:)).flatMap(service.link) else {
				return reply(.error(code: "closed", message: "The device is not connected."))
			}
			link.call(method, args, reply)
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
	/// Devices heard in a scan or connected, kept so `connect` finds them by id.
	private var peripherals: [UUID: CBPeripheral] = [:]
	private var connecting: [UUID: (NativeReply) -> Void] = [:]
	private var links: [UUID: BluetoothLink] = [:]

	/// The app's Bluetooth permission in the web's words: `granted`, `denied`, `restricted` or `prompt`.
	nonisolated static func status() -> String {
		switch CBManager.authorization {
		case .allowedAlways: return "granted"
		case .denied: return "denied"
		case .restricted: return "restricted"
		case .notDetermined: return "prompt"
		@unknown default: return "denied"
		}
	}

	/// Prompts when undecided by starting the manager, and answers the permission once
	/// Core Bluetooth reports a state.
	func authorize(_ done: @escaping (String) -> Void) {
		whenReady { _ in done(Self.status()) }
	}

	/// Answers the radio's state without asking.
	func radio(_ reply: @escaping (NativeReply) -> Void) {
		granted(reply) { [self] in
			whenReady { state in reply(state == "unauthorized" ? Self.refused() : .value(state)) }
		}
	}

	/// Runs `work` once the user allowed Bluetooth. Every call but `authorize` goes through it,
	/// since starting the manager is what asks: `prompt` while the user has not decided, so the
	/// app asks through `permissions.request`, and `denied` once refused.
	private func granted(_ reply: @escaping (NativeReply) -> Void, _ work: () -> Void) {
		switch CBManager.authorization {
		case .allowedAlways:
			work()
		case .notDetermined:
			reply(.error(code: "prompt", message: "Ask for Bluetooth with permissions.request(\"bluetooth\") first."))
		default:
			reply(Self.refused())
		}
	}

	/// The failure for a refused or restricted permission.
	nonisolated static func refused() -> NativeReply {
		CBManager.authorization == .restricted
			? .error(code: "denied", message: "A device policy keeps the app from using Bluetooth.")
			: .error(code: "denied", message: "The user has not let the app use Bluetooth.")
	}

	/// The radio's state, `on`, `off`, `unauthorized`, `unsupported` or `resetting`, once the
	/// manager has one.
	private func whenReady(_ done: @escaping (String) -> Void) {
		if let central, central.state != .unknown { return done(Self.state(central.state)) }
		stateWaiters.append(done)
		if central == nil { central = CBCentralManager(delegate: self, queue: .main) }
	}

	/// Runs `work` once the user allowed Bluetooth and the radio is on, else replies `prompt`,
	/// `denied`, `off`, `unsupported` or `resetting`.
	private func poweredOn(_ reply: @escaping (NativeReply) -> Void, _ work: @escaping (CBCentralManager) -> Void) {
		granted(reply) { [self] in
			whenReady { [self] state in
				guard state == "on", let central else {
					return reply(state == "unauthorized" ? Self.refused() : .error(code: state, message: "Bluetooth is \(state)."))
				}
				work(central)
			}
		}
	}

	/// Scans for `seconds` and answers every device heard, strongest signal first. The `busy`
	/// claim happens before the radio is ready, so two early scans never share one result set.
	func scan(_ args: NativeArgs, seconds: Double, services: [CBUUID], _ reply: @escaping (NativeReply) -> Void) {
		guard !scanning else {
			return reply(.error(code: "busy", message: "A scan is already running."))
		}
		scanning = true
		var ended = false
		NativeCancellation.track(args) { [self] in
			guard !ended else { return }
			ended = true
			finishScan()
			reply(.aborted("The scan was aborted."))
		}
		let fail: (NativeReply) -> Void = { [self] failure in
			guard !ended else { return }
			ended = true
			scanning = false
			reply(failure)
		}
		poweredOn(fail) { [self] central in
			guard !ended else { return }
			found = [:]
			central.scanForPeripherals(withServices: services.isEmpty ? nil : services)
			DispatchQueue.main.asyncAfter(deadline: .now() + seconds) { [self] in
				guard !ended else { return }
				ended = true
				finishScan()
				reply(.value(Self.sorted(Array(found.values))))
			}
		}
	}

	private func finishScan() {
		central?.stopScan()
		scanning = false
	}

	/// Devices by signal strength, nearest first, and those without a reading last.
	nonisolated static func sorted(_ devices: [[String: Any]]) -> [[String: Any]] {
		devices.sorted { ($0["rssi"] as? Int ?? Int.min) > ($1["rssi"] as? Int ?? Int.min) }
	}

	/// Connects to `id` within `seconds`, answering its name; a connected device answers at once.
	func connect(_ args: NativeArgs, id: UUID, seconds: Double, _ reply: @escaping (NativeReply) -> Void) {
		poweredOn(reply) { [self] central in
			if let link = links[id] { return reply(.value(link.summary)) }
			guard connecting[id] == nil else {
				return reply(.error(code: "busy", message: "The device is already connecting."))
			}
			guard let peripheral = peripherals[id] ?? central.retrievePeripherals(withIdentifiers: [id]).first else {
				return reply(.error(code: "not-found", message: "No Bluetooth device has the id \(id.uuidString)."))
			}
			peripherals[id] = peripheral
			let timer = DispatchWorkItem { [self] in
				guard connecting.removeValue(forKey: id) != nil else { return }
				central.cancelPeripheralConnection(peripheral)
				reply(.error(code: "timeout", message: "The device did not connect in time."))
			}
			connecting[id] = { result in
				timer.cancel()
				reply(result)
			}
			NativeCancellation.track(args) { [self] in
				guard connecting.removeValue(forKey: id) != nil else { return }
				timer.cancel()
				central.cancelPeripheralConnection(peripheral)
				reply(.aborted("The connection was aborted."))
			}
			central.connect(peripheral)
			DispatchQueue.main.asyncAfter(deadline: .now() + seconds, execute: timer)
		}
	}

	func disconnect(_ id: UUID) {
		guard let central, let peripheral = peripherals[id], links[id] != nil || connecting[id] != nil else { return }
		central.cancelPeripheralConnection(peripheral)
	}

	func link(_ id: UUID) -> BluetoothLink? { links[id] }

	/// The CBUUIDs of `texts`, or `nil` when one is malformed, which `CBUUID(string:)` would
	/// raise an exception for and end the app.
	nonisolated static func uuids(_ texts: [String]) -> [CBUUID]? {
		var uuids: [CBUUID] = []
		for text in texts {
			guard let uuid = uuid(text) else { return nil }
			uuids.append(uuid)
		}
		return uuids
	}

	/// A 16-bit or 32-bit short UUID in hex, or a full UUID; `nil` for anything else.
	nonisolated static func uuid(_ text: String) -> CBUUID? {
		let short = (text.count == 4 || text.count == 8) && text.allSatisfy(\.isHexDigit)
		return short || UUID(uuidString: text) != nil ? CBUUID(string: text) : nil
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

	/// A device's advertisement as the TypeScript `BluetoothDevice`; an RSSI of 127 is Core
	/// Bluetooth's "no reading" and becomes `null`.
	nonisolated static func device(_ id: UUID, _ name: String?, _ advertisement: [String: Any], _ rssi: Int) -> [String: Any] {
		let local = advertisement[CBAdvertisementDataLocalNameKey] as? String
		let services = (advertisement[CBAdvertisementDataServiceUUIDsKey] as? [CBUUID] ?? []).map(\.uuidString)
		let manufacturer = advertisement[CBAdvertisementDataManufacturerDataKey] as? Data
		let power = advertisement[CBAdvertisementDataTxPowerLevelKey] as? NSNumber
		let connectable = advertisement[CBAdvertisementDataIsConnectable] as? NSNumber
		return [
			"id": id.uuidString,
			"name": (name ?? local).map { $0 as Any } ?? NSNull(),
			"rssi": rssi == 127 ? NSNull() : rssi,
			"services": services,
			"manufacturerData": manufacturer?.base64EncodedString() ?? NSNull(),
			"txPower": power?.intValue ?? NSNull(),
			"connectable": connectable?.boolValue ?? false,
		]
	}

	/// `next` over `previous`, keeping what only the other packet carried: a device's
	/// advertisement and scan response arrive apart, each with part of its record.
	nonisolated static func merge(_ previous: [String: Any]?, _ next: [String: Any]) -> [String: Any] {
		guard let previous else { return next }
		var merged = next
		for (key, value) in previous where next[key] is NSNull { merged[key] = value }
		let services = (previous["services"] as? [String] ?? []) + (next["services"] as? [String] ?? [])
		merged["services"] = Array(NSOrderedSet(array: services)) as? [String] ?? services
		if previous["connectable"] as? Bool == true { merged["connectable"] = true }
		return merged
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
		let device = Self.device(id, peripheral.name, advertisementData, RSSI.intValue)
		MainActor.assumeIsolated {
			guard scanning else { return }
			peripherals[id] = peripheral
			found[id] = Self.merge(found[id], device)
		}
	}

	nonisolated func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
		let id = peripheral.identifier
		MainActor.assumeIsolated {
			let link = BluetoothLink(peripheral)
			links[id] = link
			connecting.removeValue(forKey: id)?(.value(link.summary))
		}
	}

	nonisolated func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) {
		let id = peripheral.identifier
		let message = error?.localizedDescription ?? "The device did not connect."
		MainActor.assumeIsolated {
			connecting.removeValue(forKey: id)?(.error(code: "failed", message: message))
		}
	}

	nonisolated func centralManager(_ central: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: Error?) {
		let id = peripheral.identifier
		let failed = error != nil
		MainActor.assumeIsolated {
			connecting.removeValue(forKey: id)?(.error(code: "failed", message: "The device disconnected."))
			guard let link = links.removeValue(forKey: id) else { return }
			link.close()
			Host.shared.emit("bluetooth-disconnect", ["peripheral": id.uuidString, "error": failed ? "failed" : NSNull()])
		}
	}
}

/// One connected device: discovers its services and runs reads, writes, subscriptions and RSSI
/// reads, answering each from the peripheral's delegate callbacks.
@MainActor
final class BluetoothLink: NSObject, CBPeripheralDelegate {
	private let peripheral: CBPeripheral
	private var discovering: [() -> Void] = []
	private var discoveryError: String?
	private var pendingServices = 0
	private var reads: [ObjectIdentifier: [(NativeReply) -> Void]] = [:]
	private var writes: [ObjectIdentifier: [(NativeReply) -> Void]] = [:]
	private var notifying: [ObjectIdentifier: [(NativeReply) -> Void]] = [:]
	/// The subscription ids reading each characteristic; the last to leave turns notifications off.
	private var subscribers: [ObjectIdentifier: Set<String>] = [:]
	private var rssiWaiters: [(NativeReply) -> Void] = []

	init(_ peripheral: CBPeripheral) {
		self.peripheral = peripheral
		super.init()
		peripheral.delegate = self
	}

	var summary: [String: Any] { ["name": peripheral.name ?? NSNull()] }

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		NativeCancellation.track(args, ongoing: method == "subscribe") { [self] in
			if method == "subscribe", let subscription = args.string("subscription") { unsubscribe(subscription) }
			reply(.aborted("The \(method) was aborted."))
		}
		switch method {
		case "services":
			discover { [self] error in reply(error.map { .error(code: "failed", message: $0) } ?? .value(services)) }
		case "rssi":
			rssiWaiters.append(reply)
			if rssiWaiters.count == 1 { peripheral.readRSSI() }
		case "read":
			resolve(args, reply) { [self] characteristic in
				guard characteristic.properties.contains(.read) else {
					return reply(.error(code: "unsupported", message: "The characteristic cannot be read."))
				}
				let key = ObjectIdentifier(characteristic)
				reads[key, default: []].append(reply)
				if reads[key]?.count == 1 { peripheral.readValue(for: characteristic) }
			}
		case "write":
			resolve(args, reply) { [self] characteristic in write(characteristic, args, reply) }
		case "subscribe":
			resolve(args, reply) { [self] characteristic in subscribe(characteristic, args, reply) }
		default:
			reply(.unknown("bluetooth", method))
		}
	}

	/// Every discovered service with its characteristics, as the TypeScript `Service`.
	private var services: [[String: Any]] {
		(peripheral.services ?? []).map { service in
			[
				"uuid": service.uuid.uuidString,
				"characteristics": (service.characteristics ?? []).map { characteristic in
					["uuid": characteristic.uuid.uuidString, "properties": Self.properties(characteristic.properties)]
				},
			]
		}
	}

	nonisolated static func properties(_ properties: CBCharacteristicProperties) -> [String] {
		let names: [(CBCharacteristicProperties, String)] = [
			(.read, "read"), (.write, "write"), (.writeWithoutResponse, "writeWithoutResponse"),
			(.notify, "notify"), (.indicate, "indicate"), (.broadcast, "broadcast"),
		]
		return names.filter { properties.contains($0.0) }.map(\.1)
	}

	/// Discovers every service and its characteristics, then calls `done` with an error message
	/// or `nil`; calls made while a discovery runs wait for that one.
	private func discover(_ done: @escaping (String?) -> Void) {
		discovering.append { [self] in done(discoveryError) }
		guard discovering.count == 1 else { return }
		discoveryError = nil
		peripheral.discoverServices(nil)
	}

	private func finishDiscovery(_ error: String?) {
		discoveryError = error
		let waiters = discovering
		discovering = []
		for waiter in waiters { waiter() }
	}

	/// Finds the characteristic `args` names, discovering services first when it is not known yet.
	private func resolve(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void, _ work: @escaping (CBCharacteristic) -> Void) {
		guard let service = args.string("service").flatMap(BluetoothService.uuid),
			let characteristic = args.string("characteristic").flatMap(BluetoothService.uuid)
		else { return reply(.invalid("A service or characteristic is not a Bluetooth UUID.")) }
		if let found = find(service, characteristic) { return work(found) }
		discover { [self] error in
			if let error { return reply(.error(code: "failed", message: error)) }
			guard let found = find(service, characteristic) else {
				return reply(.error(code: "not-found", message: "The device has no characteristic \(characteristic.uuidString) in service \(service.uuidString)."))
			}
			work(found)
		}
	}

	private func find(_ service: CBUUID, _ characteristic: CBUUID) -> CBCharacteristic? {
		peripheral.services?.first { $0.uuid == service }?.characteristics?.first { $0.uuid == characteristic }
	}

	private func write(_ characteristic: CBCharacteristic, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let value = args.data("value") else { return reply(.invalid("write needs a value.")) }
		let properties = characteristic.properties
		let response = args.bool("response") ?? properties.contains(.write)
		guard properties.contains(response ? .write : .writeWithoutResponse) else {
			return reply(.error(code: "unsupported", message: response
				? "The characteristic takes writes only without a response."
				: "The characteristic takes writes only with a response."))
		}
		let type: CBCharacteristicWriteType = response ? .withResponse : .withoutResponse
		let limit = peripheral.maximumWriteValueLength(for: type)
		guard value.count <= limit else {
			return reply(.invalid("The value is \(value.count) bytes; the device takes at most \(limit)."))
		}
		if response { writes[ObjectIdentifier(characteristic), default: []].append(reply) }
		peripheral.writeValue(value, for: characteristic, type: type)
		if !response { reply(.done) }
	}

	private func subscribe(_ characteristic: CBCharacteristic, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let subscription = args.string("subscription") else { return reply(.invalid("subscribe needs an id.")) }
		guard !characteristic.properties.isDisjoint(with: [.notify, .indicate]) else {
			return reply(.error(code: "unsupported", message: "The characteristic sends no notifications."))
		}
		let key = ObjectIdentifier(characteristic)
		subscribers[key, default: []].insert(subscription)
		if characteristic.isNotifying { return reply(.done) }
		notifying[key, default: []].append(reply)
		if notifying[key]?.count == 1 { peripheral.setNotifyValue(true, for: characteristic) }
	}

	/// Drops `subscription`, turning notifications off once no subscription reads the characteristic.
	private func unsubscribe(_ subscription: String) {
		for (key, ids) in subscribers where ids.contains(subscription) {
			subscribers[key]?.remove(subscription)
			guard subscribers[key]?.isEmpty == true else { continue }
			subscribers[key] = nil
			let characteristic = peripheral.services?.lazy.compactMap(\.characteristics).joined()
				.first { ObjectIdentifier($0) == key }
			if let characteristic { peripheral.setNotifyValue(false, for: characteristic) }
		}
	}

	/// Fails every waiting call with `closed` once the device disconnects.
	func close() {
		let closed = NativeReply.error(code: "closed", message: "The device disconnected.")
		discoveryError = "The device disconnected."
		finishDiscovery(discoveryError)
		for reply in reads.values.joined() { reply(closed) }
		for reply in writes.values.joined() { reply(closed) }
		for reply in notifying.values.joined() { reply(closed) }
		for reply in rssiWaiters { reply(closed) }
		reads = [:]
		writes = [:]
		notifying = [:]
		subscribers = [:]
		rssiWaiters = []
	}

	nonisolated func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
		let message = error?.localizedDescription
		MainActor.assumeIsolated {
			let services = peripheral.services ?? []
			if message != nil || services.isEmpty { return finishDiscovery(message) }
			pendingServices = services.count
			for service in services { peripheral.discoverCharacteristics(nil, for: service) }
		}
	}

	nonisolated func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
		let message = error?.localizedDescription
		MainActor.assumeIsolated {
			if let message { discoveryError = message }
			pendingServices -= 1
			if pendingServices <= 0 { finishDiscovery(discoveryError) }
		}
	}

	nonisolated func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
		let key = ObjectIdentifier(characteristic)
		let value = characteristic.value ?? Data()
		let message = error?.localizedDescription
		MainActor.assumeIsolated {
			let reply: NativeReply = message.map { .error(code: "failed", message: $0) } ?? .bytes(value)
			for waiter in reads.removeValue(forKey: key) ?? [] { waiter(reply) }
			guard message == nil else { return }
			for subscription in subscribers[key] ?? [] {
				Host.shared.emit("bluetooth-value", ["subscription": subscription, "value": value.base64EncodedString()])
			}
		}
	}

	nonisolated func peripheral(_ peripheral: CBPeripheral, didWriteValueFor characteristic: CBCharacteristic, error: Error?) {
		let key = ObjectIdentifier(characteristic)
		let message = error?.localizedDescription
		MainActor.assumeIsolated {
			let reply: NativeReply = message.map { .error(code: "failed", message: $0) } ?? .done
			for waiter in writes.removeValue(forKey: key) ?? [] { waiter(reply) }
		}
	}

	nonisolated func peripheral(_ peripheral: CBPeripheral, didUpdateNotificationStateFor characteristic: CBCharacteristic, error: Error?) {
		let key = ObjectIdentifier(characteristic)
		let message = error?.localizedDescription
		MainActor.assumeIsolated {
			let waiters = notifying.removeValue(forKey: key) ?? []
			if message != nil { subscribers[key] = nil }
			let reply: NativeReply = message.map { .error(code: "failed", message: $0) } ?? .done
			for waiter in waiters { waiter(reply) }
		}
	}

	nonisolated func peripheral(_ peripheral: CBPeripheral, didReadRSSI RSSI: NSNumber, error: Error?) {
		let rssi = RSSI.intValue
		let message = error?.localizedDescription
		MainActor.assumeIsolated {
			let waiters = rssiWaiters
			rssiWaiters = []
			let reply: NativeReply = message.map { .error(code: "failed", message: $0) } ?? .value(rssi)
			for waiter in waiters { waiter(reply) }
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
