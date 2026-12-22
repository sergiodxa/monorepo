/**
 * Browser entry point. It registers a module-scoped translator so any independently hydrated
 * island can translate without an `IntlProvider` above it, then runs remix/component's client
 * runtime, loading each island from the chunk the server named for it, and reports whatever
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Messages } from "@sdxc/i18n";

import { createTranslator } from "@sdxc/i18n";
import { setIntl } from "@sdxc/i18n/ui";
import { run } from "remix/component";

const SUPPORTED_LANGUAGES = ["en", "es"] as const;

/** A language the client ships translations for, so every loader lookup below is defined. */
type Language = (typeof SUPPORTED_LANGUAGES)[number];

const DEFAULT_LANGUAGE: Language = "en";

/**
 * Dynamic imports keyed by language, one per {@link SUPPORTED_LANGUAGES} entry, so the
 * client bundle ships only the locales a page actually renders in.
 */
const LOCALE_LOADERS: Record<Language, () => Promise<{ default: Messages }>> = {
	en: () => import("~/resources/locales/en"),
	es: () => import("~/resources/locales/es"),
};

/** Narrows the document's `lang` to a language with a loader, falling back otherwise. */
function isSupportedLanguage(language: string): language is Language {
	return (SUPPORTED_LANGUAGES as readonly string[]).includes(language);
}

let requestedLanguage = document.documentElement.lang;
let locale = isSupportedLanguage(requestedLanguage) ? requestedLanguage : DEFAULT_LANGUAGE;

let localesToLoad = new Set([locale, DEFAULT_LANGUAGE]);

let resources = Object.fromEntries(
	await Promise.all(
		Array.from(localesToLoad, async (language) => {
			let { default: messages } = await LOCALE_LOADERS[language]();
			return [language, messages] as const;
		}),
	),
);

let { intl } = createTranslator({
	resources,
	supportedLanguages: SUPPORTED_LANGUAGES,
	fallbackLanguage: DEFAULT_LANGUAGE,
})(locale);

setIntl(intl);

/**
 * Islands shipped by packages, keyed by the bare specifier their client entry names. The
 * renderer writes that specifier as it is, and the browser resolves only URLs, so each one is
 * imported here where the bundler can resolve it.
 */
const PACKAGE_MODULES: Record<string, () => Promise<unknown>> = {
	"@sdxc/confetti/ui": () => import("@sdxc/confetti/ui"),
	"@sdxc/ui/app/app-shell-toggle": () => import("@sdxc/ui/app/app-shell-toggle"),
	"@sdxc/ui/app/command-palette": () => import("@sdxc/ui/app/command-palette"),
	"@sdxc/ui/app/optimistic-toggle": () => import("@sdxc/ui/app/optimistic-toggle"),
	"@sdxc/ui/app/save-bar": () => import("@sdxc/ui/app/save-bar"),
	"@sdxc/ui/app/toasts": () => import("@sdxc/ui/app/toasts"),
	"@sdxc/ui/relative-time": () => import("@sdxc/ui/relative-time"),
	"@sdxc/ui/dialog-dismiss": () => import("@sdxc/ui/dialog-dismiss"),
	"@sdxc/ui/docs/docs-nav-tools": () => import("@sdxc/ui/docs/docs-nav-tools"),
	"@sdxc/ui/table-of-contents": () => import("@sdxc/ui/table-of-contents"),
};

let runtime = run({
	/** Resolves a hydrated island's module and named export from the URL the server wrote. */
	async loadModule(moduleUrl, exportName) {
		let load = PACKAGE_MODULES[moduleUrl];
		let mod: unknown = load ? await load() : await import(moduleUrl);

		if (!mod || typeof mod !== "object") {
			throw new Error(`Invalid client entry module: ${moduleUrl}`);
		}

		let entry = Reflect.get(mod, exportName);

		if (typeof entry !== "function") {
			throw new Error(`Missing client entry export ${exportName} in ${moduleUrl}`);
		}

		return entry;
	},

	/**
	 * Fetches a frame's HTML, sending a URL-encoded body when the form declares that
	 * encoding so the server reads it under the requested type with file entries reduced to
	 * their name; the response's URL reflects any redirect for the frame to adopt.
	 */
	async resolveFrame(src, options) {
		let { target, signal, method, formData, encType } = options ?? {};

		let headers = new Headers({ accept: "text/html" });
		if (target) headers.set("x-remix-target", target);

		let body =
			formData && encType === "application/x-www-form-urlencoded"
				? new URLSearchParams(
						Array.from(formData, ([key, value]) => [
							key,
							typeof value === "string" ? value : value.name,
						]),
					)
				: formData;

		let response = await fetch(src, { credentials: "same-origin", headers, signal, method, body });

		let isHtml = response.headers.get("content-type")?.toLowerCase().includes("text/html");
		if (response.status >= 500 || (response.status >= 300 && !isHtml)) {
			throw new Error(`A frame answered ${response.status}`);
		}

		return response;
	},
});

/**
 * An island that throws on its way up leaves the server's own markup standing, which is
 * the same thing a reader sees when there is no script to run at all. Saying so is what
 * tells a page that chose the plain links apart from one whose enhancement fell over.
 */
runtime.addEventListener("error", (event) => {
	console.error("A client entry failed to hydrate", event.error);
});
