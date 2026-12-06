/**
 * The `updates` module: reads the JSON feed the config's `updateFeed` names, and
 * installs a newer build only after its SHA-256 and code signature check out and its
 * signer is the running app's team, replacing the bundle in place and relaunching.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import CryptoKit
import Security

/// What the update feed publishes about the latest build.
struct UpdateFeed: Decodable {
	let version: String
	let notes: String?
	let url: String
	let sha256: String
	let minimumSystemVersion: String?
}

/// Why an update stopped, as the stable code TypeScript branches on.
struct UpdateFailure: Error {
	let code: String
	let message: String
}

final class UpdatesModule: NativeModule {
	let name = "updates"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "check":
			Self.latest { outcome in
				switch outcome {
				case .success(let feed): reply(.value(Self.describe(feed)))
				case .failure(let failure): reply(.error(code: failure.code, message: failure.message))
				}
			}
		case "install":
			Self.latest { outcome in
				switch outcome {
				case .success(let feed):
					guard let feed, Self.isAvailable(feed) else {
						return reply(.error(code: "no-update", message: "This is the latest version."))
					}
					Self.install(feed, reply)
				case .failure(let failure):
					reply(.error(code: failure.code, message: failure.message))
				}
			}
		default:
			reply(.unknown(name, method))
		}
	}

	/// The running build's `CFBundleShortVersionString`, the version the feed is compared with.
	nonisolated static var currentVersion: String {
		Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "0"
	}

	/// Downloads and decodes the feed; `nil` stands for a feed with nothing newer.
	nonisolated static func latest(_ done: @escaping (Result<UpdateFeed?, UpdateFailure>) -> Void) {
		guard let address = appConfig?.updateFeed, let url = URL(string: address) else {
			return done(.failure(UpdateFailure(code: "no-feed", message: "The app declares no update feed.")))
		}
		var request = URLRequest(url: url)
		request.cachePolicy = .reloadIgnoringLocalCacheData
		URLSession.shared.dataTask(with: request) { data, response, error in
			let status = (response as? HTTPURLResponse)?.statusCode ?? 200
			guard let data, error == nil, (200..<300).contains(status) else {
				let reason = error?.localizedDescription ?? "The feed answered \(status)."
				return done(.failure(UpdateFailure(code: "failed", message: reason)))
			}
			do {
				done(.success(try JSONDecoder().decode(UpdateFeed.self, from: data)))
			} catch {
				done(.failure(UpdateFailure(code: "failed", message: "The feed is not valid: \(error)")))
			}
		}.resume()
	}

	/// Whether `feed` is newer than this build and runs on this macOS.
	nonisolated static func isAvailable(_ feed: UpdateFeed) -> Bool {
		guard compareVersions(feed.version, currentVersion) > 0 else { return false }
		guard let minimum = feed.minimumSystemVersion else { return true }
		let os = ProcessInfo.processInfo.operatingSystemVersion
		return compareVersions("\(os.majorVersion).\(os.minorVersion).\(os.patchVersion)", minimum) >= 0
	}

	nonisolated static func describe(_ feed: UpdateFeed?) -> [String: Any] {
		guard let feed, isAvailable(feed) else { return ["available": false] }
		var result: [String: Any] = [
			"available": true,
			"version": feed.version,
			"url": feed.url,
			"sha256": feed.sha256.lowercased(),
		]
		if let notes = feed.notes { result["notes"] = notes }
		return result
	}

	/// Compares dotted versions part by part, a missing part counting as 0 and each
	/// part read by its leading digits, so `1.10` is newer than `1.9` and `2` equals `2.0`.
	nonisolated static func compareVersions(_ left: String, _ right: String) -> Int {
		let parts = { (version: String) -> [Int] in
			version.split(separator: ".").map { Int($0.prefix { $0.isNumber }) ?? 0 }
		}
		let a = parts(left)
		let b = parts(right)
		for index in 0..<max(a.count, b.count) {
			let x = index < a.count ? a[index] : 0
			let y = index < b.count ? b[index] : 0
			if x != y { return x < y ? -1 : 1 }
		}
		return 0
	}

	/// Downloads, verifies and swaps in the new bundle, then relaunches into it.
	nonisolated static func install(_ feed: UpdateFeed, _ reply: @escaping (NativeReply) -> Void) {
		guard let url = URL(string: feed.url) else {
			return reply(.error(code: "failed", message: "The feed's url is not valid."))
		}
		URLSession.shared.downloadTask(with: url) { file, response, error in
			let status = (response as? HTTPURLResponse)?.statusCode ?? 200
			guard let file, error == nil, (200..<300).contains(status) else {
				let reason = error?.localizedDescription ?? "The download answered \(status)."
				return reply(.error(code: "failed", message: reason))
			}
			do {
				let bundle = try prepare(file, sha256: feed.sha256)
				try replaceRunningBundle(with: bundle)
			} catch let failure as UpdateFailure {
				return reply(.error(code: failure.code, message: failure.message))
			} catch {
				return reply(.error(code: "failed", message: error.localizedDescription))
			}
			Log.write("update installed \(feed.version); relaunching")
			relaunch(reply)
		}.resume()
	}

	/// Checks the archive's digest, unpacks it and answers the verified `.app` inside.
	nonisolated static func prepare(_ archive: URL, sha256 expected: String) throws -> URL {
		guard try digest(of: archive) == expected.lowercased() else {
			throw UpdateFailure(code: "checksum", message: "The download does not match the feed's sha256.")
		}
		let folder = FileManager.default.temporaryDirectory
			.appendingPathComponent("update-\(ProcessInfo.processInfo.globallyUniqueString)")
		try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
		let ditto = Process()
		ditto.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
		ditto.arguments = ["-x", "-k", archive.path, folder.path]
		try ditto.run()
		ditto.waitUntilExit()
		guard ditto.terminationStatus == 0 else {
			throw UpdateFailure(code: "failed", message: "The download is not a zip archive.")
		}
		let contents = try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)
		guard let bundle = contents.first(where: { $0.pathExtension == "app" }) else {
			throw UpdateFailure(code: "failed", message: "The archive holds no .app bundle.")
		}
		try verifySignature(of: bundle)
		return bundle
	}

	/// The lowercase hex SHA-256 of `file`, read in chunks so a large archive stays out of memory.
	nonisolated static func digest(of file: URL) throws -> String {
		let handle = try FileHandle(forReadingFrom: file)
		defer { try? handle.close() }
		var hasher = SHA256()
		while let chunk = try handle.read(upToCount: 1 << 20), !chunk.isEmpty {
			hasher.update(data: chunk)
		}
		return hasher.finalize().map { String(format: "%02x", $0) }.joined()
	}

	/// Requires a valid signature over the whole bundle, the running app's bundle
	/// identifier, and, when the running app has a team, a leaf certificate of that team.
	/// An ad-hoc signed running app accepts any valid signature.
	nonisolated static func verifySignature(of bundle: URL) throws {
		let invalid = { (message: String) in UpdateFailure(code: "signature", message: message) }
		var code: SecStaticCode?
		guard SecStaticCodeCreateWithPath(bundle as CFURL, [], &code) == errSecSuccess, let code else {
			throw invalid("The new build has no code signature.")
		}
		var requirement: SecRequirement?
		if let team = runningTeamIdentifier() {
			let text = "anchor apple generic and certificate leaf[subject.OU] = \"\(team)\""
			guard SecRequirementCreateWithString(text as CFString, [], &requirement) == errSecSuccess else {
				throw invalid("Could not build the team requirement.")
			}
		}
		let flags = SecCSFlags(rawValue: kSecCSCheckAllArchitectures | kSecCSCheckNestedCode | kSecCSStrictValidate)
		let status = SecStaticCodeCheckValidity(code, flags, requirement)
		guard status == errSecSuccess else {
			let reason = SecCopyErrorMessageString(status, nil) as String? ?? "status \(status)"
			throw invalid("The new build's signature is not valid: \(reason)")
		}
		let identifier = Bundle(url: bundle)?.bundleIdentifier
		guard identifier == Bundle.main.bundleIdentifier else {
			throw invalid("The new build is \(identifier ?? "unidentified"), not this app.")
		}
	}

	/// The team that signed the running app, or `nil` when it is ad-hoc signed.
	nonisolated static func runningTeamIdentifier() -> String? {
		var running: SecCode?
		var staticCode: SecStaticCode?
		var info: CFDictionary?
		guard SecCodeCopySelf([], &running) == errSecSuccess, let running,
			SecCodeCopyStaticCode(running, [], &staticCode) == errSecSuccess, let staticCode,
			SecCodeCopySigningInformation(
				staticCode,
				SecCSFlags(rawValue: kSecCSSigningInformation),
				&info
			) == errSecSuccess,
			let values = info as? [String: Any]
		else { return nil }
		return values[kSecCodeInfoTeamIdentifier as String] as? String
	}

	/// Moves the running bundle to the Trash and the new one into its place, putting the
	/// old one back when the move fails. A folder the user cannot write answers `denied`.
	nonisolated static func replaceRunningBundle(with bundle: URL) throws {
		let current = Bundle.main.bundleURL
		let folder = current.deletingLastPathComponent()
		guard FileManager.default.isWritableFile(atPath: folder.path) else {
			throw UpdateFailure(code: "denied", message: "\(folder.path) is not writable.")
		}
		var trashed: NSURL?
		try FileManager.default.trashItem(at: current, resultingItemURL: &trashed)
		do {
			try FileManager.default.moveItem(at: bundle, to: current)
		} catch {
			if let trashed = trashed as URL? { try? FileManager.default.moveItem(at: trashed, to: current) }
			throw UpdateFailure(code: "failed", message: error.localizedDescription)
		}
	}

	/// Opens the new bundle once this process has exited, then quits.
	nonisolated static func relaunch(_ reply: @escaping (NativeReply) -> Void) {
		let process = Process()
		process.executableURL = URL(fileURLWithPath: "/bin/sh")
		process.arguments = [
			"-c",
			"while /bin/kill -0 \"$1\" 2>/dev/null; do /bin/sleep 0.2; done; /usr/bin/open -n \"$2\"",
			"relaunch",
			String(ProcessInfo.processInfo.processIdentifier),
			Bundle.main.bundlePath,
		]
		do {
			try process.run()
		} catch {
			return reply(.error(code: "failed", message: error.localizedDescription))
		}
		reply(.done)
		DispatchQueue.main.async { NSApp.terminate(nil) }
	}
}
