/**
 * Shows one band of an app's landing on that app's own page: its theme, its language and the
 * width of the screen, with neither the header nor the footer around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { bg, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { minBs, m } from "@sdxc/u/size";
import { font } from "@sdxc/u/typography";
import { HeadingScope } from "@sdxc/ui";

import type { PageLocale } from "~/app/services/page-locale";
import type { EncoreLocale } from "~/config/encore";

import { STORY_ASSETS } from "~/app/test/stories";
import { ENCORE_COPY } from "~/resources/content/encore";
import { BlogLayout } from "~/resources/layouts/blog";
import DocumentLayout from "~/resources/layouts/document";
import { EncoreLanguage } from "~/resources/views/encore/parts";
import { WAKABA_COPY, WakabaLanguage } from "~/resources/views/wakaba/parts";

/** The languages every app's landing is written in. */
export type BandLocale = "en" | "es-AR";

/** The apps with a landing, by the class their stylesheet answers to. */
type AppScope = "encore" | "malfoid" | "malfoid-puzzle" | "wakaba";

/** The bare page of an app, its ground and its faces, around one band. */
function AppPage(handle: Handle<{ scope: AppScope; locale: EncoreLocale; children: RemixNode }>) {
	return () => (
		<DocumentLayout
			assets={STORY_ASSETS}
			scope={handle.props.scope}
			locale={handle.props.locale}
			title="A band"
			description="A band of a landing"
			bodyMix={[
				m(0),
				minBs("100dvh"),
				font("sans"),
				bg(),
				fg("neutral.emphasis"),
				raw({ overflowX: "clip" }),
			]}
		>
			<main>
				<HeadingScope>{handle.props.children}</HeadingScope>
			</main>
		</DocumentLayout>
	);
}

/** Shows a band of Encore's landing, which reads its words from the page's language. */
export function encoreBand(band: RemixNode, locale: EncoreLocale = "en"): RemixNode {
	return (
		<AppPage scope="encore" locale={locale}>
			<EncoreLanguage copy={ENCORE_COPY[locale]}>{band}</EncoreLanguage>
		</AppPage>
	);
}

/** Shows a band of Wakaba's landing, which reads its words from the page's language. */
export function wakabaBand(band: RemixNode, locale: BandLocale = "en"): RemixNode {
	return (
		<AppPage scope="wakaba" locale={locale}>
			<WakabaLanguage copy={WAKABA_COPY[locale]}>{band}</WakabaLanguage>
		</AppPage>
	);
}

/** Shows a band of the Malfoid stickers' landing. */
export function malfoidBand(band: RemixNode, locale: BandLocale = "en"): RemixNode {
	return (
		<AppPage scope="malfoid" locale={locale}>
			{band}
		</AppPage>
	);
}

/** Shows a band of Malfoid Puzzle's landing. */
export function puzzleBand(band: RemixNode, locale: BandLocale = "en"): RemixNode {
	return (
		<AppPage scope="malfoid-puzzle" locale={locale}>
			{band}
		</AppPage>
	);
}

/** Shows a band of the apps showcase in the wide page of the blog it belongs to. */
export function showcaseBand(band: RemixNode, locale: PageLocale): RemixNode {
	return (
		<BlogLayout
			assets={STORY_ASSETS}
			locale={locale}
			title="A band"
			description="A band of the apps showcase"
			activePath="/apps"
			translated
			wide
		>
			<main>{band}</main>
		</BlogLayout>
	);
}
