/**
 * The `env` and `os` modules: the app's environment variables, read-only, and the Mac
 * it runs on (macOS version, architecture, host name, processors, memory, uptime, locale,
 * time zone, home and temporary folders, user), the facts a Node server reads from `os`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa

final class EnvModule: NativeModule {
	let name = "env"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let environment = ProcessInfo.processInfo.environment
		switch method {
		case "get":
			guard let key = args.string("name"), !key.isEmpty else {
				return reply(.invalid("get needs a variable name."))
			}
			reply(.value(environment[key] ?? NSNull()))
		case "all":
			reply(.value(environment))
		default:
			reply(.unknown(name, method))
		}
	}
}

final class OSModule: NativeModule {
	let name = "os"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard method == "info" else { return reply(.unknown(name, method)) }
		let info = ProcessInfo.processInfo
		let version = info.operatingSystemVersion
		#if arch(arm64)
			let arch = "arm64"
		#else
			let arch = "x86_64"
		#endif
		reply(
			.value([
				"platform": "darwin",
				"version": "\(version.majorVersion).\(version.minorVersion).\(version.patchVersion)",
				"arch": arch,
				"hostname": Self.hostname(),
				"cpus": info.activeProcessorCount,
				"cpuModel": Self.sysctl("machdep.cpu.brand_string") ?? "",
				"memory": Self.memory(total: info.physicalMemory),
				"uptime": info.systemUptime,
				"locale": Locale.current.identifier(.bcp47),
				"timeZone": TimeZone.current.identifier,
				"homeDir": NSHomeDirectory(),
				"tempDir": URL(fileURLWithPath: NSTemporaryDirectory()).path,
				"userName": NSUserName(),
				"sandboxed": ProcessModule.sandboxed,
			]))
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

	/// Bytes of memory: installed, unused, and available (unused plus what macOS can reclaim).
	private static func memory(total: UInt64) -> [String: Any] {
		var stats = vm_statistics64()
		var count = mach_msg_type_number_t(
			MemoryLayout<vm_statistics64_data_t>.size / MemoryLayout<integer_t>.size)
		let status = withUnsafeMutablePointer(to: &stats) {
			$0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) {
				host_statistics64(mach_host_self(), HOST_VM_INFO64, $0, &count)
			}
		}
		let page = UInt64(getpagesize())
		guard status == KERN_SUCCESS else { return ["total": total, "free": 0, "available": 0] }
		let free = UInt64(stats.free_count) * page
		let reclaimable = UInt64(stats.inactive_count + stats.purgeable_count) * page
		return ["total": total, "free": free, "available": free + reclaimable]
	}
}
