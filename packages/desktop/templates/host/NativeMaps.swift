/**
 * The `maps` module: Apple Maps search, completions, geocoding, directions and travel times
 * from MapKit, map pictures drawn with `MKMapSnapshotter`, live `MKMapView`s laid over page
 * elements, and places opened in the Maps app. None of it reads the Mac's own position.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import AppKit
import CoreLocation
import MapKit
import WebKit

final class MapsModule: NativeModule {
	let name = "maps"

	/// Completers waiting on their first answer, kept alive until it arrives.
	private var completers: [ObjectIdentifier: MapsCompleter] = [:]

	/// The completions `complete` answered lately, by title and subtitle, so `resolve`
	/// finds the exact place Maps meant; trimmed once it holds too many.
	private var recent: [String: MKLocalSearchCompletion] = [:]

	/// Live maps laid over page elements, by the id `attach` answered.
	private var overlays: [String: MapsOverlay] = [:]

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
		case "attach": attach(args, reply)
		case "update": update(args, reply)
		case "place": place(args, reply)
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

	/// Lays a live map over the calling page, kept until the call's signal aborts or the page
	/// loads another document; answers the id `update` and `place` take.
	private func attach(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let webView = Host.shared.callerView?.webView else {
			return reply(.error(code: "unavailable", message: "maps.attach runs in a page."))
		}
		if let problem = MapsOverlay.problem(args) { return reply(.invalid(problem)) }
		let id = UUID().uuidString.lowercased()
		let overlay = MapsOverlay(id: id, webView: webView)
		overlays[id] = overlay
		overlay.apply(args)
		overlay.place(args)
		NativeCancellation.track(args, ongoing: true) { [weak self] in self?.detach(id) }
		reply(.value(id))
	}

	private func update(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard let overlay = args.string("id").flatMap({ overlays[$0] }) else {
			return reply(Self.notFound("That map was removed."))
		}
		if let problem = MapsOverlay.problem(args) { return reply(.invalid(problem)) }
		overlay.apply(args)
		reply(.done)
	}

	/// Moves a map to its element's latest rectangle; a removed map is ignored, since the page
	/// may still send the frame it measured before its signal aborted.
	private func place(_ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		args.string("id").flatMap { overlays[$0] }?.place(args)
		reply(.done)
	}

	private func detach(_ id: String) {
		overlays.removeValue(forKey: id)?.remove()
	}

	/// Removes the maps laid over `webView`, whose page they belonged to, once it loads another
	/// document or closes.
	func detachAll(from webView: WKWebView) {
		for (id, overlay) in overlays where overlay.webView === webView || overlay.webView == nil {
			detach(id)
		}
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
	nonisolated static func color(_ name: String?) -> NSColor? {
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

/// An `MKMapView` inside a clipping frame laid over a page element. The page sends the
/// element's rectangle and its visible part in CSS pixels; the frame shows only the visible
/// part, so a map scrolled half out of its pane keeps its size and stays still.
@MainActor
final class MapsOverlay: NSObject, MKMapViewDelegate {
	let id: String
	private(set) weak var webView: WKWebView?
	private let frame = MapsFrame()
	private let map = MapsView()
	/// The center the page gave, kept so a later update of only the markers keeps framing it.
	private var center: CLLocationCoordinate2D?
	private var radius: Double = 1000
	private var markers: [MapsAnnotation] = []
	private var routes: [MapsRoute] = []

	init(id: String, webView: WKWebView) {
		self.id = id
		self.webView = webView
		super.init()
		map.delegate = self
		map.showsZoomControls = true
		frame.addSubview(map)
		frame.isHidden = true
		webView.addSubview(frame)
	}

	/// Why the map options are wrong, or `nil` when MapKit can draw them.
	static func problem(_ args: NativeArgs) -> String? {
		if args["center"] != nil, MapsModule.coordinate(args.object("center")) == nil {
			return "center needs a latitude and a longitude."
		}
		if let radius = args.number("radius"), radius <= 0 { return "radius is a positive number of meters." }
		for marker in args.objects("markers") ?? [] where MapsModule.coordinate(marker) == nil {
			return "Every marker needs a latitude and a longitude."
		}
		if let appearance = args.string("appearance"), appearance != "light", appearance != "dark" {
			return "appearance is light or dark."
		}
		return nil
	}

	/// Applies the options `args` names and leaves the rest as they were; new markers, routes,
	/// a center or a radius frame the map again.
	func apply(_ args: NativeArgs) {
		if args["center"] != nil { center = MapsModule.coordinate(args.object("center")) }
		if let radius = args.number("radius") { self.radius = radius }
		if let list = args.objects("markers") {
			map.removeAnnotations(markers)
			markers = list.compactMap(MapsAnnotation.init)
			map.addAnnotations(markers)
		}
		if let list = args.objects("routes") {
			map.removeOverlays(routes)
			routes = list.compactMap(MapsRoute.make)
			map.addOverlays(routes, level: .aboveRoads)
		}
		if let appearance = args.string("appearance") {
			map.appearance = NSAppearance(named: appearance == "dark" ? .darkAqua : .aqua)
		} else if args.keys.contains("appearance") {
			map.appearance = nil
		}
		if let interactive = args.bool("interactive") { map.interactive = interactive }
		if ["center", "radius", "markers", "routes"].contains(where: args.keys.contains) { frameMap() }
	}

	/// Puts the frame over the visible part of the element, from the page's `rect` and `clip`
	/// in CSS pixels, with the element's corner `radius` while all of it shows, and hides it
	/// while `hidden` or when nothing of the element shows.
	func place(_ args: NativeArgs) {
		guard let webView, let rect = Self.rect(args.object("rect")) else { return }
		let clip = Self.rect(args.object("clip")) ?? rect
		let scale = webView.pageZoom * webView.magnification
		let visible = clip.intersection(rect)
		frame.isHidden = args.bool("hidden") == true || visible.isEmpty
		guard !frame.isHidden else { return }
		let top = visible.minY * scale
		let height = visible.height * scale
		let previous = map.bounds.size
		frame.frame = NSRect(
			x: visible.minX * scale, y: webView.isFlipped ? top : webView.bounds.height - top - height,
			width: visible.width * scale, height: height)
		map.frame = NSRect(
			x: (rect.minX - visible.minX) * scale, y: (rect.minY - visible.minY) * scale,
			width: rect.width * scale, height: rect.height * scale)
		let whole = visible.size == rect.size
		frame.layer?.cornerRadius = whole ? (args.number("radius") ?? 0) * scale : 0
		if previous == .zero { frameMap() }
	}

	func remove() {
		map.delegate = nil
		frame.removeFromSuperview()
	}

	/// Shows `radius` meters around the center, or every marker and route when there is no
	/// center; waits for the first `place`, since MapKit fits a region to the view's size.
	private func frameMap() {
		let size = map.bounds.size
		guard size.width > 0, size.height > 0 else { return }
		let points = markers.map(\.coordinate) + routes.flatMap(\.coordinates)
		guard
			let rect = MapsModule.snapshotRect(
				center: center, markers: points, radius: radius, aspect: size.width / size.height)
		else { return }
		map.setVisibleMapRect(rect, animated: false)
	}

	/// The CSS rectangle in `object`, with `x`, `y`, `width` and `height`.
	private static func rect(_ object: [String: Any]?) -> NSRect? {
		guard let object, let x = object.number("x"), let y = object.number("y"),
			let width = object.number("width"), let height = object.number("height")
		else { return nil }
		return NSRect(x: x, y: y, width: max(0, width), height: max(0, height))
	}

	/// Tells the page's element, through the global `maps.attach` installs.
	private func dispatch(_ type: String, _ detail: [String: Any]) {
		webView?.callAsyncJavaScript(
			"globalThis.__sdxcMapEvent?.(id, type, detail);",
			arguments: ["id": id, "type": type, "detail": detail],
			in: nil,
			in: .page
		) { _ in }
	}

	nonisolated func mapView(_ mapView: MKMapView, viewFor annotation: MKAnnotation) -> MKAnnotationView? {
		MainActor.assumeIsolated {
			guard let annotation = annotation as? MapsAnnotation else { return nil }
			let view =
				mapView.dequeueReusableAnnotationView(withIdentifier: "marker") as? MKMarkerAnnotationView
				?? MKMarkerAnnotationView(annotation: annotation, reuseIdentifier: "marker")
			view.annotation = annotation
			view.markerTintColor = annotation.color
			view.titleVisibility = .adaptive
			return view
		}
	}

	nonisolated func mapView(_ mapView: MKMapView, rendererFor overlay: MKOverlay) -> MKOverlayRenderer {
		MainActor.assumeIsolated {
			guard let route = overlay as? MapsRoute else { return MKOverlayRenderer(overlay: overlay) }
			let renderer = MKPolylineRenderer(polyline: route)
			renderer.strokeColor = route.color
			renderer.lineWidth = route.width
			return renderer
		}
	}

	/// A selected marker with an `id` reaches the page as `map:select`; the selection is
	/// cleared, so tapping the same marker again reports it again.
	nonisolated func mapView(_ mapView: MKMapView, didSelect view: MKAnnotationView) {
		MainActor.assumeIsolated {
			guard let marker = view.annotation as? MapsAnnotation, let markerId = marker.id else { return }
			dispatch("map:select", ["id": markerId])
			mapView.deselectAnnotation(marker, animated: false)
		}
	}

	nonisolated func mapView(_ mapView: MKMapView, regionDidChangeAnimated animated: Bool) {
		MainActor.assumeIsolated {
			let rect = mapView.visibleMapRect
			let middle = MKMapPoint(x: rect.midX, y: rect.midY)
			let radius = min(
				middle.distance(to: MKMapPoint(x: rect.minX, y: rect.midY)),
				middle.distance(to: MKMapPoint(x: rect.midX, y: rect.minY)))
			dispatch(
				"map:region",
				[
					"center": ["latitude": middle.coordinate.latitude, "longitude": middle.coordinate.longitude],
					"radius": radius,
				])
		}
	}
}

/// The clipping view a map sits in, flipped so the map's offset reads as the page's.
final class MapsFrame: NSView {
	override var isFlipped: Bool { true }

	override init(frame: NSRect) {
		super.init(frame: frame)
		wantsLayer = true
		layer?.masksToBounds = true
	}

	required init?(coder: NSCoder) { nil }
}

/// A map whose scroll wheel scrolls the page while it is not interactive.
final class MapsView: MKMapView {
	var interactive = true {
		didSet {
			isZoomEnabled = interactive
			isScrollEnabled = interactive
			isRotateEnabled = interactive
			isPitchEnabled = interactive
			showsZoomControls = interactive
		}
	}

	override func scrollWheel(with event: NSEvent) {
		if interactive { super.scrollWheel(with: event) } else { superview?.superview?.scrollWheel(with: event) }
	}
}

/// A marker from the page: a tinted pin with its title, and the `id` a tap reports.
final class MapsAnnotation: NSObject, MKAnnotation {
	let coordinate: CLLocationCoordinate2D
	let title: String?
	let id: String?
	let color: NSColor

	init?(_ marker: [String: Any]) {
		guard let coordinate = MapsModule.coordinate(marker) else { return nil }
		self.coordinate = coordinate
		title = marker.string("title")
		id = marker.string("id")
		color = MapsModule.color(marker.string("color")) ?? .systemRed
	}
}

/// A route line from the page's `polyline` of `[latitude, longitude]` pairs.
final class MapsRoute: MKPolyline {
	private(set) var color: NSColor = .systemBlue
	private(set) var width: CGFloat = 5
	private(set) var coordinates: [CLLocationCoordinate2D] = []

	/// The route in `object`, or `nil` when its polyline has fewer than two points.
	static func make(_ object: [String: Any]) -> MapsRoute? {
		let pairs = (object["polyline"] as? [[NSNumber]]) ?? []
		let points = pairs.compactMap { pair -> CLLocationCoordinate2D? in
			guard pair.count == 2 else { return nil }
			let point = CLLocationCoordinate2D(latitude: pair[0].doubleValue, longitude: pair[1].doubleValue)
			return CLLocationCoordinate2DIsValid(point) ? point : nil
		}
		guard points.count >= 2 else { return nil }
		let route = MapsRoute(coordinates: points, count: points.count)
		route.coordinates = points
		route.color = MapsModule.color(object.string("color")) ?? .systemBlue
		route.width = CGFloat(object.number("width") ?? 5)
		return route
	}
}
