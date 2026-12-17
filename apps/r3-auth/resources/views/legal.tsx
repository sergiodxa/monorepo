/**
 * A legal document set for reading: one narrow column with the server's mark above it and the
 * other document under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";
import type { Handle } from "remix/component";

import { toRemix } from "@sdxc/markdown/remix";
import { borderEdge, fg } from "@sdxc/u/color";
import { flex, flexCol, gap, hstack, items } from "@sdxc/u/layout";
import { m, maxIs, mi, p, pbs } from "@sdxc/u/size";
import { balance, text } from "@sdxc/u/typography";
import { Heading, Link, Logo, Typeset } from "@sdxc/ui";

import { AUTH_SERVER_NAME } from "~/config/oidc";

/** Width of the column, for lines of about 75 characters. */
const COLUMN_MEASURE = "42rem";

namespace LegalView {
	export interface Props {
		title: string;
		body: Markdown.Document;
		/** The other legal documents. */
		links: ReadonlyArray<{ label: string; href: string }>;
	}
}

/** Renders the document between the server's name and the links to the others. */
export default function LegalView(handle: Handle<LegalView.Props>) {
	return () => {
		let { title, body, links } = handle.props;

		return (
			<div mix={[flex(), flexCol(), gap(10), maxIs(COLUMN_MEASURE), mi("auto"), p(10, 5)]}>
				<header mix={[flex(), flexCol(), items("start"), gap(8)]}>
					<div mix={[hstack({ gap: 3, align: "center" }), text("sm"), fg("neutral.muted")]}>
						<Logo>
							<Logo.Fallback aria-hidden="true">{AUTH_SERVER_NAME.charAt(0)}</Logo.Fallback>
						</Logo>
						{AUTH_SERVER_NAME}
					</div>
					<Heading level={1} mix={[m(0), text("4xl"), balance()]}>
						{title}
					</Heading>
				</header>

				<main>
					<Typeset preset="reading">{toRemix(body)}</Typeset>
				</main>

				<footer
					mix={[
						hstack({ gap: 4 }),
						pbs(6),
						borderEdge("block-start", { color: "neutral", width: 1 }),
						text("sm"),
					]}
				>
					{links.map((link) => (
						<Link key={link.href} href={link.href} color="neutral">
							{link.label}
						</Link>
					))}
				</footer>
			</div>
		);
	};
}
