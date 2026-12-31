/**
 * Gives a story the English texts its interactive components read, on the server and again in
 * the browser. It is interactive itself, so everything inside it waits for the texts to load.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { createTranslator } from "@sdxc/i18n";
import { IntlProvider, setIntl } from "@sdxc/i18n/ui";
import { clientEntry } from "remix/component";

import en from "~/resources/locales/en";

const { intl } = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
})("en");

if (typeof document !== "undefined") setIntl(intl);

/** Wraps a view whose buttons and forms word themselves, as every page of the app does. */
export const StoryIntl = clientEntry(
	import.meta.url,
	function StoryIntl(handle: Handle<{ children: RemixNode }>) {
		return () => <IntlProvider intl={intl}>{handle.props.children}</IntlProvider>;
	},
);

export default StoryIntl;
