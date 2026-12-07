/**
 * The `env` and `os` modules: the app's environment variables, read-only, and the Mac
 * it runs on with the names `node:os` uses: kernel and macOS versions, architecture,
 * model, host names, processors, memory, load, uptime, home and temporary folders, user.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import SystemConfiguration

final class EnvModule: NativeModule {
	let name = "env"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "all":
			reply(.value(ProcessInfo.processInfo.environment))
		default:
			reply(.unknown(name, method))
		}
	}
}

final class OSModule: NativeModule {
	let name = "os"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "info": reply(.value(Self.info()))
		case "hostname": reply(.value(Self.hostname()))
		case "computerName":
			reply(.value(SCDynamicStoreCopyComputerName(nil, nil) as String? ?? Self.hostname()))
		case "cpus": reply(.value(Self.cpus()))
		case "freemem": reply(.value(Self.freemem()))
		case "uptime": reply(.value(ProcessInfo.processInfo.systemUptime))
		case "loadavg": reply(.value(Self.loadavg()))
		default: reply(.unknown(name, method))
		}
	}

	/// The facts fixed for the app's life, which the TypeScript side reads once.
	private static func info() -> [String: Any] {
		let process = ProcessInfo.processInfo
		let os = process.operatingSystemVersion
		let system = uname()
		return [
			"release": system.release,
			"version": system.version,
			"macosVersion": "\(os.majorVersion).\(os.minorVersion).\(os.patchVersion)",
			"machine": system.machine,
			"model": sysctl("hw.model") ?? "",
			"availableParallelism": process.activeProcessorCount,
			"totalmem": process.physicalMemory,
			"homedir": NSHomeDirectory(),
			"tmpdir": URL(fileURLWithPath: NSTemporaryDirectory()).path,
			"userInfo": userInfo(),
		]
	}

	/// The kernel's release, build line and machine type, as `uname` reports them.
	private static func uname() -> (release: String, version: String, machine: String) {
		var name = utsname()
		guard Darwin.uname(&name) == 0 else { return ("", "", "") }
		func string<T>(_ field: T) -> String {
			withUnsafeBytes(of: field) { String(decoding: $0.prefix { $0 != 0 }, as: UTF8.self) }
		}
		return (string(name.release), string(name.version), string(name.machine))
	}

	/// The user from the password database, whose home stays the real one when sandboxed.
	private static func userInfo() -> [String: Any] {
		let uid = getuid()
		let gid = getgid()
		guard let entry = getpwuid(uid) else {
			return ["username": NSUserName(), "uid": uid, "gid": gid, "shell": "", "homedir": ""]
		}
		return [
			"username": String(cString: entry.pointee.pw_name),
			"uid": uid,
			"gid": gid,
			"shell": String(cString: entry.pointee.pw_shell),
			"homedir": String(cString: entry.pointee.pw_dir),
		]
	}

	/// The host name `gethostname` reports, which reads no network.
	private static func hostname() -> String {
		var buffer = [CChar](repeating: 0, count: 256)
		guard gethostname(&buffer, buffer.count) == 0 else { return "" }
		return String(cString: buffer)
	}

	/// A string `sysctl` value, or `nil` when the kernel has no such key.
	private static func sysctl(_ key: String) -> String? {
		var size = 0
		guard sysctlbyname(key, nil, &size, nil, 0) == 0, size > 0 else { return nil }
		var buffer = [CChar](repeating: 0, count: size)
		guard sysctlbyname(key, &buffer, &size, nil, 0) == 0 else { return nil }
		return String(cString: buffer)
	}

	/// A 64-bit integer `sysctl` value, `0` when the kernel has no such key.
	private static func sysctlInt(_ key: String) -> Int64 {
		var value: Int64 = 0
		var size = MemoryLayout<Int64>.size
		guard sysctlbyname(key, &value, &size, nil, 0) == 0 else { return 0 }
		return value
	}

	/// Each logical processor with its model, speed in MHz, and milliseconds per mode.
	private static func cpus() -> [[String: Any]] {
		let model = sysctl("machdep.cpu.brand_string") ?? ""
		let speed = sysctlInt("hw.cpufrequency") / 1_000_000
		let tick = 1000 / Int64(max(sysconf(_SC_CLK_TCK), 1))
		var count: natural_t = 0
		var info: processor_info_array_t?
		var infoCount: mach_msg_type_number_t = 0
		guard
			host_processor_info(
				mach_host_self(), PROCESSOR_CPU_LOAD_INFO, &count, &info, &infoCount) == KERN_SUCCESS,
			let info
		else { return [] }
		defer {
			vm_deallocate(
				mach_task_self_, vm_address_t(bitPattern: info),
				vm_size_t(Int(infoCount) * MemoryLayout<integer_t>.stride))
		}
		let states = Int(CPU_STATE_MAX)
		return (0..<Int(count)).map { cpu in
			func time(_ state: Int32) -> Int64 { Int64(UInt32(bitPattern: info[cpu * states + Int(state)])) * tick }
			return [
				"model": model,
				"speed": speed,
				"times": [
					"user": time(CPU_STATE_USER), "nice": time(CPU_STATE_NICE),
					"sys": time(CPU_STATE_SYSTEM), "idle": time(CPU_STATE_IDLE), "irq": 0,
				],
			]
		}
	}

	/// Bytes macOS can hand out now: unused pages plus inactive and purgeable ones.
	private static func freemem() -> UInt64 {
		var stats = vm_statistics64()
		var count = mach_msg_type_number_t(
			MemoryLayout<vm_statistics64_data_t>.size / MemoryLayout<integer_t>.size)
		let status = withUnsafeMutablePointer(to: &stats) {
			$0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) {
				host_statistics64(mach_host_self(), HOST_VM_INFO64, $0, &count)
			}
		}
		guard status == KERN_SUCCESS else { return 0 }
		let pages = UInt64(stats.free_count) + UInt64(stats.inactive_count) + UInt64(stats.purgeable_count)
		return pages * UInt64(getpagesize())
	}

	/// The 1, 5 and 15 minute load averages, zeros when the kernel answers none.
	private static func loadavg() -> [Double] {
		var loads = [Double](repeating: 0, count: 3)
		guard getloadavg(&loads, 3) == 3 else { return [0, 0, 0] }
		return loads
	}
}
