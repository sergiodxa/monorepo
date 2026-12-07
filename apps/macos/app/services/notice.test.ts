/**
 * Tests for the notice helpers: a native failure's notice explains it in the reader's language,
 * chosen by the error's code, and the English message macOS wrote stays off the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { NativeError } from "@sdxc/desktop/macos";
import { describe, expect, test } from "vitest";

import { translate } from "~/app/initializers/i18n";
import { errorText, failureNotice } from "~/app/services/notice";

describe("errorText", () => {
	test("explains a known code in the reader's language", () => {
		let error = new NativeError("denied", "Reminders access is off.");

		expect(errorText(translate("es").t, error)).toBe(
			"macOS no lo permitió. Puedes cambiarlo en Configuración del Sistema.",
		);
		expect(errorText(translate("en").t, error)).not.toContain("Reminders access is off.");
	});

	test("reads a module's own code, or a plain Error, as a failure", () => {
		let { t } = translate("en");

		expect(errorText(t, new NativeError("no-feed", "The app declares no update feed."))).toBe(
			"Something went wrong.",
		);
		expect(errorText(t, new Error("boom"))).toBe("Something went wrong.");
	});
});

describe("failureNotice", () => {
	test("warns with the title and the translated reason", () => {
		let { t } = translate("es");

		expect(failureNotice(t, "No se pudo compartir", new NativeError("cancelled", "x"))).toEqual({
			kind: "warning",
			title: "No se pudo compartir",
			body: "Lo cancelaste.",
		});
	});
});
