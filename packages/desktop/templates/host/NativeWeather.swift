/**
 * The `weather` module: current conditions with alerts, and forecasts by day, hour or
 * minute over a window, from WeatherKit in metric or imperial units, each answer carrying
 * the attribution Apple requires. Compiled when the config declares `capabilities: ["weatherkit"]`.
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
			return run(args, reply) { try await Self.attribution() }
		}
		guard method == "current" || method == "forecast" else { return reply(.unknown(name, method)) }
		guard let latitude = args.number("latitude"), let longitude = args.number("longitude"),
			(-90...90).contains(latitude), (-180...180).contains(longitude)
		else {
			return reply(.invalid("\(method) needs a latitude from -90 to 90 and a longitude from -180 to 180."))
		}
		guard let units = Units(args.string("units")) else {
			return reply(.invalid("units is metric, imperial or null."))
		}
		let location = CLLocation(latitude: latitude, longitude: longitude)
		if method == "current" {
			return run(args, reply) { try await Self.current(at: location, units) }
		}
		guard let by = args.string("by"), let reach = Self.reach[by] else {
			return reply(.invalid("forecast needs by: day, hour or minute."))
		}
		guard let milliseconds = args.number("milliseconds"), (60_000...reach).contains(milliseconds) else {
			return reply(.invalid("forecast by \(by) needs a window from one minute to \(Int(reach / 60_000)) minutes."))
		}
		run(args, reply) { try await Self.forecast(at: location, by: by, for: milliseconds / 1000, units) }
	}

	/// Runs `work`, answering its value or WeatherKit's failure; the call's signal cancels it.
	private func run(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void, _ work: @escaping @MainActor () async throws -> [String: Any]) {
		let task = Task { @MainActor in
			do {
				reply(.value(try await work()))
			} catch {
				reply(Self.failure(error))
			}
		}
		MainActor.assumeIsolated { NativeCancellation.track(args) { task.cancel() } }
	}

	/// WeatherKit's errors as the module's codes: `denied` when the App ID lacks WeatherKit,
	/// `offline` without a network, `unsupported` with no minute forecast, `aborted` on abort.
	static func failure(_ error: Error) -> NativeReply {
		if error is CancellationError { return .aborted("The weather call was aborted.") }
		if case WeatherModuleError.noMinuteForecast? = error as? WeatherModuleError {
			return .error(code: "unsupported", message: "WeatherKit has no minute forecast for this coordinate.")
		}
		if let error = error as? WeatherError, case .permissionDenied = error {
			return .error(code: "denied", message: error.localizedDescription)
		}
		let nsError = error as NSError
		if nsError.domain == NSURLErrorDomain || (error as? CLError)?.code == .network {
			return .error(code: "offline", message: nsError.localizedDescription)
		}
		return .error(code: "failed", message: String(describing: error))
	}

	static func current(at location: CLLocation, _ units: Units) async throws -> [String: Any] {
		let (now, alerts) = try await WeatherService.shared.weather(for: location, including: .current, .alerts)
		var answer = current(now, units)
		answer["alerts"] = alerts.map { $0.map(alert) } ?? NSNull()
		answer["units"] = units.name
		answer["attribution"] = try await attribution()
		return answer
	}

	/// The longest window, in milliseconds, WeatherKit forecasts at each resolution.
	static let reach: [String: Double] = ["day": 864_000_000, "hour": 864_000_000, "minute": 3_600_000]

	/// One entry per day, hour or minute the window from now overlaps. Queries start one
	/// period back so the period in progress comes first; `unsupported` where WeatherKit has
	/// no minute forecast for the coordinate.
	static func forecast(at location: CLLocation, by: String, for seconds: Double, _ units: Units) async throws -> [String: Any] {
		let now = Date()
		let end = now.addingTimeInterval(seconds)
		let service = WeatherService.shared
		async let zone = timeZone(of: location)
		/// Whether an entry starting at `date` and lasting `length` seconds overlaps the window.
		func overlaps(_ date: Date, _ length: TimeInterval) -> Bool {
			date.addingTimeInterval(length) > now && date < end
		}
		let entries: [[String: Any]]
		switch by {
		case "day":
			let daily = try await service.weather(for: location, including: .daily(startDate: now.addingTimeInterval(-86_400), endDate: end))
			entries = daily.forecast.filter { overlaps($0.date, 86_400) }.map { day($0, units) }
		case "hour":
			let hourly = try await service.weather(for: location, including: .hourly(startDate: now.addingTimeInterval(-3_600), endDate: end))
			entries = hourly.forecast.filter { overlaps($0.date, 3_600) }.map { hour($0, units) }
		default:
			guard let minutely = try await service.weather(for: location, including: .minute) else {
				throw WeatherModuleError.noMinuteForecast
			}
			entries = minutely.forecast.filter { overlaps($0.date, 60) }.map { minute($0, units) }
		}
		return [
			"entries": entries,
			"timeZone": await zone ?? NSNull(),
			"units": units.name,
			"attribution": try await attribution(),
		]
	}

	/// The failures the module raises itself, mapped to codes in `failure`.
	enum WeatherModuleError: Error {
		case noMinuteForecast
	}

	/// The IANA zone of `location`, or `nil` when the reverse geocoder cannot place it.
	static func timeZone(of location: CLLocation) async -> String? {
		let placemarks = try? await CLGeocoder().reverseGeocodeLocation(location)
		return placemarks?.first?.timeZone?.identifier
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

	static func current(_ weather: CurrentWeather, _ units: Units) -> [String: Any] {
		[
			"date": Capabilities.iso(weather.date),
			"condition": weather.condition.rawValue,
			"description": weather.condition.description,
			"symbolName": weather.symbolName,
			"temperature": units.temperature(weather.temperature),
			"apparentTemperature": units.temperature(weather.apparentTemperature),
			"dewPoint": units.temperature(weather.dewPoint),
			"humidity": weather.humidity,
			"pressure": units.pressure(weather.pressure),
			"pressureTrend": trend(weather.pressureTrend),
			"cloudCover": weather.cloudCover,
			"uvIndex": uvIndex(weather.uvIndex),
			"visibility": units.distance(weather.visibility),
			"isDaylight": weather.isDaylight,
			"wind": wind(weather.wind, units),
		]
	}

	static func day(_ day: DayWeather, _ units: Units) -> [String: Any] {
		[
			"date": Capabilities.iso(day.date),
			"condition": day.condition.rawValue,
			"description": day.condition.description,
			"symbolName": day.symbolName,
			"high": units.temperature(day.highTemperature),
			"low": units.temperature(day.lowTemperature),
			"precipitation": day.precipitation.rawValue,
			"precipitationChance": day.precipitationChance,
			"precipitationAmount": units.amount(day.precipitationAmount),
			"snowfallAmount": units.amount(day.snowfallAmount),
			"uvIndex": uvIndex(day.uvIndex),
			"sunrise": Capabilities.iso(day.sun.sunrise),
			"sunset": Capabilities.iso(day.sun.sunset),
			"wind": wind(day.wind, units),
		]
	}

	static func hour(_ hour: HourWeather, _ units: Units) -> [String: Any] {
		[
			"date": Capabilities.iso(hour.date),
			"condition": hour.condition.rawValue,
			"description": hour.condition.description,
			"symbolName": hour.symbolName,
			"temperature": units.temperature(hour.temperature),
			"apparentTemperature": units.temperature(hour.apparentTemperature),
			"dewPoint": units.temperature(hour.dewPoint),
			"humidity": hour.humidity,
			"pressure": units.pressure(hour.pressure),
			"pressureTrend": trend(hour.pressureTrend),
			"visibility": units.distance(hour.visibility),
			"precipitation": hour.precipitation.rawValue,
			"precipitationChance": hour.precipitationChance,
			"precipitationAmount": units.amount(hour.precipitationAmount),
			"cloudCover": hour.cloudCover,
			"uvIndex": uvIndex(hour.uvIndex),
			"isDaylight": hour.isDaylight,
			"wind": wind(hour.wind, units),
		]
	}

	static func minute(_ minute: MinuteWeather, _ units: Units) -> [String: Any] {
		[
			"date": Capabilities.iso(minute.date),
			"precipitation": minute.precipitation.rawValue,
			"precipitationChance": minute.precipitationChance,
			"precipitationIntensity": units.rate(minute.precipitationIntensity),
		]
	}

	static func alert(_ alert: WeatherAlert) -> [String: Any] {
		[
			"summary": alert.summary,
			"severity": severity(alert.severity),
			"source": alert.source,
			"region": alert.region ?? NSNull(),
			"detailsURL": alert.detailsURL.absoluteString,
		]
	}

	static func wind(_ wind: Wind, _ units: Units) -> [String: Any] {
		[
			"speed": units.speed(wind.speed),
			"gust": wind.gust.map(units.speed) ?? NSNull(),
			"direction": wind.direction.converted(to: .degrees).value,
			"compass": wind.compassDirection.abbreviation,
		]
	}

	static func uvIndex(_ index: UVIndex) -> [String: Any] {
		let category: String
		switch index.category {
		case .low: category = "low"
		case .moderate: category = "moderate"
		case .high: category = "high"
		case .veryHigh: category = "veryHigh"
		case .extreme: category = "extreme"
		@unknown default: category = "extreme"
		}
		return ["value": index.value, "category": category]
	}

	static func trend(_ trend: PressureTrend) -> String {
		switch trend {
		case .rising: "rising"
		case .falling: "falling"
		case .steady: "steady"
		@unknown default: "steady"
		}
	}

	static func severity(_ severity: WeatherSeverity) -> String {
		switch severity {
		case .minor: "minor"
		case .moderate: "moderate"
		case .severe: "severe"
		case .extreme: "extreme"
		default: "unknown"
		}
	}

	/// The unit system an answer measures in; `nil` input follows the Mac's measurement system.
	struct Units {
		let imperial: Bool

		init?(_ name: String?) {
			switch name {
			case nil: imperial = Locale.current.measurementSystem == .us
			case "metric": imperial = false
			case "imperial": imperial = true
			default: return nil
			}
		}

		var name: String { imperial ? "imperial" : "metric" }

		func temperature(_ value: Measurement<UnitTemperature>) -> Double {
			value.converted(to: imperial ? .fahrenheit : .celsius).value
		}

		func speed(_ value: Measurement<UnitSpeed>) -> Double {
			value.converted(to: imperial ? .milesPerHour : .kilometersPerHour).value
		}

		func pressure(_ value: Measurement<UnitPressure>) -> Double {
			value.converted(to: imperial ? .inchesOfMercury : .hectopascals).value
		}

		func distance(_ value: Measurement<UnitLength>) -> Double {
			value.converted(to: imperial ? .miles : .kilometers).value
		}

		func amount(_ value: Measurement<UnitLength>) -> Double {
			value.converted(to: imperial ? .inches : .millimeters).value
		}

		/// A precipitation rate per hour, which WeatherKit gives as a speed.
		func rate(_ value: Measurement<UnitSpeed>) -> Double {
			let metersPerHour = value.converted(to: .metersPerSecond).value * 3_600
			return imperial ? metersPerHour / 0.0254 : metersPerHour * 1_000
		}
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
