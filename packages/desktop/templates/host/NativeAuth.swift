/**
 * The `auth` module: confirms the person at the Mac with Touch ID, Optic ID or, when
 * allowed, the account password, through LocalAuthentication. The host keeps the time of
 * the last passed check for the whole app, so `maxAge` holds across windows and the server.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import LocalAuthentication

final class AuthModule: NativeModule {
	let name = "auth"

	/// When the user last passed a check; in memory only, so a quit forgets it.
	private static var verifiedAt: Date?

	/// The contexts of prompts still showing, by the caller's id, so `cancel` can close one.
	private static var pending: [String: LAContext] = [:]

	/// The `UserDefaults` key holding the enrollment `changed` compares against.
	private static let enrollmentKey = "sdxc.auth.enrollment"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "available":
			let context = LAContext()
			var error: NSError?
			let usable = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
			reply(.value(["sensor": usable ? sensor(context.biometryType) : NSNull()]))
		case "verify":
			verify(args, reply)
		case "cancel":
			if let id = args.string("id") { Self.pending[id]?.invalidate() }
			reply(.done)
		case "verifiedAt":
			reply(.value(Self.verifiedAt.map { $0.timeIntervalSince1970 * 1000 } ?? NSNull()))
		case "forget":
			Self.verifiedAt = nil
			reply(.done)
		case "changed":
			reply(.value(Self.enrollmentChanged()))
		default:
			reply(.unknown(name, method))
		}
	}

	/// Succeeds at once inside `maxAge`, else shows the prompt and records a pass.
	private func verify(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let reason = args.string("reason"), !reason.isEmpty else {
			return reply(.invalid("verify needs a reason."))
		}
		if let maxAge = args.number("maxAge"), let at = Self.verifiedAt,
			Date().timeIntervalSince(at) * 1000 < maxAge
		{
			return reply(.done)
		}
		let policy: LAPolicy =
			args.bool("password") == true
			? .deviceOwnerAuthentication : .deviceOwnerAuthenticationWithBiometrics
		let context = LAContext()
		var error: NSError?
		guard context.canEvaluatePolicy(policy, error: &error) else {
			return reply(Self.failure(error))
		}
		let id = args.string("id") ?? UUID().uuidString
		Self.pending[id] = context
		context.evaluatePolicy(policy, localizedReason: reason) { passed, error in
			let failure = passed ? nil : Self.failure(error as NSError?)
			DispatchQueue.main.async {
				MainActor.assumeIsolated {
					Self.pending[id] = nil
					if let failure { return reply(failure) }
					Self.verifiedAt = Date()
					reply(.done)
				}
			}
		}
	}

	private func sensor(_ type: LABiometryType) -> Any {
		switch type {
		case .touchID: return "touchID"
		case .opticID: return "opticID"
		default: return NSNull()
		}
	}

	/// Compares the current enrollment with the one recorded last time and records it.
	private static func enrollmentChanged() -> Bool {
		let context = LAContext()
		var error: NSError?
		_ = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
		let current: Data
		if #available(macOS 15.0, *) {
			current = context.domainState.biometry.stateHash ?? Data()
		} else {
			current = context.evaluatedPolicyDomainState ?? Data()
		}
		let defaults = UserDefaults.standard
		let previous = defaults.data(forKey: enrollmentKey)
		defaults.set(current, forKey: enrollmentKey)
		return previous != nil && previous != current
	}

	/// `cancelled` when the user, the app or the system dismissed the prompt,
	/// `unavailable` when no sensor is enrolled or usable, `failed` otherwise.
	nonisolated private static func failure(_ error: NSError?) -> NativeReply {
		let message = error?.localizedDescription ?? "Verification failed."
		guard let error, error.domain == LAError.errorDomain else {
			return .error(code: "failed", message: message)
		}
		switch LAError.Code(rawValue: error.code) {
		case .userCancel, .appCancel, .systemCancel, .userFallback:
			return .error(code: "cancelled", message: message)
		case .biometryNotAvailable, .biometryNotEnrolled, .biometryLockout, .passcodeNotSet:
			return .error(code: "unavailable", message: message)
		default:
			return .error(code: "failed", message: message)
		}
	}
}
