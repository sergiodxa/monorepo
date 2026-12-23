/**
 * Every case the i18n benchmarks time: translating keys of each kind of message, resolving keys
 * through the fallback language, translating pages with a translator per request and rendering
 * `Trans`, against i18next, @formatjs/intl and react-i18next. `bun run bench --only i18n`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, LibraryDefinition, Suite } from "@sdxc/bench";

import { createIntl } from "@formatjs/intl";
import { createElement } from "@remix-run/component";
import { renderToString } from "@remix-run/component/server";
import { defineCase } from "@sdxc/bench";
import { createInstance } from "i18next";
import { createElement as createReactElement } from "react";
import { renderToString as renderReactToString } from "react-dom/server";
import { Trans as ReactTrans } from "react-i18next";

import { createI18n } from "../src/index.js";
import { Trans } from "../src/ui/index.js";

import type { Bundle, Call, Kind } from "./catalog.js";

import { bundles, calls } from "./catalog.js";

/** The language every case translates into. */
const LOCALE = "es";

/** The language that answers the keys {@link LOCALE} lacks. */
const FALLBACK = "en";

/** How many requests the page case serves in one call. */
const REQUESTS = 200;

/** How many messages one request translates, a dense page. */
const PAGE_MESSAGES = 200;

/** How many `Trans` elements one render holds. */
const TRANS = 5_000;

/** Translates one key, as each library's `t` does once its own arguments are filled in. */
type TranslateKey = (key: string, values: Call["values"]) => string;

/** The first character of every string produced, summed so each string is read. */
const SINK = { sum: 0 };

/** Runs `create` on the first call only, so warmup pays for a library's setup. */
function once<T>(create: () => T): () => T {
	let created: { value: T } | undefined;
	return () => (created ??= { value: create() }).value;
}

/** This package's bundles, one object for the app as its compiled messages are cached on it. */
const oursResources = once(() => ({ en: {} as Bundle, es: bundles().mf2 }));

/** The same bundle under the fallback language only. */
const oursFallbackResources = once(() => ({ en: bundles().mf2, es: {} as Bundle }));

/** A translator of this package over `resources`, as the middleware creates one per request. */
function ours(resources: { en: Bundle; es: Bundle }): TranslateKey {
	return createI18n({ locale: LOCALE, fallbackLanguage: FALLBACK, resources }).t;
}

/** An initialized i18next instance over `resources`, which an app creates once. */
function i18nextInstance(resources: { en: Bundle; es: Bundle }) {
	let instance = createInstance();
	void instance.init({
		initAsync: false,
		lng: LOCALE,
		fallbackLng: FALLBACK,
		interpolation: { escapeValue: false },
		resources: { en: { translation: resources.en }, es: { translation: resources.es } },
	});
	return instance;
}

/** i18next over the bundle in the requested language. */
const i18nextHit = once(() => i18nextInstance({ en: {}, es: bundles().i18next }));

/** i18next over the bundle in the fallback language only. */
const i18nextFallback = once(() => i18nextInstance({ en: bundles().i18next, es: {} }));

/** i18next's translator for one request, fixed to the request's language. */
function i18nextTranslate(instance: ReturnType<typeof i18nextInstance>): TranslateKey {
	let t = instance.getFixedT(LOCALE);
	return (key, values) => t(key, values ?? {});
}

/** The @formatjs/intl translator, which holds one language's flat messages. */
const formatjs = once((): TranslateKey => {
	let intl = createIntl({ locale: LOCALE, defaultLocale: LOCALE, messages: bundles().icu });
	return (key, values) => String(intl.formatMessage({ id: key }, values));
});

/** This package's translator for the cases that time translating alone. */
const oursHit = once(() => ours(oursResources()));

/** This package's translator whose every key resolves through the fallback. */
const oursFallback = once(() => ours(oursFallbackResources()));

/** i18next's translator for the cases that time translating alone. */
const i18nextHitTranslate = once(() => i18nextTranslate(i18nextHit()));

/** i18next's translator whose every key resolves through the fallback. */
const i18nextFallbackTranslate = once(() => i18nextTranslate(i18nextFallback()));

/** Translates the calls in passes until `times` are done, returning the last pass's strings. */
function translatePasses(list: Call[], times: number, t: TranslateKey): string[] {
	let output: string[] = [];
	for (let done = 0; done < times; done += list.length) {
		output = list.map(({ key, values }) => t(key, values));
		for (let text of output) SINK.sum += text.charCodeAt(0);
	}
	return output;
}

/** Translating every key of one kind, from the requested language's bundle. */
function translateCase(kind: Kind, label: string, times: number): BenchCase {
	return defineCase({
		name: `translate ${label} ×${times.toLocaleString("en")}`,
		input: () => calls([kind]),
		libraries: [
			{ name: "@sdxc/i18n", run: (list: Call[]) => translatePasses(list, times, oursHit()) },
			{
				name: "i18next",
				package: "i18next",
				run: (list: Call[]) => translatePasses(list, times, i18nextHitTranslate()),
			},
			{
				name: "@formatjs/intl",
				package: "@formatjs/intl",
				run: (list: Call[]) => translatePasses(list, times, formatjs()),
			},
		],
	});
}

/** How many plain-text keys the fallback case resolves in one call. */
const FALLBACK_TIMES = 100_000;

/** Translating keys only the fallback language has. */
const FALLBACK_CASE: BenchCase = defineCase({
	name: `translate through the fallback ×${FALLBACK_TIMES.toLocaleString("en")}`,
	input: () => calls(["text"]),
	libraries: [
		{
			name: "@sdxc/i18n",
			run: (list: Call[]) => translatePasses(list, FALLBACK_TIMES, oursFallback()),
		},
		{
			name: "i18next",
			package: "i18next",
			run: (list: Call[]) => translatePasses(list, FALLBACK_TIMES, i18nextFallbackTranslate()),
		},
	],
});

/** Serves {@link REQUESTS} pages, each with the translator `create` returns for its request. */
function servePages(list: Call[], create: () => TranslateKey): string[] {
	let output: string[] = [];
	for (let request = 0; request < REQUESTS; request++) {
		let start = (request * PAGE_MESSAGES) % list.length;
		output = translatePasses(list.slice(start, start + PAGE_MESSAGES), PAGE_MESSAGES, create());
	}
	return output;
}

/** The page case's libraries: each makes a translator per request the way its docs say to. */
const PAGE_LIBRARIES: LibraryDefinition<Call[]>[] = [
	{ name: "@sdxc/i18n", run: (list) => servePages(list, () => ours(oursResources())) },
	{
		name: "i18next",
		package: "i18next",
		run: (list) => servePages(list, () => i18nextTranslate(i18nextHit())),
	},
	{ name: "@formatjs/intl", package: "@formatjs/intl", run: (list) => servePages(list, formatjs) },
];

/** Translating a page of mixed messages per request, as server rendering does. */
const PAGE_CASE: BenchCase = defineCase({
	name: `translate a page of ${PAGE_MESSAGES} messages ×${REQUESTS}`,
	input: () => calls(),
	libraries: PAGE_LIBRARIES,
});

/** The translator the `Trans` case renders through. */
const transIntl = once(() =>
	createI18n({
		locale: LOCALE,
		fallbackLanguage: FALLBACK,
		resources: { en: {}, es: { feed: { item: "Lee {#link}{$title}{/link} hoy" } } } as {
			en: Bundle;
			es: Bundle;
		},
	}),
);

/** The i18next instance react-i18next's `Trans` renders through, with its translator. */
const reactIntl = once(() => {
	let i18n = i18nextInstance({
		en: {},
		es: { feed: { item: "Lee <feedLink>{{title}}</feedLink> hoy" } },
	});
	return { i18n, t: i18n.getFixedT(LOCALE) };
});

/**
 * Rendering messages with markup to HTML through each library's `Trans`, with the server
 * renderer of the framework it is written for.
 */
const TRANS_CASE: BenchCase = defineCase({
	name: `render ${TRANS.toLocaleString("en")} Trans to HTML`,
	input: () => Array.from({ length: TRANS }, (_, index) => `Nota ${index}`),
	libraries: [
		{
			name: "@sdxc/i18n",
			run: (titles: string[]) =>
				renderToString(
					createElement(
						"div",
						{},
						...titles.map((title) =>
							createElement(Trans, {
								intl: transIntl(),
								i18nKey: "feed.item",
								values: { title },
								components: { link: createElement("a", { href: "/feed" }) },
							}),
						),
					),
				),
		},
		{
			name: "react-i18next",
			title: "react-i18next {version} + React",
			package: "react-i18next",
			run: (titles: string[]) =>
				renderReactToString(
					createReactElement(
						"div",
						{},
						...titles.map((title) =>
							createReactElement(ReactTrans, {
								...reactIntl(),
								i18nKey: "feed.item",
								values: { title },
								components: { feedLink: createReactElement("a", { href: "/feed" }) },
							}),
						),
					),
				),
		},
	],
});

/** The empty comments React writes between adjacent text nodes, which a reader never sees. */
const TEXT_SEPARATORS = /<!-- -->/g;

/**
 * Compares translated strings one by one, and rendered HTML whole once React's text separators
 * are removed; every library must produce the same text and markup.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (typeof output === "string" && typeof reference === "string") {
		if (output.replace(TEXT_SEPARATORS, "") === reference) return undefined;
		return `renders ${output.slice(0, 80)}, not ${reference.slice(0, 80)}`;
	}
	if (!Array.isArray(output) || !Array.isArray(reference)) return undefined;
	if (output.length !== reference.length)
		return `${output.length} strings, not ${reference.length}`;
	let index = reference.findIndex((text, at) => text !== output[at]);
	if (index === -1) return undefined;
	return `translates ${JSON.stringify(output[index])}, not ${JSON.stringify(reference[index])}`;
}

export const SUITE: Suite = {
	layout: "tables",
	verify,
	cases: [
		translateCase("text", "plain text", 100_000),
		translateCase("variables", "two string variables", 100_000),
		translateCase("plural", "a plural", 10_000),
		FALLBACK_CASE,
		PAGE_CASE,
		TRANS_CASE,
	],
};
