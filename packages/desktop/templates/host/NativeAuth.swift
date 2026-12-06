/**
 * The `auth` module: asks the user to prove presence with Touch ID, Optic ID or, when
 * allowed, the account password, through LocalAuthentication. Each call evaluates a new
 * context, so a success never carries over to the next request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import LocalAuthentication

final class AuthModule: NativeModule {
	let name = "auth"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "availability":
			let context = LAContext()
			var error: NSError?
			let available = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
			reply(.value(["available": available, "biometry": biometry(context.biometryType)]))
		case "authenticate":
			guard let reason = args.string("reason"), !reason.isEmpty else {
				return reply(.invalid("authenticate needs a reason."))
			}
			let policy: LAPolicy =
				args.bool("allowPassword") == true
				? .deviceOwnerAuthentication : .deviceOwnerAuthenticationWithBiometrics
			let context = LAContext()
			var error: NSError?
			guard context.canEvaluatePolicy(policy, error: &error) else {
				return reply(failure(error))
			}
			context.evaluatePolicy(policy, localizedReason: reason) { success, error in
				reply(success ? .done : self.failure(error as NSError?))
			}
		default:
			reply(.unknown(name, method))
		}
	}

	private func biometry(_ type: LABiometryType) -> String {
		switch type {
		case .touchID: return "touchID"
		case .opticID: return "opticID"
		default: return "none"
		}
	}

	/// `cancelled` when the user, the app or the system dismissed the prompt,
	/// `unavailable-biometry` when no biometry is enrolled or usable, `failed` otherwise.
	nonisolated private func failure(_ error: NSError?) -> NativeReply {
		let message = error?.localizedDescription ?? "Authentication failed."
		guard let error, error.domain == LAError.errorDomain else {
			return .error(code: "failed", message: message)
		}
		switch LAError.Code(rawValue: error.code) {
		case .userCancel, .appCancel, .systemCancel, .userFallback:
			return .error(code: "cancelled", message: message)
		case .biometryNotAvailable, .biometryNotEnrolled, .biometryLockout, .passcodeNotSet:
			return .error(code: "unavailable-biometry", message: message)
		default:
			return .error(code: "failed", message: message)
		}
	}
}
