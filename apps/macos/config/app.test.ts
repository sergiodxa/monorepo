/**
 * Checks the app config's native labels the way the build does: every label is a message key
 * that resolves in English and Spanish, so a missing translation fails here before a build
 * ships the English text to a Spanish Mac.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LocaleBuild } from "@sdxc/desktop/test";

import { localizeConfig } from "@sdxc/desktop/test";
import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import app from "~/config/app";

/** Every shipped language's config, failing the test with the build's own message otherwise. */
function languages(): LocaleBuild[] {
	let built = localizeConfig(app);
	if (isFailure(built)) throw built.error;
	return built.data?.locales ?? [];
}

describe("the native labels", () => {
	test("resolve in every language the app ships, English first", () => {
		expect(languages().map(({ locale }) => locale)).toEqual(["en", "es"]);
	});

	test("read in Spanish across menus, Settings, the widget, intents and permissions", () => {
		let spanish = languages().find(({ locale }) => locale === "es")?.config;

		expect(spanish).toMatchObject({
			commands: { "new-note": { label: "Nueva nota" } },
			menus: [{ label: "Notas" }],
			settings: { order: { label: "Mostrar notas" } },
			widgets: { recent: { title: "Notas recientes" } },
			services: { "save-as-note": { label: "Nueva nota desde la selección" } },
			intents: { "add-note": { title: "Añadir nota", phrases: ["Añade una nota en {app}"] } },
			permissions: { camera: "Adjuntar una foto a una nota." },
		});
	});
});
