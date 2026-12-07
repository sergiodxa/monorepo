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

	/// The completions `complete` answered lately, by title and subtitle, so `resolve`
	/// finds the exact place Maps meant; trimmed once it holds too many.
	private var recent: [String: MKLocalSearchCompletion] = [:]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "search": search(args, reply)
		case "complete": complete(args, reply)
		case "resolve": resolve(args, reply)
		case "geocode": geocode(args, reply)
		case "reverseGeocode": reverseGeocode(args, reply)
		case "directions": directions(args, reply)
		case "eta": eta(args, reply)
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
		let search = MKLocalSearch(request: request)
		NativeCancellation.track(args) { search.cancel() }
		search.start { response, error in
			if let error { return reply(Self.listFailure(error)) }
			reply(.value((response?.mapItems ?? []).prefix(limit).map(Self.place)))
		}
	}

	private func complete(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let fragment = args.string("fragment"), !fragment.isEmpty else {
			return reply(.invalid("complete needs a fragment."))
		}
		let completer = MapsCompleter()
		let key = ObjectIdentifier(completer)
		completers[key] = completer
		NativeCancellation.track(args) { completer.cancel() }
		completer.start(fragment: fragment, near: Self.coordinate(args.object("near"))) { [weak self] result in
			self?.completers.removeValue(forKey: key)
			switch result {
			case .success(let completions):
				self?.remember(completions)
				reply(
					.value(
						completions.map { completion -> [String: Any] in
							["title": completion.title, "subtitle": completion.subtitle]
						}))
			case .failure(let error):
				reply(error is CancellationError ? .aborted("maps.complete was aborted.") : Self.listFailure(error))
			}
		}
	}

	private func remember(_ completions: [MKLocalSearchCompletion]) {
		if recent.count > 500 { recent.removeAll() }
		for completion in completions { recent[Self.completionKey(completion.title, completion.subtitle)] = completion }
	}

	private func resolve(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let title = args.string("title"), !title.isEmpty else {
			return reply(.invalid("resolve needs a completion with a title."))
		}
		let subtitle = args.string("subtitle") ?? ""
		let request: MKLocalSearch.Request
		if let completion = recent[Self.completionKey(title, subtitle)] {
			request = MKLocalSearch.Request(completion: completion)
		} else {
			request = MKLocalSearch.Request()
			request.naturalLanguageQuery = subtitle.isEmpty ? title : "\(title), \(subtitle)"
		}
		let search = MKLocalSearch(request: request)
		NativeCancellation.track(args) { search.cancel() }
		search.start { response, error in
			if let error { return reply(Self.failure(error)) }
			guard let item = response?.mapItems.first else { return reply(Self.notFound("Maps found no place for it.")) }
			reply(.value(Self.place(item)))
		}
	}

	private func geocode(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let address = args.string("address"), !address.isEmpty else {
			return reply(.invalid("geocode needs an address."))
		}
		if #available(macOS 26, *) {
			guard let request = MKGeocodingRequest(addressString: address) else { return reply(.value([])) }
			NativeCancellation.track(args) { request.cancel() }
			request.getMapItems { items, error in
				if let error { return reply(Self.listFailure(error)) }
				reply(.value((items ?? []).map(Self.place)))
			}
			return
		}
		let geocoder = CLGeocoder()
		NativeCancellation.track(args) { geocoder.cancelGeocode() }
		geocoder.geocodeAddressString(address) { placemarks, error in
			if let error { return reply(Self.listFailure(error)) }
			reply(.value((placemarks ?? []).map { Self.place(MKMapItem(placemark: MKPlacemark(placemark: $0))) }))
		}
	}

	private func reverseGeocode(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let point = Self.coordinate(args) else {
			return reply(.invalid("reverseGeocode needs a latitude and a longitude."))
		}
		let location = CLLocation(latitude: point.latitude, longitude: point.longitude)
		let missing = Self.notFound("No address covers that point.")
		if #available(macOS 26, *) {
			guard let request = MKReverseGeocodingRequest(location: location) else { return reply(missing) }
			NativeCancellation.track(args) { request.cancel() }
			request.getMapItems { items, error in
				if let error { return reply(Self.failure(error)) }
				reply(items?.first.map { .value(Self.place($0)) } ?? missing)
			}
			return
		}
		let geocoder = CLGeocoder()
		NativeCancellation.track(args) { geocoder.cancelGeocode() }
		geocoder.reverseGeocodeLocation(location) { placemarks, error in
			if let error { return reply(Self.failure(error)) }
			reply(placemarks?.first.map { .value(Self.place(MKMapItem(placemark: MKPlacemark(placemark: $0)))) } ?? missing)
		}
	}

	/// The request between `from` and `to` by `transport`, or why the arguments are wrong.
	private func routeRequest(_ method: String, _ args: NativeArgs) -> Swift.Result<MKDirections.Request, MapsInvalidArguments> {
		guard let from = Self.coordinate(args.object("from")), let to = Self.coordinate(args.object("to")) else {
			return .failure(MapsInvalidArguments(message: "\(method) needs from and to, each with a latitude and a longitude."))
		}
		guard let transport = Self.transport(args.string("transport") ?? "automobile") else {
			return .failure(MapsInvalidArguments(message: "transport is automobile, walking or transit."))
		}
		let request = MKDirections.Request()
		request.source = MKMapItem(placemark: MKPlacemark(coordinate: from))
		request.destination = MKMapItem(placemark: MKPlacemark(coordinate: to))
		request.transportType = transport
		return .success(request)
	}

	private func directions(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let request: MKDirections.Request
		switch routeRequest("directions", args) {
		case .success(let built): request = built
		case .failure(let error): return reply(.invalid(error.message))
		}
		let alternatives = args.bool("alternatives") ?? false
		request.requestsAlternateRoutes = alternatives
		let directions = MKDirections(request: request)
		NativeCancellation.track(args) { directions.cancel() }
		directions.calculate { response, error in
			if let error { return reply(Self.listFailure(error)) }
			let routes = response?.routes ?? []
			reply(.value((alternatives ? routes : Array(routes.prefix(1))).map(Self.route)))
		}
	}

	private func eta(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let request: MKDirections.Request
		switch routeRequest("eta", args) {
		case .success(let built): request = built
		case .failure(let error): return reply(.invalid(error.message))
		}
		let directions = MKDirections(request: request)
		NativeCancellation.track(args) { directions.cancel() }
		directions.calculateETA { response, error in
			if let error { return reply(Self.failure(error)) }
			guard let response else { return reply(Self.notFound("No route was found.")) }
			let format = ISO8601DateFormatter()
			reply(
				.value([
					"distance": response.distance,
					"duration": response.expectedTravelTime,
					"departure": format.string(from: response.expectedDepartureDate),
					"arrival": format.string(from: response.expectedArrivalDate),
				]))
		}
	}

	private func snapshot(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let markers = (args.objects("markers") ?? []).compactMap { marker -> (CLLocationCoordinate2D, [String: Any])? in
			Self.coordinate(marker).map { ($0, marker) }
		}
		let width = args.number("width") ?? 600
		let height = args.number("height") ?? 400
		guard width >= 1, height >= 1, width <= 4096, height <= 4096 else {
			return reply(.invalid("width and height are from 1 to 4096 points."))
		}
		let scale = args.number("scale") ?? 2
		guard scale >= 1, scale <= 4 else { return reply(.invalid("scale is from 1 to 4 pixels per point.")) }
		let radius = args.number("radius") ?? 1000
		guard radius > 0 else { return reply(.invalid("radius is a positive number of meters.")) }
		guard
			let rect = Self.snapshotRect(
				center: Self.coordinate(args.object("center")), markers: markers.map(\.0), radius: radius,
				aspect: width / height)
		else { return reply(.invalid("snapshot needs a center or at least one marker.")) }
		let options = MKMapSnapshotter.Options()
		options.mapRect = rect
		options.size = NSSize(width: width, height: height)
		switch args.string("appearance") {
		case "dark": options.appearance = NSAppearance(named: .darkAqua)
		case "light": options.appearance = NSAppearance(named: .aqua)
		default: break
		}
		let dark = (options.appearance ?? NSApp.effectiveAppearance).bestMatch(from: [.aqua, .darkAqua]) == .darkAqua
		let snapshotter = MKMapSnapshotter(options: options)
		NativeCancellation.track(args) { snapshotter.cancel() }
		snapshotter.start(with: .global(qos: .userInitiated)) { snapshot, error in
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

	/// The area a snapshot shows, at the picture's `aspect`: `radius` meters around `center`,
	/// or around the middle of the markers and widened until every marker fits with a margin.
	nonisolated static func snapshotRect(
		center: CLLocationCoordinate2D?, markers: [CLLocationCoordinate2D], radius: Double, aspect: Double
	) -> MKMapRect? {
		let points = markers.map(MKMapPoint.init)
		var rect: MKMapRect
		if let center {
			rect = square(around: MKMapPoint(center), radius: radius)
		} else {
			guard let first = points.first else { return nil }
			let bounds = points.dropFirst().reduce(MKMapRect(origin: first, size: MKMapSize(width: 0, height: 0))) {
				$0.union(MKMapRect(origin: $1, size: MKMapSize(width: 0, height: 0)))
			}
			let middle = MKMapPoint(x: bounds.midX, y: bounds.midY)
			let margin = max(bounds.width, bounds.height) * 0.15
			rect = square(around: middle, radius: radius).union(bounds.insetBy(dx: -margin, dy: -margin))
			let half = MKMapSize(width: max(middle.x - rect.minX, rect.maxX - middle.x), height: max(middle.y - rect.minY, rect.maxY - middle.y))
			rect = MKMapRect(x: middle.x - half.width, y: middle.y - half.height, width: half.width * 2, height: half.height * 2)
		}
		if rect.width / rect.height < aspect {
			let width = rect.height * aspect
			rect = MKMapRect(x: rect.midX - width / 2, y: rect.minY, width: width, height: rect.height)
		} else {
			let height = rect.width / aspect
			rect = MKMapRect(x: rect.minX, y: rect.midY - height / 2, width: rect.width, height: height)
		}
		return rect
	}

	/// A square `radius` meters from `point` to each edge.
	nonisolated private static func square(around point: MKMapPoint, radius: Double) -> MKMapRect {
		let side = radius * 2 * MKMapPointsPerMeterAtLatitude(point.coordinate.latitude)
		return MKMapRect(x: point.x - side / 2, y: point.y - side / 2, width: side, height: side)
	}

	private func open(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let mode = args.string("directions")
		guard mode.map({ Self.transport($0) != nil }) ?? true else {
			return reply(.invalid("directions is automobile, walking or transit."))
		}
		if let point = Self.coordinate(args) {
			let item = MKMapItem(placemark: MKPlacemark(coordinate: point))
			item.name = args.string("name")
			let launch = mode.map { [MKLaunchOptionsDirectionsModeKey: Self.launchMode($0)] }
			return reply(item.openInMaps(launchOptions: launch) ? .done : .error(code: "failed", message: "Maps did not open."))
		}
		guard let query = args.string("query"), !query.isEmpty,
			var components = URLComponents(string: "maps://")
		else { return reply(.invalid("open needs a latitude and a longitude, or a query.")) }
		if let mode {
			components.queryItems = [URLQueryItem(name: "daddr", value: query), URLQueryItem(name: "dirflg", value: Self.directionsFlag(mode))]
		} else {
			components.queryItems = [URLQueryItem(name: "q", value: query)]
		}
		guard let url = components.url else { return reply(.invalid("The query is not a valid URL part.")) }
		reply(NSWorkspace.shared.open(url) ? .done : .error(code: "failed", message: "Maps did not open."))
	}

	nonisolated private static func transport(_ name: String) -> MKDirectionsTransportType? {
		switch name {
		case "automobile": .automobile
		case "walking": .walking
		case "transit": .transit
		default: nil
		}
	}

	nonisolated private static func launchMode(_ name: String) -> String {
		switch name {
		case "walking": MKLaunchOptionsDirectionsModeWalking
		case "transit": MKLaunchOptionsDirectionsModeTransit
		default: MKLaunchOptionsDirectionsModeDriving
		}
	}

	/// The `dirflg` of a `maps://` link: `d` driving, `w` walking, `r` transit.
	nonisolated private static func directionsFlag(_ name: String) -> String {
		switch name {
		case "walking": "w"
		case "transit": "r"
		default: "d"
		}
	}

	nonisolated private static func completionKey(_ title: String, _ subtitle: String) -> String {
		"\(title)\u{1F}\(subtitle)"
	}

	/// A route as plain JSON, its steps without the empty first one MapKit adds.
	nonisolated private static func route(_ route: MKRoute) -> [String: Any] {
		var coordinates = [CLLocationCoordinate2D](repeating: kCLLocationCoordinate2DInvalid, count: route.polyline.pointCount)
		route.polyline.getCoordinates(&coordinates, range: NSRange(location: 0, length: route.polyline.pointCount))
		return [
			"name": route.name,
			"distance": route.distance,
			"duration": route.expectedTravelTime,
			"steps": route.steps.filter { !$0.instructions.isEmpty }.map { step -> [String: Any] in
				["instructions": step.instructions, "distance": step.distance]
			},
			"polyline": coordinates.map { [$0.latitude, $0.longitude] },
		]
	}

	nonisolated private static func notFound(_ message: String) -> NativeReply {
		.error(code: "not-found", message: message)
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

	/// MapKit's and Core Location's errors as the module's codes: `not-found` for no result,
	/// `offline` without a network, `throttled` when Apple limits the app's requests.
	nonisolated static func failure(_ error: Error) -> NativeReply {
		let nsError = error as NSError
		let message = nsError.localizedDescription
		if nsError.domain == MKErrorDomain {
			switch MKError.Code(rawValue: UInt(nsError.code)) {
			case .placemarkNotFound, .directionsNotFound:
				return .error(code: "not-found", message: message)
			case .serverFailure where message.lowercased().contains("throttl"):
				return .error(code: "throttled", message: message)
			case .loadingThrottled:
				return .error(code: "throttled", message: message)
			default: break
			}
		}
		switch (error as? CLError)?.code {
		case .geocodeFoundNoResult, .geocodeFoundPartialResult:
			return .error(code: "not-found", message: message)
		case .network:
			return .error(code: "offline", message: message)
		case .geocodeCanceled:
			return .aborted(message)
		default: break
		}
		if nsError.domain == NSURLErrorDomain {
			return .error(code: "offline", message: message)
		}
		return .error(code: "failed", message: message)
	}

	/// `failure` for a call that answers a list, where finding nothing is an empty list.
	nonisolated static func listFailure(_ error: Error) -> NativeReply {
		let reply = failure(error)
		if case .error(code: "not-found", _) = reply { return .value([Any]()) }
		return reply
	}
}

/// Why a call's arguments cannot make a request, as the `invalid` reply's message.
struct MapsInvalidArguments: Error {
	let message: String
}

/// One `MKLocalSearchCompleter` answering its first batch of completions, `[]` when none
/// arrive within five seconds, or `CancellationError` once cancelled.
@MainActor
final class MapsCompleter: NSObject, MKLocalSearchCompleterDelegate {
	private let completer = MKLocalSearchCompleter()
	private var done: ((Swift.Result<[MKLocalSearchCompletion], Error>) -> Void)?

	func start(
		fragment: String, near: CLLocationCoordinate2D?,
		_ done: @escaping (Swift.Result<[MKLocalSearchCompletion], Error>) -> Void
	) {
		self.done = done
		completer.delegate = self
		if let near {
			completer.region = MKCoordinateRegion(center: near, latitudinalMeters: 20_000, longitudinalMeters: 20_000)
		}
		completer.queryFragment = fragment
		DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in self?.finish(.success([])) }
	}

	func cancel() {
		finish(.failure(CancellationError()))
	}

	private func finish(_ result: Swift.Result<[MKLocalSearchCompletion], Error>) {
		guard let done else { return }
		self.done = nil
		completer.cancel()
		done(result)
	}

	nonisolated func completerDidUpdateResults(_ completer: MKLocalSearchCompleter) {
		MainActor.assumeIsolated { finish(.success(completer.results)) }
	}

	nonisolated func completer(_ completer: MKLocalSearchCompleter, didFailWithError error: Error) {
		MainActor.assumeIsolated { finish(.failure(error)) }
	}
}
