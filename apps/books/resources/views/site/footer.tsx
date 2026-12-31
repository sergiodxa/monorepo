/**
 * The footer every book page shares: the wordmark and a line on the book, the book's pages
 * and the author's links in two columns, and the copyright for the year the page is served.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { m } from "@sdxc/u/size";
import { SiteFooter } from "@sdxc/ui/landing";

import Wordmark from "~/resources/views/site/wordmark";

namespace BookFooter {
	export interface Props {
		/** The book's landing. */
		landing: string;
		/** The book's short title, for the wordmark. */
		title: string;
		/** One line on what the book is. */
		tagline: string;
		/** The sample chapter's page, when the book has one. */
		sample?: string;
		/** The upgrade page, when the book has one. */
		upgrade?: string;
		/**
		 * The year the copyright names.
		 * @default The year the page is served in, so the line never goes stale.
		 */
		year?: number;
	}
}

/**
 * Reads the year on every render, so a page served across New Year names the right one.
 *
 * @param handle Runtime handle carrying the book's pages.
 * @returns The render function producing the footer.
 */
export default function BookFooter(handle: Handle<BookFooter.Props>) {
	return () => {
		let {
			landing,
			sample,
			tagline,
			title,
			upgrade,
			year = new Date().getUTCFullYear(),
		} = handle.props;
		let columns = [
			{
				title: "The book",
				links: [
					...(sample ? [{ href: sample, label: "Free chapter" }] : []),
					{ href: `${landing}#pricing`, label: "Pricing" },
					...(upgrade ? [{ href: upgrade, label: "Upgrade" }] : []),
					{ href: `${landing}#faq`, label: "Questions" },
				],
			},
			{
				title: "Author",
				links: [
					{ href: "https://sergiodxa.com", label: "sergiodxa.com" },
					{ href: "https://x.com/sergiodxa", label: "@sergiodxa on X" },
					{ href: "mailto:hello@sergiodxa.com", label: "hello@sergiodxa.com" },
				],
			},
		];

		return (
			<SiteFooter ruled mix={[raw({ marginBlockStart: "auto" })]}>
				<SiteFooter.Label>Footer</SiteFooter.Label>
				<SiteFooter.Brand>
					<SiteFooter.Mark>
						<Wordmark href={landing} title={title} />
					</SiteFooter.Mark>
					<SiteFooter.Tagline>{tagline}</SiteFooter.Tagline>
				</SiteFooter.Brand>
				<SiteFooter.Columns>
					{columns.map((column) => (
						<SiteFooter.Column key={column.title}>
							<SiteFooter.ColumnTitle>{column.title}</SiteFooter.ColumnTitle>
							<SiteFooter.ColumnList>
								{column.links.map((link) => (
									<SiteFooter.ColumnLink key={link.href} href={link.href}>
										{link.label}
									</SiteFooter.ColumnLink>
								))}
							</SiteFooter.ColumnList>
						</SiteFooter.Column>
					))}
				</SiteFooter.Columns>
				<SiteFooter.Bottom>
					<SiteFooter.Legal>
						<p mix={[m(0)]}>© {year} Sergio Xalambrí. All rights reserved.</p>
					</SiteFooter.Legal>
				</SiteFooter.Bottom>
			</SiteFooter>
		);
	};
}
