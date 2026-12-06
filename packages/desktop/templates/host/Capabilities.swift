/**
 * The failure a capability's module answers when the app's config does not declare it,
 * so the host links MusicKit, ShazamKit and WeatherKit only for apps whose App ID and
 * provisioning profile enable them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

/// App ID services the build compiles in only when `capabilities` lists them.
enum Capabilities {
	/// The failure every call answers when `capability` is missing from the config.
	static func undeclared(_ capability: String) -> NativeReply {
		.error(
			code: "undeclared",
			message: "Declare capabilities: [\"\(capability)\"] in the app config and build with --profile to use it."
		)
	}

	/// An ISO 8601 string for a date, the form every module hands JavaScript.
	static func iso(_ date: Date?) -> Any {
		guard let date else { return NSNull() }
		return ISO8601DateFormatter().string(from: date)
	}
}
