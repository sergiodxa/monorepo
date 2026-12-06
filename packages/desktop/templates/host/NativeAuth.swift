/**
 * The `auth` module: confirms the person at the Mac with Touch ID, Optic ID or, when
 * allowed, the account password, through LocalAuthentication. The host keeps each passed
 * check by scope for the whole app, so `maxAge` holds across windows and the server.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import LocalAuthentication

final class AuthModule: NativeModule {
	let name = "auth"

	/// When a scope last passed with any method and with a sensor alone; in memory only, so a quit forgets them.
	private struct Pass {
		var any: Date?
		var biometric: Date?
	}

	/// The passes by scope.
	private static var passes: [String: Pass] = [:]

	/// The contexts of prompts still showing, by the caller's id, so `cancel` can close one.
	private static var pending: [String: LAContext] = [:]

	/// The `UserDefaults` key holding the enrollment recorded at the last pass.
	private static let enrollmentKey = "sdxc.auth.enrollment"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "sensor":
			reply(.value(Self.sensor()))
		case "verify":
			verify(args, reply)
		case "cancel":
			if let id = args.string("id") { Self.pending[id]?.invalidate() }
			reply(.done)
		case "verifiedAt":
			guard let scope = args.string("scope") else { return reply(.invalid("verifiedAt needs a scope.")) }
			reply(.value(Self.passes[scope]?.any.map { $0.timeIntervalSince1970 * 1000 } ?? NSNull()))
		case "forget":
			if let scope = args.string("scope") { Self.passes[scope] = nil } else { Self.passes = [:] }
			reply(.done)
		case "hasChanged":
			reply(.value(Self.enrollmentChanged()))
		default:
			reply(.unknown(name, method))
		}
	}

	/// Succeeds at once when the scope passed inside `maxAge` with a method this check allows
	/// and the enrollment is unchanged, else shows the prompt and records a pass.
	private func verify(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let reason = args.string("reason"), !reason.isEmpty else {
			return reply(.invalid("verify needs a reason."))
		}
		let scope = args.string("scope") ?? reason
		let password = args.bool("password") == true
		let pass = Self.passes[scope]
		if let maxAge = args.number("maxAge"), let at = password ? pass?.any : pass?.biometric,
			Date().timeIntervalSince(at) * 1000 < maxAge, !Self.enrollmentChanged()
		{
			return reply(.done)
		}
		let policy: LAPolicy = password ? .deviceOwnerAuthentication : .deviceOwnerAuthenticationWithBiometrics
		let context = LAContext()
		if !password { context.localizedFallbackTitle = "" }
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
					let now = Date()
					Self.passes[scope] = Pass(any: now, biometric: password ? pass?.biometric : now)
					UserDefaults.standard.set(Self.enrollment(), forKey: Self.enrollmentKey)
					reply(.done)
				}
			}
		}
	}

	/// The enrolled sensor, counting one locked after failed attempts, or `NSNull` when none.
	private static func sensor() -> Any {
		let context = LAContext()
		var error: NSError?
		let usable = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
		guard usable || error?.code == LAError.Code.biometryLockout.rawValue else { return NSNull() }
		switch context.biometryType {
		case .touchID: return "touchID"
		case .opticID: return "opticID"
		default: return NSNull()
		}
	}

	/// The current enrollment's opaque state, empty when no sensor is enrolled.
	private static func enrollment() -> Data {
		let context = LAContext()
		var error: NSError?
		_ = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
		if #available(macOS 15.0, *) {
			return context.domainState.biometry.stateHash ?? Data()
		}
		return context.evaluatedPolicyDomainState ?? Data()
	}

	/// Whether the enrollment differs from the one recorded at the last pass; `false` before any pass.
	private static func enrollmentChanged() -> Bool {
		guard let recorded = UserDefaults.standard.data(forKey: enrollmentKey) else { return false }
		return recorded != enrollment()
	}

	/// `cancelled` when the user, the app or the system dismissed the prompt, `locked` when
	/// the sensor is locked out, `unavailable` when no sensor is enrolled or usable, `failed` otherwise.
	nonisolated private static func failure(_ error: NSError?) -> NativeReply {
		let message = error?.localizedDescription ?? "Verification failed."
		guard let error, error.domain == LAError.errorDomain else {
			return .error(code: "failed", message: message)
		}
		switch LAError.Code(rawValue: error.code) {
		case .userCancel, .appCancel, .systemCancel, .userFallback:
			return .error(code: "cancelled", message: message)
		case .biometryLockout:
			return .error(code: "locked", message: message)
		case .biometryNotAvailable, .biometryNotEnrolled, .passcodeNotSet:
			return .error(code: "unavailable", message: message)
		default:
			return .error(code: "failed", message: message)
		}
	}
}
