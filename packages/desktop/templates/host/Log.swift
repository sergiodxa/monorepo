/**
 * The host's trace: every line goes to standard error, and in debug mode also to
 * `<executable>.log` in the temporary directory, so a smoke run can be read afterwards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import Foundation

enum Log {
	nonisolated(unsafe) private static var handle: FileHandle?

	/// Starts the log file in debug mode and prints where it is.
	static func open() {
		guard debugMode else { return }
		let file = logDirectory().appendingPathComponent("\(executableName()).log")
		FileManager.default.createFile(atPath: file.path, contents: Data())
		handle = try? FileHandle(forWritingTo: file)
		FileHandle.standardError.write(Data("log: \(file.path)\n".utf8))
	}

	static func write(_ message: String) {
		let line = Data("\(message)\n".utf8)
		FileHandle.standardError.write(line)
		handle?.write(line)
	}
}
