/**
 * The `sqlite` module: SQLite databases in the app's Application Support folder, one file
 * per name, kept open and used from one serial queue so statements from concurrent requests
 * never interleave. Blobs cross as `{ blob: base64 }` and integers past ±2^53 as `{ bigint }`;
 * `begin` holds a database for one transaction until it commits, rolls back or times out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Cocoa
import SQLite3

/// SQLite copies bound text and blobs at once, so the buffers may go away after binding.
private let SQLITE_TRANSIENT = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

/// A SQLite failure, with the library's message.
private struct SQLiteError: Error {
	let code: String
	let message: String
}

/// A call made with a signal: once aborted it is skipped, and a transaction it began rolls back.
private final class Ticket: @unchecked Sendable {
	var aborted = false
	var began: String?
}

/// The open connections by database name, touched only on `SQLiteModule.queue`.
private final class Connections: @unchecked Sendable {
	var open: [String: OpaquePointer] = [:]
	/// The transaction holding each database, by database name.
	var holders: [String: Holder] = [:]
	/// Calls that arrived while another transaction held their database, oldest first.
	var waiting: [String: [() -> Void]] = [:]
	var counter = 0
}

/// An open transaction: its id, and how long it may sit without a statement.
private final class Holder: @unchecked Sendable {
	let id: String
	let timeout: TimeInterval
	var lastUsed = Date()

	init(id: String, timeout: TimeInterval) {
		self.id = id
		self.timeout = timeout
	}
}

final class SQLiteModule: NativeModule {
	let name = "sqlite"

	/// Every statement runs here, one at a time, off the main thread.
	nonisolated private static let queue = DispatchQueue(label: "sdxc.desktop.sqlite")
	nonisolated private static let connections = Connections()

	/// A database name is a file name: letters, digits, dots, dashes and underscores.
	nonisolated private static let validName = try! NSRegularExpression(
		pattern: "^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$")

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		let methods = [
			"query", "exec", "batch", "close", "path", "remove", "begin", "commit", "rollback",
		]
		if method == "list" {
			return Self.queue.async { reply(Self.list()) }
		}
		guard methods.contains(method) else {
			return reply(.unknown(name, method))
		}
		guard let database = args.string("database"), Self.isValid(database) else {
			return reply(.invalid("\(method) needs a database name of letters, digits, . - and _."))
		}
		let sql = args.string("sql")
		let values = args["values"] as? [Any] ?? []
		let statements = args.objects("statements") ?? []
		let transaction = args.string("transaction")
		let timeout = (args.number("timeout") ?? 15_000) / 1000
		if method == "begin" || method == "commit" || method == "rollback" {
			ServerReload.watch(name) { Self.queue.async { Self.rollbackAll() } }
		}
		let ticket = Ticket()
		NativeCancellation.track(args) { Self.queue.async { Self.abort(database, ticket) } }
		Self.queue.async {
			Self.admit(database, transaction, reply) {
				guard !ticket.aborted else { return reply(.aborted("sqlite.\(method) was aborted.")) }
				do {
					switch method {
					case "begin":
						let began = try Self.begin(database, timeout: timeout)
						ticket.began = Self.connections.holders[database]?.id
						reply(began)
					case "commit", "rollback":
						guard let transaction else { return reply(.invalid("\(method) needs a transaction.")) }
						reply(try Self.end(database, transaction, commit: method == "commit"))
					default:
						reply(
							try Self.run(
								method, database, sql: sql, values: values, statements: statements,
								inTransaction: transaction != nil))
					}
				} catch let error as SQLiteError {
					reply(.error(code: error.code, message: error.message))
				} catch {
					reply(.error(code: "failed", message: error.localizedDescription))
				}
			}
		}
	}

	/// Marks `ticket` aborted, so its call is skipped once admitted, and rolls back the
	/// transaction it began, which its caller gave up on before the id arrived.
	nonisolated private static func abort(_ database: String, _ ticket: Ticket) {
		ticket.aborted = true
		if let began = ticket.began { _ = try? end(database, began, commit: false) }
	}

	/// The database names in the app's Databases folder, sorted.
	nonisolated private static func list() -> NativeReply {
		do {
			let folder = try folderURL()
			let files = try FileManager.default.contentsOfDirectory(atPath: folder.path)
			let names = files.filter { $0.hasSuffix(".sqlite") }.map { String($0.dropLast(7)) }
			return .value(names.filter(isValid).sorted())
		} catch {
			return .error(code: "failed", message: error.localizedDescription)
		}
	}

	/// Runs `work` now when its call may touch `database`: a call inside the holding
	/// transaction, or any call while none holds it. Others wait for the transaction to end;
	/// a call naming a transaction that already ended fails with `ended`.
	nonisolated private static func admit(
		_ database: String, _ transaction: String?, _ reply: (NativeReply) -> Void,
		_ work: @escaping () -> Void
	) {
		let holder = connections.holders[database]
		if let transaction {
			guard holder?.id == transaction else {
				return reply(
					.error(
						code: "ended",
						message: "The transaction already ended: committed, rolled back or timed out."))
			}
			holder?.lastUsed = Date()
			return work()
		}
		if holder != nil {
			connections.waiting[database, default: []].append(work)
		} else {
			work()
		}
	}

	/// Starts a transaction on `database` and holds it, answering the transaction's id.
	nonisolated private static func begin(_ database: String, timeout: TimeInterval) throws
		-> NativeReply
	{
		let db = try connection(database)
		try check(db, sqlite3_exec(db, "BEGIN IMMEDIATE", nil, nil, nil))
		connections.counter += 1
		let holder = Holder(id: "tx\(connections.counter)", timeout: max(timeout, 0.1))
		connections.holders[database] = holder
		expire(database, holder)
		return .value(holder.id)
	}

	/// Rolls the transaction back once it sits `timeout` without a statement.
	nonisolated private static func expire(_ database: String, _ holder: Holder) {
		let due = holder.lastUsed.addingTimeInterval(holder.timeout)
		queue.asyncAfter(deadline: .now() + max(due.timeIntervalSinceNow, 0.01)) {
			guard connections.holders[database] === holder else { return }
			guard holder.lastUsed.addingTimeInterval(holder.timeout) <= Date() else {
				return expire(database, holder)
			}
			Log.write("sqlite: \(database) transaction \(holder.id) timed out; rolling back")
			_ = try? end(database, holder.id, commit: false)
		}
	}

	/// Commits or rolls back `transaction`, frees the database and runs the calls it held up.
	nonisolated private static func end(_ database: String, _ transaction: String, commit: Bool)
		throws -> NativeReply
	{
		guard connections.holders[database]?.id == transaction else {
			return .error(code: "ended", message: "The transaction already ended.")
		}
		let db = try connection(database)
		var failure: Error?
		do {
			try check(db, sqlite3_exec(db, commit ? "COMMIT" : "ROLLBACK", nil, nil, nil))
		} catch {
			if commit { sqlite3_exec(db, "ROLLBACK", nil, nil, nil) }
			failure = error
		}
		connections.holders[database] = nil
		var queued = connections.waiting.removeValue(forKey: database) ?? []
		while !queued.isEmpty {
			let next = queued.removeFirst()
			if connections.holders[database] != nil {
				connections.waiting[database, default: []].append(next)
			} else {
				next()
			}
		}
		if let failure { throw failure }
		return .done
	}

	/// Rolls back every open transaction, since the server bundle that held them reloaded.
	nonisolated private static func rollbackAll() {
		for (database, holder) in connections.holders {
			_ = try? end(database, holder.id, commit: false)
		}
	}

	nonisolated private static func isValid(_ name: String) -> Bool {
		let range = NSRange(name.startIndex..., in: name)
		return validName.firstMatch(in: name, range: range) != nil
	}

	nonisolated private static func run(
		_ method: String, _ database: String, sql: String?, values: [Any], statements: [[String: Any]],
		inTransaction: Bool
	) throws -> NativeReply {
		switch method {
		case "path":
			return .value(try fileURL(database).path)
		case "close":
			guard !inTransaction else { return .invalid("Commit or roll back before closing.") }
			if let db = connections.open.removeValue(forKey: database) { sqlite3_close_v2(db) }
			return .done
		case "remove":
			guard !inTransaction else { return .invalid("Commit or roll back before removing.") }
			if let db = connections.open.removeValue(forKey: database) { sqlite3_close_v2(db) }
			let file = try fileURL(database)
			for suffix in ["", "-wal", "-shm"] {
				let url = URL(fileURLWithPath: file.path + suffix)
				guard FileManager.default.fileExists(atPath: url.path) else { continue }
				do {
					try FileManager.default.removeItem(at: url)
				} catch {
					throw SQLiteError(code: "failed", message: error.localizedDescription)
				}
			}
			return .done
		case "exec":
			guard let sql else { return .invalid("exec needs sql.") }
			let db = try connection(database)
			try check(db, sqlite3_exec(db, sql, nil, nil, nil))
			return .done
		case "query":
			guard let sql else { return .invalid("query needs sql.") }
			return .value(try query(connection(database), sql, values))
		default:
			let db = try connection(database)
			let (start, finish, undo) =
				inTransaction
				? ("SAVEPOINT batch", "RELEASE batch", "ROLLBACK TO batch; RELEASE batch")
				: ("BEGIN IMMEDIATE", "COMMIT", "ROLLBACK")
			try check(db, sqlite3_exec(db, start, nil, nil, nil))
			do {
				let results = try statements.map { statement -> [String: Any] in
					guard let sql = statement["sql"] as? String else {
						throw SQLiteError(code: "invalid", message: "Every batch statement needs sql.")
					}
					return try query(db, sql, statement["values"] as? [Any] ?? [])
				}
				try check(db, sqlite3_exec(db, finish, nil, nil, nil))
				return .value(results)
			} catch {
				sqlite3_exec(db, undo, nil, nil, nil)
				throw error
			}
		}
	}

	/// `~/Library/Application Support/<bundle id>/Databases/<name>.sqlite`, its folder made on demand.
	nonisolated private static func fileURL(_ database: String) throws -> URL {
		try folderURL().appendingPathComponent("\(database).sqlite")
	}

	/// `~/Library/Application Support/<bundle id>/Databases`, made on demand.
	nonisolated private static func folderURL() throws -> URL {
		let files = FileManager.default
		guard let support = files.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
		else {
			throw SQLiteError(code: "failed", message: "The Application Support folder is unavailable.")
		}
		let folder = support
			.appendingPathComponent(Bundle.main.bundleIdentifier ?? "app", isDirectory: true)
			.appendingPathComponent("Databases", isDirectory: true)
		try files.createDirectory(at: folder, withIntermediateDirectories: true)
		return folder
	}

	/// The open connection for `database`, opened in WAL mode with foreign keys on the first time.
	nonisolated private static func connection(_ database: String) throws -> OpaquePointer {
		if let db = connections.open[database] { return db }
		var db: OpaquePointer?
		let flags = SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX
		let opened = sqlite3_open_v2(try fileURL(database).path, &db, flags, nil)
		guard opened == SQLITE_OK, let db else {
			let message = db.map { String(cString: sqlite3_errmsg($0)) } ?? "SQLite could not open it."
			if let db { sqlite3_close_v2(db) }
			throw SQLiteError(code: "failed", message: message)
		}
		sqlite3_busy_timeout(db, 5000)
		sqlite3_exec(db, "PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;", nil, nil, nil)
		connections.open[database] = db
		return db
	}

	/// Throws SQLite's message for `db` unless `status` is a success.
	nonisolated private static func check(_ db: OpaquePointer, _ status: Int32) throws {
		guard status != SQLITE_OK && status != SQLITE_DONE && status != SQLITE_ROW else { return }
		let code = status & 0xff == SQLITE_CONSTRAINT ? "constraint" : "failed"
		throw SQLiteError(code: code, message: String(cString: sqlite3_errmsg(db)))
	}

	/// Runs one statement with `values` bound in order, answering its rows and what it changed.
	nonisolated private static func query(_ db: OpaquePointer, _ sql: String, _ values: [Any])
		throws -> [String: Any]
	{
		var statement: OpaquePointer?
		try check(db, sqlite3_prepare_v2(db, sql, -1, &statement, nil))
		guard let statement else { return ["results": [], "changes": 0, "lastRowId": 0] }
		defer { sqlite3_finalize(statement) }
		let expected = Int(sqlite3_bind_parameter_count(statement))
		guard expected == values.count else {
			throw SQLiteError(
				code: "invalid", message: "The statement takes \(expected) values, not \(values.count).")
		}
		for (index, value) in values.enumerated() {
			try bind(db, statement, Int32(index + 1), value)
		}
		let started = Date()
		var rows: [[String: Any]] = []
		while true {
			let status = sqlite3_step(statement)
			if status == SQLITE_DONE { break }
			try check(db, status)
			rows.append(row(statement))
		}
		return [
			"results": rows,
			"changes": Int(sqlite3_changes(db)),
			"lastRowId": Int(sqlite3_last_insert_rowid(db)),
			"duration": Date().timeIntervalSince(started) * 1000,
		]
	}

	/// Binds a JSON value: null, a boolean as 0 or 1, a whole or real number, text, `{ blob }`
	/// or `{ bigint }`.
	nonisolated private static func bind(
		_ db: OpaquePointer, _ statement: OpaquePointer, _ index: Int32, _ value: Any
	) throws {
		let status: Int32
		switch value {
		case is NSNull:
			status = sqlite3_bind_null(statement, index)
		case let number as NSNumber where CFGetTypeID(number) == CFBooleanGetTypeID():
			status = sqlite3_bind_int64(statement, index, number.boolValue ? 1 : 0)
		case let number as NSNumber:
			let double = number.doubleValue
			status =
				double == double.rounded() && abs(double) < 9.007_199_254_740_992e15
				? sqlite3_bind_int64(statement, index, Int64(double))
				: sqlite3_bind_double(statement, index, double)
		case let text as String:
			status = sqlite3_bind_text(statement, index, text, -1, SQLITE_TRANSIENT)
		case let object as [String: Any] where object["bigint"] is String:
			guard let integer = Int64(object["bigint"] as? String ?? "") else {
				throw SQLiteError(code: "invalid", message: "Value \(index) is past SQLite's 64-bit integers.")
			}
			status = sqlite3_bind_int64(statement, index, integer)
		case let object as [String: Any]:
			guard let encoded = object["blob"] as? String, let data = Data(base64Encoded: encoded) else {
				throw SQLiteError(code: "invalid", message: "Value \(index) is not a value SQLite stores.")
			}
			status = data.withUnsafeBytes { bytes in
				sqlite3_bind_blob(statement, index, bytes.baseAddress, Int32(data.count), SQLITE_TRANSIENT)
			}
		default:
			throw SQLiteError(code: "invalid", message: "Value \(index) is not a value SQLite stores.")
		}
		try check(db, status)
	}

	/// The current row by column name, with blobs as `{ blob: base64 }` and integers JavaScript
	/// numbers cannot hold exactly as `{ bigint: digits }`.
	nonisolated private static func row(_ statement: OpaquePointer) -> [String: Any] {
		var row: [String: Any] = [:]
		for column in 0..<sqlite3_column_count(statement) {
			let name = String(cString: sqlite3_column_name(statement, column))
			switch sqlite3_column_type(statement, column) {
			case SQLITE_INTEGER:
				let integer = sqlite3_column_int64(statement, column)
				row[name] = abs(Double(integer)) < 9.007_199_254_740_992e15 ? Int(integer) : ["bigint": String(integer)]
			case SQLITE_FLOAT:
				row[name] = sqlite3_column_double(statement, column)
			case SQLITE_TEXT:
				row[name] = String(cString: sqlite3_column_text(statement, column))
			case SQLITE_BLOB:
				let count = Int(sqlite3_column_bytes(statement, column))
				let data = sqlite3_column_blob(statement, column).map { Data(bytes: $0, count: count) }
				row[name] = ["blob": (data ?? Data()).base64EncodedString()]
			default:
				row[name] = NSNull()
			}
		}
		return row
	}
}
