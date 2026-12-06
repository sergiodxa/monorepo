/**
 * The `pdf` module: a PDF's metadata and outline, its text page by page, a page drawn as
 * a PNG, and several PDFs merged into one, all through PDFKit. Pages are numbered from 1,
 * the way a reader counts them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import PDFKit

final class PDFModule: NativeModule {
	let name = "pdf"

	private static let methods: Set<String> = ["info", "text", "render", "merge"]

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard Self.methods.contains(method) else { return reply(.unknown(name, method)) }
		DispatchQueue.global(qos: .userInitiated).async {
			reply(Self.run(method, args))
		}
	}

	nonisolated private static func run(_ method: String, _ args: NativeArgs) -> NativeReply {
		if method == "merge" { return merge(args) }
		guard let path = args.string("path") else { return .invalid("\(method) needs a path.") }
		let url = expandedFileURL(path)
		guard FileManager.default.fileExists(atPath: url.path) else {
			return .error(code: "not-found", message: "There is no file at \(path).")
		}
		guard let document = PDFDocument(url: url) else {
			return .error(code: "invalid", message: "\(path) is not a PDF.")
		}
		if document.isLocked, let password = args.string("password") { document.unlock(withPassword: password) }
		if document.isLocked { return .error(code: "locked", message: "\(path) needs a password.") }
		switch method {
		case "info":
			let attributes = document.documentAttributes ?? [:]
			func attribute(_ key: PDFDocumentAttribute) -> Any {
				(attributes[key] as? String).map { $0 as Any } ?? NSNull()
			}
			return .value([
				"pages": document.pageCount,
				"title": attribute(.titleAttribute),
				"author": attribute(.authorAttribute),
				"subject": attribute(.subjectAttribute),
				"creator": attribute(.creatorAttribute),
				"encrypted": document.isEncrypted,
				"outline": document.outlineRoot.map { outline(document, $0) } ?? [],
			])
		case "text":
			let wanted = (args["pages"] as? [NSNumber])?.map(\.intValue) ?? Array(1...max(1, document.pageCount))
			return .value(
				wanted.compactMap { number -> [String: Any]? in
					guard let page = document.page(at: number - 1) else { return nil }
					return ["page": number, "text": page.string ?? ""]
				})
		case "render":
			let number = args.int("page") ?? 1
			guard let page = document.page(at: number - 1) else {
				return .error(code: "not-found", message: "The PDF has no page \(number).")
			}
			let bounds = page.bounds(for: .cropBox)
			let width = args.number("width") ?? Double(bounds.width)
			guard width >= 1, width <= 8192, bounds.width > 0 else { return .invalid("width is from 1 to 8192 points.") }
			let height = width * Double(bounds.height / bounds.width)
			let scale = min(4, max(1, args.number("scale") ?? 2))
			let png = NativeImage.render(width: width, height: height, scale: scale) { context in
				context.setFillColor(CGColor(gray: 1, alpha: 1))
				context.fill(CGRect(x: 0, y: 0, width: width, height: height))
				context.scaleBy(x: CGFloat(width) / bounds.width, y: CGFloat(width) / bounds.width)
				page.draw(with: .cropBox, to: context)
			}
			return png.map { .value($0) } ?? .error(code: "failed", message: "The page could not be drawn.")
		default:
			return .unknown("pdf", method)
		}
	}

	nonisolated private static func merge(_ args: NativeArgs) -> NativeReply {
		guard let paths = args.strings("paths"), !paths.isEmpty, let out = args.string("out") else {
			return .invalid("merge needs paths and out.")
		}
		let merged = PDFDocument()
		for path in paths {
			guard let document = PDFDocument(url: expandedFileURL(path)) else {
				return .error(code: "not-found", message: "\(path) is missing or is not a PDF.")
			}
			if document.isLocked { return .error(code: "locked", message: "\(path) needs a password.") }
			for index in 0..<document.pageCount {
				guard let page = document.page(at: index)?.copy() as? PDFPage else { continue }
				merged.insert(page, at: merged.pageCount)
			}
		}
		guard merged.write(to: expandedFileURL(out)) else {
			return .error(code: "failed", message: "The merged PDF could not be written to \(out).")
		}
		return .value(["path": expandedFileURL(out).path, "pages": merged.pageCount])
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
