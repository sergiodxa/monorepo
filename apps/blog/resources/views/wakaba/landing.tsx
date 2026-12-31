/**
 * Wakaba's landing at `/apps/wakaba`: the app shown rather than described, in real screens
 * framed as phones, its four companions, the bonsai that grows with practice and the widgets,
 * in the app's cream-and-vermilion look on its own shell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { HeadingScope } from "@sdxc/ui";

import type { PageLocale } from "~/app/services/page-locale";

import { WakabaLayout } from "~/resources/layouts/wakaba";
import { BonsaiBand } from "~/resources/views/wakaba/bonsai";
import { Companions } from "~/resources/views/wakaba/landing/companions";
import { Details } from "~/resources/views/wakaba/landing/details";
import { Download } from "~/resources/views/wakaba/landing/download";
import { Exercises } from "~/resources/views/wakaba/landing/exercises";
import { Flashcards } from "~/resources/views/wakaba/landing/flashcards";
import { Hero } from "~/resources/views/wakaba/landing/hero";
import { KanaTracing } from "~/resources/views/wakaba/landing/kana-tracing";
import { Privacy } from "~/resources/views/wakaba/landing/privacy";
import { Questions } from "~/resources/views/wakaba/landing/questions";
import { Widgets } from "~/resources/views/wakaba/landing/widgets";
import { WAKABA_COPY, WakabaLanguage } from "~/resources/views/wakaba/parts";
import { PathBand } from "~/resources/views/wakaba/path";
import routes from "~/routes/web";

/** Types used by the landing's renderer. */
export namespace WakabaLandingView {
	/** Data required to render the page. */
	export interface Model {
		/** The language the page is written in. */
		locale: PageLocale;
	}
}

/**
 * The page, band by band: the promise over three real screens, a tour of the path, the
 * companions, the flashcards, the exercises, kana tracing, the bonsai, the widgets, privacy,
 * the questions a learner asks first, and the download once more.
 *
 * @returns View function rendering the landing.
 */
export function WakabaLandingView() {
	return ({ model, assets }: { model: WakabaLandingView.Model; assets: DocumentAssets }) => {
		let copy = WAKABA_COPY[model.locale];
		return (
			<WakabaLayout
				assets={assets}
				copy={copy}
				bilingual
				title={copy.meta.title}
				description={copy.meta.description}
				path={routes.wakaba.landing.href()}
			>
				<WakabaLandingContent locale={model.locale} />
			</WakabaLayout>
		);
	};
}

/**
 * The landing's `main`, every band in order, apart from the document so a browser test can
 * mount the page's content alone and measure it.
 *
 * @returns The render function producing the bands.
 */
export function WakabaLandingContent(handle: Handle<{ locale?: PageLocale }>) {
	return () => (
		<WakabaLanguage copy={WAKABA_COPY[handle.props.locale ?? "en"]}>
			<main>
				<HeadingScope>
					<Hero />
					<PathBand />
					<Companions />
					<Flashcards />
					<Exercises />
					<KanaTracing />
					<Details />
					<BonsaiBand />
					<Widgets />
					<Privacy />
					<Questions />
					<Download />
				</HeadingScope>
			</main>
		</WakabaLanguage>
	);
}
