/**
 * The `maps` module: Apple Maps search, completions, geocoding, directions and travel times
 * from MapKit, map pictures drawn with `MKMapSnapshotter`, and places opened in the Maps
 * app. Everything answers plain JSON, and none of it reads the Mac's own position.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import AppKit
import CoreLocation
import MapKit

final class MapsModule: NativeModule {
	let name = "maps"

	/// Completers waiting on their first answer, kept alive until it arrives.
	private var completers: [ObjectIdentifier: MapsCompleter] = [:]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "search": search(args, reply)
		case "complete": complete(args, reply)
		case "geocode": geocode(args, reply)
		case "reverseGeocode": reverseGeocode(args, reply)
		case "directions", "eta": directions(method, args, reply)
		case "snapshot": snapshot(args, reply)
		case "open": open(args, reply)
		default: reply(.unknown(name, method))
		}
	}

	private func search(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let query = args.string("query"), !query.isEmpty else {
			return reply(.invalid("search needs a query."))
		}
		let request = MKLocalSearch.Request()
		request.naturalLanguageQuery = query
		if let near = Self.coordinate(args.object("near")) {
			let radius = args.number("radius") ?? 5000
			request.region = MKCoordinateRegion(center: near, latitudinalMeters: radius * 2, longitudinalMeters: radius * 2)
		}
		let limit = max(1, args.int("limit") ?? 10)
		MKLocalSearch(request: request).start { response, error in
			if let error { return reply(Self.failure(error)) }
			let items = response?.mapItems ?? []
			reply(.value(items.prefix(limit).map(Self.place)))
		}
	}

	private func complete(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let fragment = args.string("fragment"), !fragment.isEmpty else {
			return reply(.invalid("complete needs a fragment."))
		}
		let completer = MapsCompleter()
		let key = ObjectIdentifier(completer)
		completers[key] = completer
		completer.start(fragment: fragment, near: Self.coordinate(args.object("near"))) { [weak self] result in
			self?.completers.removeValue(forKey: key)
			reply(result)
		}
	}

	private func geocode(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let address = args.string("address"), !address.isEmpty else {
			return reply(.invalid("geocode needs an address."))
		}
		CLGeocoder().geocodeAddressString(address) { placemarks, error in
			if let error { return reply(Self.geocodeFailure(error)) }
			reply(.value((placemarks ?? []).map { Self.place(MKMapItem(placemark: MKPlacemark(placemark: $0))) }))
		}
	}

	private func reverseGeocode(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let point = Self.coordinate(args) else {
			return reply(.invalid("reverseGeocode needs a latitude and a longitude."))
		}
		let location = CLLocation(latitude: point.latitude, longitude: point.longitude)
		CLGeocoder().reverseGeocodeLocation(location) { placemarks, error in
			if let error { return reply(Self.geocodeFailure(error)) }
			reply(.value((placemarks ?? []).map { Self.place(MKMapItem(placemark: MKPlacemark(placemark: $0))) }))
		}
	}

	private func directions(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let from = Self.coordinate(args.object("from")), let to = Self.coordinate(args.object("to")) else {
			return reply(.invalid("\(method) needs from and to, each with a latitude and a longitude."))
		}
		let request = MKDirections.Request()
		request.source = MKMapItem(placemark: MKPlacemark(coordinate: from))
		request.destination = MKMapItem(placemark: MKPlacemark(coordinate: to))
		switch args.string("transport") ?? "automobile" {
		case "automobile": request.transportType = .automobile
		case "walking": request.transportType = .walking
		case "transit": request.transportType = .transit
		default: return reply(.invalid("transport is automobile, walking or transit."))
		}
		let directions = MKDirections(request: request)
		if method == "eta" {
			directions.calculateETA { response, error in
				if let error { return reply(Self.failure(error)) }
				guard let response else { return reply(.error(code: "not-found", message: "No route was found.")) }
				reply(
					.value([
						"distance": response.distance,
						"duration": response.expectedTravelTime,
						"departure": ISO8601DateFormatter().string(from: response.expectedDepartureDate),
						"arrival": ISO8601DateFormatter().string(from: response.expectedArrivalDate),
					]))
			}
			return
		}
		directions.calculate { response, error in
			if let error { return reply(Self.failure(error)) }
			guard let route = response?.routes.first else {
				return reply(.error(code: "not-found", message: "No route was found."))
			}
			var coordinates = [CLLocationCoordinate2D](repeating: kCLLocationCoordinate2DInvalid, count: route.polyline.pointCount)
			route.polyline.getCoordinates(&coordinates, range: NSRange(location: 0, length: route.polyline.pointCount))
			reply(
				.value([
					"name": route.name,
					"distance": route.distance,
					"duration": route.expectedTravelTime,
					"steps": route.steps.filter { !$0.instructions.isEmpty }.map { step -> [String: Any] in
						["instructions": step.instructions, "distance": step.distance]
					},
					"polyline": coordinates.map { [$0.latitude, $0.longitude] },
				]))
		}
	}

	private func snapshot(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let markers = (args.objects("markers") ?? []).compactMap { marker -> (CLLocationCoordinate2D, [String: Any])? in
			Self.coordinate(marker).map { ($0, marker) }
		}
		guard let center = Self.coordinate(args.object("center")) ?? markers.first?.0 else {
			return reply(.invalid("snapshot needs a center or at least one marker."))
		}
		let width = args.number("width") ?? 600
		let height = args.number("height") ?? 400
		guard width >= 1, height >= 1, width <= 4096, height <= 4096 else {
			return reply(.invalid("width and height are from 1 to 4096 points."))
		}
		let scale = min(4, max(1, args.number("scale") ?? 2))
		let options = MKMapSnapshotter.Options()
		if let span = args.object("span"), let lat = span.number("latitudeDelta"), let lng = span.number("longitudeDelta") {
			options.region = MKCoordinateRegion(center: center, span: MKCoordinateSpan(latitudeDelta: lat, longitudeDelta: lng))
		} else {
			let radius = args.number("radius") ?? 1000
			options.region = MKCoordinateRegion(center: center, latitudinalMeters: radius * 2, longitudinalMeters: radius * 2)
		}
		options.size = NSSize(width: width, height: height)
		switch args.string("appearance") {
		case "dark": options.appearance = NSAppearance(named: .darkAqua)
		case "light": options.appearance = NSAppearance(named: .aqua)
		default: break
		}
		let dark = (options.appearance ?? NSApp.effectiveAppearance).bestMatch(from: [.aqua, .darkAqua]) == .darkAqua
		MKMapSnapshotter(options: options).start(with: .global(qos: .userInitiated)) { snapshot, error in
			if let error { return reply(Self.failure(error)) }
			guard let snapshot, let image = snapshot.image.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
				return reply(.error(code: "failed", message: "MapKit drew no map."))
			}
			let png = NativeImage.render(width: width, height: height, scale: scale) { context in
				context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
				for (coordinate, marker) in markers {
					let point = snapshot.point(for: coordinate)
					Self.drawMarker(in: context, at: CGPoint(x: point.x, y: height - point.y), marker: marker, dark: dark)
				}
			}
			guard let png else { return reply(.error(code: "failed", message: "The map could not be encoded.")) }
			reply(.value(png))
		}
	}

	private func open(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		if let point = Self.coordinate(args) {
			let item = MKMapItem(placemark: MKPlacemark(coordinate: point))
			item.name = args.string("name")
			return reply(item.openInMaps(launchOptions: nil) ? .done : .error(code: "failed", message: "Maps did not open."))
		}
		guard let query = args.string("query"), !query.isEmpty,
			var components = URLComponents(string: "maps://")
		else { return reply(.invalid("open needs a latitude and a longitude, or a query.")) }
		components.queryItems = [URLQueryItem(name: "q", value: query)]
		guard let url = components.url else { return reply(.invalid("The query is not a valid URL part.")) }
		reply(NSWorkspace.shared.open(url) ? .done : .error(code: "failed", message: "Maps did not open."))
	}

	/// A marker: a filled circle in `color` (hex or a system color name) with a white ring,
	/// and its `title` beside it, outlined to read on a `dark` or light map. `point` is in
	/// the bitmap's bottom-left coordinates.
	nonisolated private static func drawMarker(in context: CGContext, at point: CGPoint, marker: [String: Any], dark: Bool) {
		let color = color(marker.string("color")) ?? NSColor.systemRed
		let radius: CGFloat = 7
		let circle = CGRect(x: point.x - radius, y: point.y - radius, width: radius * 2, height: radius * 2)
		context.saveGState()
		context.setShadow(offset: CGSize(width: 0, height: -1), blur: 3, color: NSColor.black.withAlphaComponent(0.35).cgColor)
		context.setFillColor(color.cgColor)
		context.fillEllipse(in: circle)
		context.restoreGState()
		context.setStrokeColor(NSColor.white.cgColor)
		context.setLineWidth(2)
		context.strokeEllipse(in: circle)
		guard let title = marker.string("title"), !title.isEmpty else { return }
		let previous = NSGraphicsContext.current
		NSGraphicsContext.current = NSGraphicsContext(cgContext: context, flipped: false)
		let attributes: [NSAttributedString.Key: Any] = [
			.font: NSFont.systemFont(ofSize: 12, weight: .semibold),
			.foregroundColor: dark ? NSColor.white : NSColor.black,
			.strokeColor: dark ? NSColor.black : NSColor.white,
			.strokeWidth: -3,
		]
		(title as NSString).draw(at: CGPoint(x: point.x + radius + 4, y: point.y - 7), withAttributes: attributes)
		NSGraphicsContext.current = previous
	}

	/// `#rgb`, `#rrggbb`, or one of the system color names such as `blue`.
	nonisolated private static func color(_ name: String?) -> NSColor? {
		guard let name else { return nil }
		let named: [String: NSColor] = [
			"red": .systemRed, "orange": .systemOrange, "yellow": .systemYellow, "green": .systemGreen,
			"mint": .systemMint, "teal": .systemTeal, "cyan": .systemCyan, "blue": .systemBlue,
			"indigo": .systemIndigo, "purple": .systemPurple, "pink": .systemPink, "brown": .systemBrown,
			"gray": .systemGray, "black": .black, "white": .white,
		]
		if let color = named[name.lowercased()] { return color }
		var hex = name.hasPrefix("#") ? String(name.dropFirst()) : name
		if hex.count == 3 { hex = hex.map { "\($0)\($0)" }.joined() }
		guard hex.count == 6, let value = UInt32(hex, radix: 16) else { return nil }
		return NSColor(
			srgbRed: CGFloat((value >> 16) & 0xFF) / 255, green: CGFloat((value >> 8) & 0xFF) / 255,
			blue: CGFloat(value & 0xFF) / 255, alpha: 1)
	}

	/// The coordinate in `object`'s `latitude` and `longitude`, when both are valid.
	nonisolated static func coordinate(_ object: [String: Any]?) -> CLLocationCoordinate2D? {
		guard let latitude = object?.number("latitude"), let longitude = object?.number("longitude") else { return nil }
		let coordinate = CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
		return CLLocationCoordinate2DIsValid(coordinate) ? coordinate : nil
	}

	/// A map item as plain JSON; fields MapKit leaves empty are left out.
	nonisolated static func place(_ item: MKMapItem) -> [String: Any] {
		let placemark = item.placemark
		var place: [String: Any] = [
			"name": item.name ?? placemark.name ?? "",
			"latitude": placemark.coordinate.latitude,
			"longitude": placemark.coordinate.longitude,
			"address": address(placemark),
		]
		if let phone = item.phoneNumber, !phone.isEmpty { place["phone"] = phone }
		if let url = item.url { place["url"] = url.absoluteString }
		if let category = item.pointOfInterestCategory?.rawValue {
			let trimmed = category.replacingOccurrences(of: "MKPOICategory", with: "")
			place["category"] = trimmed.prefix(1).lowercased() + trimmed.dropFirst()
		}
		return place
	}

	/// One line of the placemark's street, city, region, postal code and country.
	nonisolated private static func address(_ placemark: CLPlacemark) -> String {
		let street = [placemark.subThoroughfare, placemark.thoroughfare].compactMap { $0 }.joined(separator: " ")
		let region = [placemark.administrativeArea, placemark.postalCode].compactMap { $0 }.joined(separator: " ")
		return [street, placemark.locality ?? "", region, placemark.country ?? ""]
			.filter { !$0.isEmpty }
			.joined(separator: ", ")
	}

	/// MapKit's errors as the module's codes: `not-found` for no result, `offline` without a
	/// network, `throttled` when Apple limits the app's requests.
	nonisolated static func failure(_ error: Error) -> NativeReply {
		let nsError = error as NSError
		if nsError.domain == MKErrorDomain {
			switch MKError.Code(rawValue: UInt(nsError.code)) {
			case .placemarkNotFound, .directionsNotFound:
				return .error(code: "not-found", message: nsError.localizedDescription)
			case .serverFailure where nsError.localizedDescription.lowercased().contains("throttl"):
				return .error(code: "throttled", message: nsError.localizedDescription)
			case .loadingThrottled:
				return .error(code: "throttled", message: nsError.localizedDescription)
			default: break
			}
		}
		if nsError.domain == NSURLErrorDomain {
			return .error(code: "offline", message: nsError.localizedDescription)
		}
		return .error(code: "failed", message: nsError.localizedDescription)
	}

	nonisolated private static func geocodeFailure(_ error: Error) -> NativeReply {
		switch (error as? CLError)?.code {
		case .geocodeFoundNoResult, .geocodeFoundPartialResult:
			return .error(code: "not-found", message: error.localizedDescription)
		case .network:
			return .error(code: "offline", message: error.localizedDescription)
		default:
			return failure(error)
		}
	}
}

/// One `MKLocalSearchCompleter` answering its first batch of completions, or `[]` when
/// none arrive within five seconds.
@MainActor
final class MapsCompleter: NSObject, MKLocalSearchCompleterDelegate {
	private let completer = MKLocalSearchCompleter()
	private var done: ((NativeReply) -> Void)?

	func start(fragment: String, near: CLLocationCoordinate2D?, _ done: @escaping (NativeReply) -> Void) {
		self.done = done
		completer.delegate = self
		if let near {
			completer.region = MKCoordinateRegion(center: near, latitudinalMeters: 20_000, longitudinalMeters: 20_000)
		}
		completer.queryFragment = fragment
		DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in self?.finish(.value([])) }
	}

	private func finish(_ reply: NativeReply) {
		guard let done else { return }
		self.done = nil
		completer.cancel()
		done(reply)
	}

	nonisolated func completerDidUpdateResults(_ completer: MKLocalSearchCompleter) {
		MainActor.assumeIsolated {
			finish(
				.value(
					completer.results.map { result -> [String: Any] in
						["title": result.title, "subtitle": result.subtitle]
					}))
		}
	}

	nonisolated func completer(_ completer: MKLocalSearchCompleter, didFailWithError error: Error) {
		MainActor.assumeIsolated { finish(MapsModule.failure(error)) }
	}
}
