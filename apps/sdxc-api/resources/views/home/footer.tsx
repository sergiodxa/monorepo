/**
 * The landing's footer: the author's card, which readers of microformats take as the page's
 * publisher, and the links out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mf } from "@sdxc/microformats/ui";
import { raw } from "@sdxc/u/general";
import { flex, flexWrap, gap } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";

import {
	AUTHOR_NAME,
	AUTHOR_PHOTO,
	AUTHOR_URL,
	DOCS_ORIGIN,
	SITE_BRAND,
	SITE_ORIGIN,
} from "~/config/site";
import { LINK } from "~/resources/views/home/styles";

/**
 * Renders the byline and the links in one row that wraps on a phone.
 *
 * @returns The render function producing the footer.
 */
export default function Footer() {
	return () => (
		<footer
			mix={[
				flex(),
				flexWrap(),
				gap(4, 6),
				raw({
					padding: "2rem clamp(1.5rem, 4vw, 3rem) 3rem",
					borderTop: "1px solid var(--apis-line)",
					color: "var(--apis-ink-soft)",
					fontSize: "0.9rem",
				}),
			]}
		>
			<p mix={[mf("p-author", "h-card"), m(0)]}>
				<a href={AUTHOR_URL} rel="author" mix={[mf("p-name", "u-url"), LINK]}>
					{AUTHOR_NAME}
				</a>
				<data mix={[mf("u-photo")]} value={AUTHOR_PHOTO} />
				<span aria-hidden="true"> · </span>
				<a href={SITE_ORIGIN} mix={[mf("u-url", "u-uid"), LINK]}>
					{SITE_BRAND}
				</a>
				<span aria-hidden="true"> · </span>
				<span mix={[mf("p-note")]}>Docs and packages stay free on npm and sdxc.dev.</span>
			</p>
			<a href={DOCS_ORIGIN} rel="me" mix={LINK}>
				sdxc.dev
			</a>
			<a href="https://x402.org/" mix={LINK}>
				x402.org
			</a>
			<a href="/v1" mix={LINK}>
				/v1
			</a>
			<a href="/health" mix={LINK}>
				/health
			</a>
		</footer>
	);
}
