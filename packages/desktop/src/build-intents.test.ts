/**
 * Tests for the App Intents a build generates from `config.intents`: the Swift each intent
 * and App Shortcut becomes, and the names and phrases a build refuses before compiling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { AppConfig } from "./config.js";

import { intentProblem, intentsSource, intentType } from "./build-intents.js";

/** The fields every config needs, around the intents a test checks. */
const BASE: AppConfig = { name: "Notes", identifier: "com.example.notes" };

describe("intentsSource", () => {
	test("writes an AppIntent per intent that asks the server through IntentRunner", () => {
		let source = intentsSource({
			...BASE,
			intents: {
				"add-note": {
					title: 'Add "Note"',
					description: "Adds a note",
					opensApp: true,
					parameters: {
						text: { title: "Text", type: "string", description: "What it says" },
						due: { title: "Due", type: "date", optional: true },
					},
				},
			},
		});

		expect(source).toContain("struct AddNoteIntent: AppIntent {");
		expect(source).toContain('static let title: LocalizedStringResource = "Add \\"Note\\""');
		expect(source).toContain('static let description = IntentDescription("Adds a note")');
		expect(source).toContain("static let openAppWhenRun: Bool = true");
		expect(source).toContain(
			'@Parameter(title: "Text", description: "What it says")\n\tvar `text`: String\n',
		);
		expect(source).toContain("var `due`: Date?");
		expect(source).toContain(
			'try await IntentRunner.run("add-note", ["text": IntentRunner.value(`text`), "due": IntentRunner.value(`due`)])',
		);
		expect(source).not.toContain("AppShortcutsProvider");
	});

	test("lists the intents with phrases as App Shortcuts naming the app", () => {
		let source = intentsSource({
			...BASE,
			intents: {
				"add-note": { title: "Add Note", phrases: ["Add a note in {app}"], symbol: "note.text" },
				search: { title: "Search" },
			},
		});

		expect(source).toContain("struct DesktopAppShortcuts: AppShortcutsProvider {");
		expect(source).toContain(
			'AppShortcut(intent: AddNoteIntent(), phrases: ["Add a note in \\(.applicationName)"], shortTitle: "Add Note", systemImageName: "note.text")',
		);
		expect(source).not.toContain("intent: SearchIntent()");
		expect(source).toContain('try await IntentRunner.run("search", [:])');
		expect(source).toContain("static let openAppWhenRun: Bool = false");
	});
});

describe("intentProblem", () => {
	test("accepts plain names and phrases that name the app", () => {
		expect(
			intentProblem({
				...BASE,
				intents: {
					"add-note": {
						title: "Add",
						phrases: ["Add in {app}"],
						parameters: { text_1: { title: "T", type: "string" } },
					},
				},
			}),
		).toBeNull();
	});

	test("refuses names Swift cannot use, phrases without the app, and more than ten shortcuts", () => {
		expect(intentProblem({ ...BASE, intents: { "1st": { title: "A" } } })).toContain("intent name");
		expect(
			intentProblem({ ...BASE, intents: { "add-note": { title: "A" }, addNote: { title: "B" } } }),
		).toContain("AddNoteIntent");
		expect(
			intentProblem({
				...BASE,
				intents: { add: { title: "A", parameters: { "my-text": { title: "T", type: "string" } } } },
			}),
		).toContain("my-text");
		expect(
			intentProblem({ ...BASE, intents: { add: { title: "A", phrases: ["Add a note"] } } }),
		).toContain("{app}");
		let many = Object.fromEntries(
			Array.from({ length: 11 }, (_, index) => [
				`i${index}`,
				{ title: "I", phrases: ["Run {app}"] },
			]),
		);
		expect(intentProblem({ ...BASE, intents: many })).toContain("Only 10");
	});
});

describe("intentType", () => {
	test("spells a dashed name as a Swift type", () => {
		expect(intentType("add-note")).toBe("AddNoteIntent");
		expect(intentType("search")).toBe("SearchIntent");
	});
});
