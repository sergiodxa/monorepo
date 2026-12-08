/**
 * The compact footer closing a docs page inside the content and rail columns, as pieces: the
 * page's own closing pieces (a byline, feedback, an edit link) over one row of legal and site
 * links, so the docked sidebar keeps running to the viewport's foot beside it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { borderEdge, fg } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { flex, flexWrap, gap, items, justify, vstack } from "@sdxc/u/layout";
import { m, minIs, p, pbe, pbs } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { text } from "@sdxc/u/typography";

/**
 * Prop types for {@link DocsFooter} and its parts.
 */
export namespace DocsFooter {
	/** Native `<footer>` attributes, with `.Content` and `.Meta` as children. */
	export interface Props extends TagProps<"footer"> {}

	/** Native `<div>` attributes, with the page's closing pieces as children. */
	export interface ContentProps extends TagProps<"div"> {}

	/** Native `<div>` attributes, with a `.Legal` and `.Links` as children. */
	export interface MetaProps extends TagProps<"div"> {}

	/** Native `<p>` attributes, with the copyright or legal line, such as "© 2026 Acme". */
	export interface LegalProps extends TagProps<"p"> {}

	/** Native `<nav>` attributes; `aria-label` names the landmark, such as "Site". */
	export interface LinksProps extends TagProps<"nav"> {}

	/** Native `<a>` attributes, with the destination's name as children. */
	export type LinkProps = TagProps<"a">;
}

/**
 * Renders the footer: what it holds stacked 1.5rem apart under a hairline, in small muted
 * text. Write it in `DocsLayout.Footer`, which confines it to the article and rail.
 *
 * @param handle Runtime handle carrying the footer's props.
 * @returns The render function producing the footer's markup.
 * @example
 * <DocsFooter>
 * 	<DocsFooter.Content><AuthorNote /></DocsFooter.Content>
 * 	<DocsFooter.Meta>
 * 		<DocsFooter.Legal>© 2026 Acme</DocsFooter.Legal>
 * 		<DocsFooter.Links aria-label="Site"><DocsFooter.Link href="/privacy">Privacy</DocsFooter.Link></DocsFooter.Links>
 * 	</DocsFooter.Meta>
 * </DocsFooter>
 */
export function DocsFooter(handle: Handle<DocsFooter.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<footer
				{...rest}
				data-slot="docs-footer"
				mix={mergeMix(
					[
						vstack({ gap: 6, align: "stretch" }),
						minIs(0),
						pbs("2rem"),
						pbe("2.5rem"),
						borderEdge("block-start", { color: "neutral.border", width: 1, style: "solid" }),
						text("sm"),
						fg("neutral.muted"),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The page's own closing pieces, stacked 1rem apart above the link row.
 *
 * @param handle Runtime handle carrying the block's props.
 * @returns The render function producing the block.
 */
DocsFooter.Content = function DocsFooterContent(handle: Handle<DocsFooter.ContentProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-footer-content"
				mix={mergeMix([vstack({ gap: 4, align: "stretch" })], mix)}
			/>
		);
	};
};

/**
 * The legal line and the links on one row, pushed to either end, that wraps on a narrow
 * screen.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 */
DocsFooter.Meta = function DocsFooterMeta(handle: Handle<DocsFooter.MetaProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-footer-meta"
				mix={mergeMix(
					[flex(), flexWrap("wrap"), items("center"), justify("between"), gap(2, 6)],
					mix,
				)}
			/>
		);
	};
};

/**
 * The copyright or legal line that opens the link row.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the line.
 */
DocsFooter.Legal = function DocsFooterLegal(handle: Handle<DocsFooter.LegalProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <p {...rest} data-slot="docs-footer-legal" mix={mergeMix([m(0)], mix)} />;
	};
};

/**
 * The legal and site links as a navigation landmark over a wrapping list, in the order
 * written.
 *
 * @param handle Runtime handle carrying the landmark's props.
 * @returns The render function producing the landmark.
 */
DocsFooter.Links = function DocsFooterLinks(handle: Handle<DocsFooter.LinksProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<nav {...rest} data-slot="docs-footer-links">
				<ul mix={[flex(), flexWrap("wrap"), gap(2, 5), m(0), p(0), raw({ listStyle: "none" })]}>
					{children}
				</ul>
			</nav>
		);
	};
};

/**
 * One destination in the link row, muted until hovered.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the list item and its link.
 */
DocsFooter.Link = function DocsFooterLink(handle: Handle<DocsFooter.LinkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li>
				<a
					{...rest}
					data-slot="docs-footer-link"
					mix={mergeMix([fg("neutral.muted"), hover(fg("neutral.emphasis"))], mix)}
				/>
			</li>
		);
	};
};
