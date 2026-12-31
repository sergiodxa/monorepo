/**
 * What the pages' stories share: the English texts the app ships, the document a controller puts
 * around a page, one team, one person and one moment. The stories server adds the real
 * stylesheets and script to the page itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { translate } from "~/app/initializers/i18n";
import { StoryIntlImports, StoryIntlScript } from "~/app/test/story-intl";
import DocumentLayout from "~/resources/layouts/document";

/** The app's own English translator, as a request publishes it on `ctx.intl`. */
export const STORY_INTL = translate("en").intl;

/** The language every story is written in. */
export const STORY_LOCALE = "en";

/** The moment every story happens at, so its dates read the same each day. */
export const STORY_NOW = Date.parse("2026-12-10T15:30:00Z");

/** One minute in milliseconds. */
const MINUTE = 60_000;

/** A moment `minutes` before {@link STORY_NOW}, or after it when negative. */
export function minutesAgo(minutes: number): number {
	return STORY_NOW - minutes * MINUTE;
}

/** The assets of a page with nothing of its own to load. */
export const STORY_ASSETS: DocumentAssets = {
	stylesheets: [],
	script: { href: "data:text/javascript,", preloads: [], importMap: { imports: {} } },
};

/** The team every signed-in story is in. */
export const STORY_TEAM = { id: "team_acme", slug: "acme", name: "Acme", logo: null };

/** A form post the app refused, for the page that shows it again with what was typed. */
export function refused(values: Record<string, string | string[]>, issues: Record<string, string>) {
	let form = new FormData();
	for (let [name, value] of Object.entries(values)) {
		for (let item of [value].flat()) form.append(name, item);
	}
	return {
		values: form,
		issues: Object.entries(issues).map(([name, message]) => ({ message, path: [name] })),
	};
}

/** The document around a view that has to fill its window. */
export function StoryPage(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<DocumentLayout
			assets={STORY_ASSETS}
			locale={STORY_LOCALE}
			analytics={false}
			head={<StoryIntlScript />}
		>
			<StoryIntlImports />
			{handle.props.children}
		</DocumentLayout>
	);
}
