/**
 * The `weather` module: current conditions and daily or hourly forecasts from WeatherKit,
 * in metric units, each answer carrying the attribution Apple requires an app to show.
 * Compiled when the config declares `capabilities: ["weatherkit"]`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

#if DESKTOP_WEATHERKIT
import CoreLocation
import WeatherKit

final class WeatherModule: NativeModule {
	let name = "weather"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		if method == "attribution" {
			return run(reply) { ["attribution": try await Self.attribution()] }
		}
		guard method == "current" || method == "forecast" else { return reply(.unknown(name, method)) }
		guard let latitude = args.number("latitude"), let longitude = args.number("longitude"),
			(-90...90).contains(latitude), (-180...180).contains(longitude)
		else {
			return reply(.invalid("\(method) needs a latitude from -90 to 90 and a longitude from -180 to 180."))
		}
		let location = CLLocation(latitude: latitude, longitude: longitude)
		let service = WeatherService.shared
		if method == "current" {
			return run(reply) {
				var current = Self.current(try await service.weather(for: location, including: .current))
				current["attribution"] = try await Self.attribution()
				return current
			}
		}
		let hours = args.int("hours")
		let days = args.int("days") ?? 10
		run(reply) {
			var answer: [String: Any] = ["days": [Any](), "hours": [Any]()]
			if let hours {
				let forecast = try await service.weather(for: location, including: .hourly)
				answer["hours"] = forecast.forecast.prefix(max(1, min(hours, 240))).map(Self.hour)
			} else {
				let forecast = try await service.weather(for: location, including: .daily)
				answer["days"] = forecast.forecast.prefix(max(1, min(days, 10))).map(Self.day)
			}
			answer["attribution"] = try await Self.attribution()
			return answer
		}
	}

	/// Runs `work`, answering its value, or `failed` with WeatherKit's reason.
	private func run(_ reply: @escaping (NativeReply) -> Void, _ work: @escaping @MainActor () async throws -> [String: Any]) {
		Task { @MainActor in
			do {
				reply(.value(try await work()))
			} catch {
				reply(.error(code: "failed", message: String(describing: error)))
			}
		}
	}

	/// The marks and legal link Apple requires beside any weather data the app shows.
	static func attribution() async throws -> [String: Any] {
		let attribution = try await WeatherService.shared.attribution
		return [
			"serviceName": attribution.serviceName,
			"legalPageURL": attribution.legalPageURL.absoluteString,
			"legalText": attribution.legalAttributionText,
			"combinedMarkLightURL": attribution.combinedMarkLightURL.absoluteString,
			"combinedMarkDarkURL": attribution.combinedMarkDarkURL.absoluteString,
			"squareMarkURL": attribution.squareMarkURL.absoluteString,
		]
	}

	static func current(_ weather: CurrentWeather) -> [String: Any] {
		[
			"date": Capabilities.iso(weather.date),
			"condition": weather.condition.rawValue,
			"description": weather.condition.description,
			"symbolName": weather.symbolName,
			"temperature": celsius(weather.temperature),
			"apparentTemperature": celsius(weather.apparentTemperature),
			"dewPoint": celsius(weather.dewPoint),
			"humidity": weather.humidity,
			"pressure": weather.pressure.converted(to: .hectopascals).value,
			"pressureTrend": weather.pressureTrend.rawValue,
			"cloudCover": weather.cloudCover,
			"uvIndex": weather.uvIndex.value,
			"visibility": weather.visibility.converted(to: .meters).value,
			"isDaylight": weather.isDaylight,
			"wind": wind(weather.wind),
		]
	}

	static func day(_ day: DayWeather) -> [String: Any] {
		[
			"date": Capabilities.iso(day.date),
			"condition": day.condition.rawValue,
			"description": day.condition.description,
			"symbolName": day.symbolName,
			"high": celsius(day.highTemperature),
			"low": celsius(day.lowTemperature),
			"precipitation": day.precipitation.rawValue,
			"precipitationChance": day.precipitationChance,
			"uvIndex": day.uvIndex.value,
			"sunrise": Capabilities.iso(day.sun.sunrise),
			"sunset": Capabilities.iso(day.sun.sunset),
			"wind": wind(day.wind),
		]
	}

	static func hour(_ hour: HourWeather) -> [String: Any] {
		[
			"date": Capabilities.iso(hour.date),
			"condition": hour.condition.rawValue,
			"description": hour.condition.description,
			"symbolName": hour.symbolName,
			"temperature": celsius(hour.temperature),
			"apparentTemperature": celsius(hour.apparentTemperature),
			"humidity": hour.humidity,
			"precipitation": hour.precipitation.rawValue,
			"precipitationChance": hour.precipitationChance,
			"cloudCover": hour.cloudCover,
			"uvIndex": hour.uvIndex.value,
			"isDaylight": hour.isDaylight,
			"wind": wind(hour.wind),
		]
	}

	/// Speeds in km/h and the direction in degrees the wind blows from.
	static func wind(_ wind: Wind) -> [String: Any] {
		[
			"speed": wind.speed.converted(to: .kilometersPerHour).value,
			"gust": wind.gust?.converted(to: .kilometersPerHour).value ?? NSNull(),
			"direction": wind.direction.converted(to: .degrees).value,
			"compass": wind.compassDirection.abbreviation,
		]
	}

	static func celsius(_ temperature: Measurement<UnitTemperature>) -> Double {
		temperature.converted(to: .celsius).value
	}
}
#else
/// Answers `undeclared` for every call, since the config declares no `weatherkit` capability.
final class WeatherModule: NativeModule {
	let name = "weather"

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		reply(Capabilities.undeclared("weatherkit"))
	}
}
#endif
