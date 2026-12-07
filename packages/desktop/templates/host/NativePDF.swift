/**
 * The `pdf` module: a PDF's pages and metadata, its outline, text and search matches, a
 * page drawn as a PNG, pages extracted or merged into a new file, and the file's bytes,
 * all through PDFKit. Pages are numbered from 1, the way a reader counts them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import PDFKit

final class PDFModule: NativeModule {
	let name = "pdf"

	private static let methods: Set<String> = [
		"open", "outline", "text", "render", "search", "extract", "data", "merge",
	]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard Self.methods.contains(method) else { return reply(.unknown(name, method)) }
		let job = PDFJob()
		NativeCancellation.track(args) { job.cancel() }
		DispatchQueue.global(qos: .userInitiated).async {
			let answer = Self.run(method, args, job)
			reply(job.isCancelled ? .aborted("pdf.\(method) was aborted.") : answer)
		}
	}

	/// The reason a call could not go on, as the reply it answers.
	private struct Failure: Error {
		let reply: NativeReply
	}

	nonisolated private static func run(_ method: String, _ args: NativeArgs, _ job: PDFJob) -> NativeReply {
		do {
			if method == "merge" { return try merge(args, job) }
			guard let path = args.string("path") else { return .invalid("\(method) needs a path.") }
			let document = try load(path, password: args.string("password"))
			switch method {
			case "open":
				return .value(describe(document, url: expandedFileURL(path)))
			case "outline":
				return .value(document.outlineRoot.map { outline(document, $0) } ?? [])
			case "text":
				let wanted = try pageNumbers(args["pages"], in: document) ?? Array(stride(from: 1, through: document.pageCount, by: 1))
				var pages: [[String: Any]] = []
				for number in wanted {
					if job.isCancelled { break }
					pages.append(["page": number, "text": try page(number, in: document).string ?? ""])
				}
				return .value(pages)
			case "render":
				return try render(document, args)
			case "search":
				return try search(document, args, job)
			case "extract":
				guard let numbers = try pageNumbers(args["pages"], in: document), !numbers.isEmpty, let out = args.string("out") else {
					return .invalid("extract needs pages and out.")
				}
				let extracted = PDFDocument()
				for number in numbers {
					if job.isCancelled { return .aborted("pdf.extract was aborted.") }
					guard let copy = try page(number, in: document).copy() as? PDFPage else { continue }
					extracted.insert(copy, at: extracted.pageCount)
				}
				return try write(extracted, to: out)
			case "data":
				guard let data = try? Data(contentsOf: expandedFileURL(path)) else {
					return .error(code: "not-found", message: "There is no file at \(path).")
				}
				return .value(data.base64EncodedString())
			default:
				return .unknown("pdf", method)
			}
		} catch let failure as Failure {
			return failure.reply
		} catch {
			return .error(code: "failed", message: error.localizedDescription)
		}
	}

	/// The PDF at `path`, unlocked with `password`: `not-found` for a missing file, `invalid`
	/// for one that is not a PDF, and `locked` when it needs a password or the one given is wrong.
	nonisolated private static func load(_ path: String, password: String?) throws -> PDFDocument {
		let url = expandedFileURL(path)
		guard FileManager.default.fileExists(atPath: url.path) else {
			throw Failure(reply: .error(code: "not-found", message: "There is no file at \(path)."))
		}
		guard let document = PDFDocument(url: url) else {
			throw Failure(reply: .invalid("\(path) is not a PDF."))
		}
		if document.isLocked, let password { document.unlock(withPassword: password) }
		if document.isLocked {
			let message = password == nil ? "\(path) needs a password." : "The password for \(path) is wrong."
			throw Failure(reply: .error(code: "locked", message: message))
		}
		return document
	}

	/// Page `number` of `document`, failing with `out-of-range` below 1 or past the last page,
	/// so PDFKit never receives an index outside the document.
	nonisolated private static func page(_ number: Int, in document: PDFDocument) throws -> PDFPage {
		guard number >= 1, number <= document.pageCount, let page = document.page(at: number - 1) else {
			throw Failure(
				reply: .error(
					code: "out-of-range", message: "Page \(number) is outside 1 to \(document.pageCount)."))
		}
		return page
	}

	/// `value` as page numbers, each checked against `document`; `nil` when the call sent none.
	nonisolated private static func pageNumbers(_ value: Any?, in document: PDFDocument) throws -> [Int]? {
		guard let value else { return nil }
		guard let numbers = value as? [NSNumber] else { throw Failure(reply: .invalid("pages is a list of page numbers.")) }
		let pages = numbers.map(\.intValue)
		for number in pages { _ = try page(number, in: document) }
		return pages
	}

	/// The page's crop box in points, width and height swapped for a page turned a quarter.
	nonisolated private static func size(of page: PDFPage) -> CGSize {
		let bounds = page.bounds(for: .cropBox)
		return page.rotation % 180 == 0 ? bounds.size : CGSize(width: bounds.height, height: bounds.width)
	}

	/// What `open` answers, and `extract` and `merge` for the file they wrote.
	nonisolated private static func describe(_ document: PDFDocument, url: URL) -> [String: Any] {
		let attributes = document.documentAttributes ?? [:]
		func string(_ key: PDFDocumentAttribute) -> Any {
			(attributes[key] as? String).map { $0 as Any } ?? NSNull()
		}
		func date(_ key: PDFDocumentAttribute) -> Any {
			(attributes[key] as? Date).map { ISO8601DateFormatter().string(from: $0) as Any } ?? NSNull()
		}
		let keywords: [String] =
			(attributes[PDFDocumentAttribute.keywordsAttribute] as? [String])
			?? (attributes[PDFDocumentAttribute.keywordsAttribute] as? String).map {
				$0.split(whereSeparator: { $0 == "," || $0 == ";" }).map { $0.trimmingCharacters(in: .whitespaces) }
					.filter { !$0.isEmpty }
			} ?? []
		let pages = (0..<document.pageCount).compactMap { index -> [String: Any]? in
			guard let page = document.page(at: index) else { return nil }
			let size = size(of: page)
			return [
				"number": index + 1,
				"label": page.label.map { $0 as Any } ?? NSNull(),
				"width": Double(size.width),
				"height": Double(size.height),
			]
		}
		return [
			"path": url.path,
			"pages": pages,
			"title": string(.titleAttribute),
			"author": string(.authorAttribute),
			"subject": string(.subjectAttribute),
			"creator": string(.creatorAttribute),
			"producer": string(.producerAttribute),
			"keywords": keywords,
			"created": date(.creationDateAttribute),
			"modified": date(.modificationDateAttribute),
			"encrypted": document.isEncrypted,
		]
	}

	/// Page `page` drawn on white at `width` points and `scale` pixels per point, as base64 PNG.
	nonisolated private static func render(_ document: PDFDocument, _ args: NativeArgs) throws -> NativeReply {
		guard let number = args.int("page") else { return .invalid("render needs a page.") }
		let page = try page(number, in: document)
		let natural = size(of: page)
		let width = args.number("width") ?? Double(natural.width)
		guard width >= 1, width <= 8192, natural.width > 0 else { return .invalid("width is from 1 to 8192 points.") }
		let ratio = CGFloat(width) / natural.width
		let height = Double(natural.height * ratio)
		let scale = min(4, max(1, args.number("scale") ?? 2))
		let png = NativeImage.render(width: width, height: height, scale: scale) { context in
			context.setFillColor(CGColor(gray: 1, alpha: 1))
			context.fill(CGRect(x: 0, y: 0, width: width, height: height))
			context.scaleBy(x: ratio, y: ratio)
			page.draw(with: .cropBox, to: context)
		}
		return png.map { .value($0) } ?? .error(code: "failed", message: "The page could not be drawn.")
	}

	/// Each place `query` appears, in page order, up to `limit`, with up to 40 characters of
	/// text on each side of the match.
	nonisolated private static func search(_ document: PDFDocument, _ args: NativeArgs, _ job: PDFJob) throws -> NativeReply {
		guard let query = args.string("query"), !query.isEmpty else { return .invalid("search needs a query.") }
		let limit = args.int("limit") ?? 100
		guard limit >= 1 else { return .invalid("limit is 1 or more.") }
		let options: NSString.CompareOptions = args.bool("caseSensitive") == true ? [] : [.caseInsensitive]
		var matches: [[String: Any]] = []
		var last: PDFSelection?
		while matches.count < limit, !job.isCancelled,
			let found = document.findString(query, fromSelection: last, withOptions: options)
		{
			last = found
			guard let page = found.pages.first else { continue }
			let context = found.copy() as? PDFSelection ?? found
			context.extend(atStart: 40)
			context.extend(atEnd: 40)
			matches.append([
				"page": document.index(for: page) + 1,
				"text": found.string ?? query,
				"context": (context.string ?? "").replacingOccurrences(of: "\n", with: " "),
			])
		}
		return .value(matches)
	}

	/// Every page of `sources`, each a `path` with an optional `password`, joined at `out`.
	nonisolated private static func merge(_ args: NativeArgs, _ job: PDFJob) throws -> NativeReply {
		guard let sources = args["sources"] as? [[String: Any]], !sources.isEmpty, let out = args.string("out") else {
			return .invalid("merge needs sources and out.")
		}
		let merged = PDFDocument()
		for source in sources {
			guard let path = source["path"] as? String else { return .invalid("Each merge source needs a path.") }
			let document = try load(path, password: source["password"] as? String)
			for index in 0..<document.pageCount {
				if job.isCancelled { return .aborted("pdf.merge was aborted.") }
				guard let copy = document.page(at: index)?.copy() as? PDFPage else { continue }
				merged.insert(copy, at: merged.pageCount)
			}
		}
		return try write(merged, to: out)
	}

	/// Writes `document` to `out`, replacing any file there, and describes what it wrote.
	nonisolated private static func write(_ document: PDFDocument, to out: String) throws -> NativeReply {
		let url = expandedFileURL(out)
		guard document.write(to: url) else {
			return .error(code: "failed", message: "The PDF could not be written to \(out).")
		}
		return .value(describe(document, url: url))
	}

	/// The outline's children as `{ title, page, children }`, `page` `null` for an entry
	/// that points nowhere in the document.
	nonisolated private static func outline(_ document: PDFDocument, _ node: PDFOutline) -> [[String: Any]] {
		(0..<node.numberOfChildren).compactMap { index -> [String: Any]? in
			guard let child = node.child(at: index) else { return nil }
			let page = child.destination?.page.map { document.index(for: $0) + 1 }
			return [
				"title": child.label ?? "",
				"page": page.map { $0 as Any } ?? NSNull(),
				"children": outline(document, child),
			]
		}
	}
}

/// One pdf call's cancellation, set from the main thread when the signal aborts and read
/// between pages on the worker queue.
private final class PDFJob: @unchecked Sendable {
	private let lock = NSLock()
	private var cancelled = false

	var isCancelled: Bool {
		lock.lock()
		defer { lock.unlock() }
		return cancelled
	}

	func cancel() {
		lock.lock()
		cancelled = true
		lock.unlock()
	}
}
