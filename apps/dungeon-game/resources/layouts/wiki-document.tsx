/**
 * The HTML document of the wiki's pages. They are cached once for every reader, so it says the
 * same to all of them, and its only script is the wiki's own, which the policy allows by its hash.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { WikiDocument } from "@sdxc/wiki";
import type { Handle } from "remix/component";
import type { RequestContext } from "remix/router";

import { SpoilerScript } from "@sdxc/wiki";
import { unsafeHTML } from "remix/component";

import type { AppContext } from "~/app/initializers/router";

import { WIKI_NAME } from "~/config/constants";

namespace WikiDocumentLayout {
	export interface Props {
		page: WikiDocument;
		assets: DocumentAssets;
		/** The site's address, since search engines need whole URLs. */
		origin: string;
	}
}

/** The document around a screen. The wiki's styles come first, because they declare the order of the layers. */
function WikiDocumentLayout(handle: Handle<WikiDocumentLayout.Props>) {
	return () => {
		let { assets, origin, page } = handle.props;
		let title = page.title === WIKI_NAME ? WIKI_NAME : `${page.title} · ${WIKI_NAME}`;
		return (
			<html lang={page.language}>
				<head>
					<meta charSet="utf-8" />
					<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
					<title>{title}</title>
					<meta name="description" content={page.description} />
					{page.index ? null : <meta name="robots" content="noindex" />}
					{page.index ? <link rel="canonical" href={origin + page.canonical} /> : null}
					{page.alternates.map(({ href, language }) => (
						<link key={language} rel="alternate" hrefLang={language} href={origin + href} />
					))}
					<link rel="icon" type="image/png" href="/icon-192.png" />
					<style innerHTML={unsafeHTML(page.stylesheet)} />
					{assets.stylesheets.map((href) => (
						<link key={href} rel="stylesheet" href={href} />
					))}
					<SpoilerScript />
				</head>
				<body>{page.body}</body>
			</html>
		);
	};
}

/** Answers a screen of the wiki inside its document, with the status and cache headers the wiki chose. */
export function renderWiki(
	context: RequestContext,
	page: WikiDocument,
	init: ResponseInit,
): Response | Promise<Response> {
	let { assets, render, url } = context as unknown as AppContext;
	return render(<WikiDocumentLayout page={page} assets={assets} origin={url.origin} />, init);
}
