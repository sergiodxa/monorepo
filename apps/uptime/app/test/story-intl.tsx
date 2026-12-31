/**
 * The English texts a story's interactive components read: from the page around them on the
 * server, and from a default of their own in the browser, as the app's browser entry sets it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { createTranslator } from "@sdxc/i18n";
import { IntlProvider, setIntl } from "@sdxc/i18n/ui";
import { clientEntry } from "remix/component";

import en from "~/resources/locales/en";

/** The English translator, built from its bundle alone so a story loads the same in a browser test. */
export const STORY_INTL = createTranslator({
	resources: { en },
	supportedLanguages: ["en"],
	fallbackLanguage: "en",
})("en").intl;

if (typeof document !== "undefined") setIntl(STORY_INTL);

/** Shows nothing, and brings to the page the addresses {@link StoryIntlScript} loads its imports from. */
const StoryIntlImports = clientEntry(import.meta.url, function StoryIntlImports() {
	return () => null;
});

/**
 * Runs this file as soon as the page is read, ahead of the script that wakes the story's
 * components, so they find their texts. Goes in the page's `<head>`, at the address the stories
 * server gives every file of the app.
 */
export function StoryIntlScript() {
	return () => (
		<script type="module" src={`/assets/files${new URL(import.meta.url).pathname}`}></script>
	);
}

/** Gives a component the translator the page around it publishes. */
export default function StoryIntl(handle: Handle<{ children: RemixNode }>) {
	return () => <IntlProvider intl={STORY_INTL}>{handle.props.children}</IntlProvider>;
}

export { StoryIntlImports };
