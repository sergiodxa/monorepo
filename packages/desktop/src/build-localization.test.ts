/**
 * Tests for the localized build: every label key resolves in every shipped language, a
 * missing or unknown key fails the build, and each language gets its `app.json` and `.strings`
 * tables, with the host's own text kept in step with the Swift that looks it up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import * as s from "@remix-run/data-schema";
import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { AppConfig, HostStrings, LocalizationSpec } from "./config.js";

import {
	formatMessage,
	localeResources,
	localizeConfig,
	stringsFile,
	widgetResources,
} from "./build-localization.js";
import { defineApp, localize } from "./config.js";
import { HOST_TEXT } from "./host-text.js";
import { APP_CONFIG } from "./load-config.js";

const EN = {
	menus: { notes: "Notes", find: "Find", about: "About {$app}" },
	commands: { newNote: "New Note" },
	settings: { order: "Show notes", newest: "Newest first", hint: "Sorts the list." },
	widgets: { recent: "Recent notes", recentHint: "Your latest notes." },
	services: { save: "New Note From Selection" },
	intents: {
		add: "Add Note",
		addHint: "Saves the text as the newest note.",
		text: "Text",
		phrase: "Add a note in {$app}",
	},
	permissions: { camera: "Attach a photo to a note." },
	files: { text: "Notes text" },
	tabs: { all: "All notes" },
	count: ".input {$count :number}\n.match $count\none {{{$count} note}}\n* {{{$count} notes}}",
} as const;

const ES = {
	menus: { notes: "Notas", find: "Buscar", about: "Acerca de {$app}" },
	commands: { newNote: "Nueva nota" },
	settings: { order: "Mostrar notas", newest: "Más recientes primero", hint: "Ordena la lista." },
	widgets: { recent: "Notas recientes", recentHint: "Tus últimas notas." },
	services: { save: "Nueva nota desde la selección" },
	intents: {
		add: "Añadir nota",
		addHint: "Guarda el texto como la nota más reciente.",
		text: "Texto",
		phrase: "Añade una nota en {$app}",
	},
	permissions: { camera: "Adjunta una foto a una nota." },
	files: { text: "Texto de notas" },
	tabs: { all: "Todas las notas" },
	count: ".input {$count :number}\n.match $count\none {{{$count} nota}}\n* {{{$count} notas}}",
};

/** The app's languages, as a config declares them. */
const LABELS = localize("en", { en: EN, es: ES });

/** A config labelling every surface the build localizes, as its JSON reaches the build. */
function notesConfig(labels: LocalizationSpec = LABELS): AppConfig {
	let { t } = LABELS;
	let config = defineApp(({ menu }) => ({
		name: "Notes",
		identifier: "com.example.notes",
		localization: labels,
		commands: { "new-note": { label: t("commands.newNote"), shortcut: "cmd+n" } },
		menus: [
			menu(t("menus.notes"), (item) => [
				item.command("new-note"),
				item.submenu(t("menus.find"), (find) => [find.role("find")]),
				item.link(t("menus.about"), "/about"),
			]),
		],
		statusItem: { symbol: "note.text", items: (item) => [item.command("new-note")] },
		settings: {
			order: {
				type: "select",
				label: t("settings.order"),
				default: "newest",
				options: [{ value: "newest", label: t("settings.newest") }],
				description: t("settings.hint"),
			},
		},
		widgets: {
			recent: {
				title: t("widgets.recent"),
				description: t("widgets.recentHint"),
				families: ["small"],
			},
		},
		services: { "save-as-note": { label: t("services.save"), sendTypes: ["text"] } },
		intents: {
			"add-note": {
				title: t("intents.add"),
				description: t("intents.addHint"),
				parameters: { text: { title: t("intents.text"), type: "string" } },
				phrases: [t("intents.phrase")],
			},
		},
		permissions: { camera: t("permissions.camera") },
		fileTypes: [{ name: t("files.text"), extensions: ["md"] }],
		window: {
			navigation: { tabs: { all: { label: t("tabs.all"), symbol: "note.text", href: "/" } } },
		},
	}));
	return s.parse(APP_CONFIG, JSON.parse(JSON.stringify(config)));
}

/** The resolved build of `config`, failing the test when it does not resolve. */
function localized(config: AppConfig) {
	let built = localizeConfig(config);
	if (isFailure(built) || built.data === null) throw new Error("Expected a localized build");
	return built.data;
}

describe("localize", () => {
	test("names a label by its key, and leaves t out of the JSON the build reads", () => {
		expect(LABELS.t("commands.newNote")).toBe("commands.newNote");
		expect(JSON.parse(JSON.stringify(LABELS))).toEqual({
			source: "en",
			messages: { en: EN, es: ES },
		});
	});
});

describe("localizeConfig", () => {
	test("answers null for a config without localization, whose labels are text", () => {
		let built = localizeConfig({ name: "Notes", identifier: "com.example.notes" });

		expect(isSuccess(built) && built.data).toBeNull();
	});

	test("resolves every key in every language, the source first", () => {
		let built = localized(notesConfig());

		expect(built.source).toBe("en");
		expect(built.locales.map(({ locale }) => locale)).toEqual(["en", "es"]);
		let [en, es] = built.locales.map(({ config }) => config);
		expect(en?.commands?.["new-note"]?.label).toBe("New Note");
		expect(es?.commands?.["new-note"]?.label).toBe("Nueva nota");
		expect(es?.menus?.[0]?.label).toBe("Notas");
		expect(es?.menus?.[0]?.items[1]).toMatchObject({ type: "submenu", label: "Buscar" });
		expect(es?.menus?.[0]?.items[2]).toMatchObject({ label: "Acerca de Notes" });
		expect(es?.settings?.["order"]).toMatchObject({
			label: "Mostrar notas",
			description: "Ordena la lista.",
			options: [{ value: "newest", label: "Más recientes primero" }],
		});
		expect(es?.widgets?.["recent"]).toMatchObject({ title: "Notas recientes" });
		expect(es?.services?.["save-as-note"]?.label).toBe("Nueva nota desde la selección");
		expect(es?.intents?.["add-note"]).toMatchObject({
			title: "Añadir nota",
			parameters: { text: { title: "Texto" } },
			phrases: ["Añade una nota en {app}"],
		});
		expect(es?.permissions?.camera).toBe("Adjunta una foto a una nota.");
		expect(es?.fileTypes?.[0]?.name).toBe("Texto de notas");
		expect(es?.window?.navigation?.tabs["all"]?.label).toBe("Todas las notas");
		expect(es?.localization).toBeUndefined();
	});

	test("fails naming a key a language lacks, so it never ships the source text", () => {
		let labels = localize("en", { en: EN, es: { ...ES, commands: {} } });

		let built = localizeConfig(notesConfig(labels));

		expect(isFailure(built) && built.error.message).toContain(
			"commands.new-note.label: es has no message commands.newNote",
		);
	});

	test("fails on a label written as text, which no language translates", () => {
		let config = notesConfig();
		config.services = { "save-as-note": { label: "New Note From Selection", sendTypes: ["text"] } };

		let built = localizeConfig(config);

		expect(isFailure(built) && built.error.message).toContain(
			'services.save-as-note.label: "New Note From Selection" is no message of en',
		);
	});

	test("fails on a message that needs a value the build cannot give", () => {
		let config = notesConfig();
		config.statusItem = { title: "count", items: [] };

		let built = localizeConfig(config);

		expect(isFailure(built) && built.error.message).toContain(
			"statusItem.title: en count does not format",
		);
	});

	test("fails for a language with no host text, and takes the app's own", () => {
		let messages = { en: EN, fr: ES };
		let missing = localizeConfig(notesConfig(localize("en", messages)));
		let host = Object.fromEntries(HOST_TEXT.map((text) => [text, `fr ${text}`])) as HostStrings;
		let given = localizeConfig(notesConfig(localize("en", messages, { host: { fr: host } })));

		expect(isFailure(missing) && missing.error.message).toContain('fr has no host text for "File"');
		expect(isSuccess(given) && given.data?.locales[1]?.host.File).toBe("fr File");
	});

	test("takes a regional language's host text from its language", () => {
		let built = localized(notesConfig(localize("en", { en: EN, "es-MX": ES })));

		expect(built.locales[1]?.host["Quit %@"]).toBe("Salir de %@");
	});
});

describe("localeResources", () => {
	test("writes an app.json per language with its labels and no localization", async () => {
		let files = localeResources(localized(notesConfig()));
		if (isFailure(files)) throw files.error;

		let es: unknown = JSON.parse(files.data["es.lproj/app.json"] ?? "{}");
		expect(es).toMatchObject({
			commands: { "new-note": { label: "Nueva nota" } },
			window: {
				navigation: {
					tabs: [{ key: "all", label: "Todas las notas", symbol: "note.text", href: "/" }],
				},
			},
		});
		expect(es).not.toHaveProperty("localization");
		expect(Object.keys(files.data).filter((path) => path.startsWith("en.lproj/"))).toEqual([
			"en.lproj/app.json",
			"en.lproj/DesktopHost.strings",
			"en.lproj/InfoPlist.strings",
			"en.lproj/ServicesMenu.strings",
			"en.lproj/Localizable.strings",
			"en.lproj/AppShortcuts.strings",
		]);
	});

	test("keys every Spanish table by the source text macOS looks it up by", () => {
		let files = localeResources(localized(notesConfig()));
		if (isFailure(files)) throw files.error;

		expect(files.data["es.lproj/InfoPlist.strings"]).toBe(
			[
				'"NSCameraUsageDescription" = "Adjunta una foto a una nota.";',
				'"Notes text" = "Texto de notas";',
				"",
			].join("\n"),
		);
		expect(files.data["es.lproj/ServicesMenu.strings"]).toBe(
			'"New Note From Selection" = "Nueva nota desde la selección";\n',
		);
		expect(files.data["es.lproj/Localizable.strings"]).toBe(
			[
				'"Add Note" = "Añadir nota";',
				'"Saves the text as the newest note." = "Guarda el texto como la nota más reciente.";',
				'"Text" = "Texto";',
				"",
			].join("\n"),
		);
		expect(files.data["es.lproj/AppShortcuts.strings"]).toBe(
			'"Add a note in ${applicationName}" = "Añade una nota en ${applicationName}";\n',
		);
		expect(files.data["es.lproj/DesktopHost.strings"]).toContain('"Quit %@" = "Salir de %@";');
	});

	test("fails when two labels share a source text but translate it differently", () => {
		let labels = localize("en", {
			en: { ...EN, intents: { ...EN.intents, text: "Add Note" } },
			es: { ...ES, intents: { ...ES.intents, text: "Agregar nota" } },
		});

		let files = localeResources(localized(notesConfig(labels)));

		expect(isFailure(files) && files.error.message).toContain(
			'es.lproj/Localizable.strings: "Add Note" reads both "Añadir nota" and "Agregar nota"',
		);
	});
});

describe("widgetResources", () => {
	test("writes each language's widget titles and descriptions for the extension", () => {
		let files = widgetResources(localized(notesConfig()));
		if (isFailure(files)) throw files.error;

		expect(files.data["es.lproj/Localizable.strings"]).toBe(
			[
				'"Recent notes" = "Notas recientes";',
				'"Your latest notes." = "Tus últimas notas.";',
				"",
			].join("\n"),
		);
	});
});

describe("stringsFile", () => {
	test("escapes quotes, backslashes and line breaks", () => {
		expect(stringsFile([['Say "hi"', "a\\b\nc"]])).toBe('"Say \\"hi\\"" = "a\\\\b\\nc";\n');
	});
});

describe("formatMessage", () => {
	test("fails on a message that does not parse", () => {
		expect(isFailure(formatMessage("en", "{oops", {}))).toBe(true);
	});
});

describe("host text", () => {
	test("lists exactly the text the Swift templates look up", async () => {
		let folder = fileURLToPath(new URL("../templates/host/", import.meta.url));
		let used = new Set<string>();
		for (let file of await readdir(folder)) {
			if (!file.endsWith(".swift")) continue;
			let source = await readFile(`${folder}${file}`, "utf8");
			for (let match of source.matchAll(/hostText\("((?:[^"\\]|\\.)*)"/g)) {
				used.add(String(JSON.parse(`"${match[1]}"`)));
			}
		}

		expect([...used].sort()).toEqual([...HOST_TEXT].sort());
	});
});
