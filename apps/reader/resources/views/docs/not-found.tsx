/**
 * What a help address that names no page shows: the words the reader was after, read back from
 * the address, and the pages people look for most.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { bg } from "@sdxc/u/color";
import { DocsNotFound } from "@sdxc/ui/docs";

import type { LandingTranslate } from "~/resources/components/marketing/landing-translate";
import type { DocSlug } from "~/resources/docs/registry";

import { pageLink } from "~/resources/docs/registry";

/** The pages a 404 offers, which are the ones people arrive at docs looking for. */
const NOT_FOUND_SLUGS: DocSlug[] = ["getting-started", "import-opml", "plans", "feed-not-updating"];

export namespace HelpNotFound {
	export interface Props {
		t: LandingTranslate;
		/** What the address was looking for, in words. */
		query: string;
	}
}

/** Renders the message over the links, so a stale address still leads into the help. */
export default function HelpNotFound(handle: Handle<HelpNotFound.Props>) {
	return () => {
		let { query, t } = handle.props;
		let links = NOT_FOUND_SLUGS.map((slug) => pageLink(t, slug));

		return (
			<DocsNotFound>
				<DocsNotFound.Header>
					<DocsNotFound.Eyebrow>{t("docs.notFound.eyebrow")}</DocsNotFound.Eyebrow>
					<DocsNotFound.Title>{t("docs.notFound.title")}</DocsNotFound.Title>
					<DocsNotFound.Body>{t("docs.notFound.body")}</DocsNotFound.Body>
					<DocsNotFound.Path mix={[bg("neutral.bg-tint-hover")]}>{query}</DocsNotFound.Path>
				</DocsNotFound.Header>
				<DocsNotFound.Links>
					<DocsNotFound.LinksTitle>{t("docs.notFound.links")}</DocsNotFound.LinksTitle>
					<DocsNotFound.List>
						{links.map((link) => (
							<DocsNotFound.Link key={link.href} href={link.href}>
								<DocsNotFound.LinkTitle>{link.title}</DocsNotFound.LinkTitle>
								<DocsNotFound.LinkDescription>{link.description}</DocsNotFound.LinkDescription>
							</DocsNotFound.Link>
						))}
					</DocsNotFound.List>
				</DocsNotFound.Links>
			</DocsNotFound>
		);
	};
}
