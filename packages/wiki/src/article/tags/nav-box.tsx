/**
 * A box of related pages, which readers go through to the next one: every page of a category, in a row per
 * group. A page places one with a tag, or the wiki ends every page of a category with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { bg, border, borderEdge, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { flex, hidden } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { print } from "@sdxc/u/responsive";
import { m, minIs, p, pb, pi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { overflowWrap, text, textAlign, weight } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui/link";

import type { NavBox as NavBoxData } from "../../contracts.js";

import { navBoxRows } from "../lists.js";
import { ArticleScope } from "../scope.js";

import { PageEntry } from "./page-entry.js";

/** Types of {@link NavBox}. */
export namespace NavBox {
	/** The attributes of `<nav-box category="Enemies" groups={["Caves", "Forest"]} />`. */
	export interface Props extends NavBoxData {
		category: string;
		children?: RemixNode;
	}
}

/** Draws the box; nothing for one whose only page is the one being read. */
export function NavBox(handle: Handle<NavBox.Props>) {
	return () => {
		let { category, title } = handle.props;
		let scope = handle.context.get(ArticleScope);
		let rows = navBoxRows(handle.props, scope, scope.slug);
		if (rows.length === 0) return null;

		let about = scope.category(category);
		let titleId = `${handle.id}-title`;
		return (
			<nav
				aria-labelledby={titleId}
				data-wiki-nav-box
				mix={[
					text("sm"),
					minIs(0),
					rounded("md"),
					border({ color: "neutral.border", width: 1 }),
					overflow("clip"),
					overflowWrap("anywhere"),
					raw({ clear: "both" }),
					print(hidden()),
				]}
			>
				<p
					id={titleId}
					mix={[
						when("&&", m(0)),
						pi(3),
						pb(2),
						bg("neutral.tint"),
						fg("neutral.emphasis"),
						text("base"),
						textAlign("center"),
						weight("semibold"),
					]}
				>
					<Link href={about.href}>{title ?? about.title}</Link>
				</p>
				{rows.map((row, index) => (
					<Row key={row.category ?? ""} id={`${handle.id}-${index}`} category={row.category}>
						{row.pages.map((page) => (
							<li key={page.slug} data-slot="wiki-page" mix={[when("&&", m(0))]}>
								<PageEntry page={page} />
							</li>
						))}
					</Row>
				))}
			</nav>
		);
	};
}

/** The pages of a group beside its name, or below it where there is no room for both. */
function Row(handle: Handle<{ id: string; category: string | null; children?: RemixNode }>) {
	return () => {
		let { id, category, children } = handle.props;
		let group = category === null ? null : handle.context.get(ArticleScope).category(category);
		return (
			<div
				mix={[
					flex(),
					raw({ flexWrap: "wrap" }),
					borderEdge("block-start", { color: "neutral", width: 1 }),
				]}
			>
				{group && (
					<p
						id={id}
						mix={[
							when("&&", m(0)),
							pi(3),
							pb(2),
							raw({ flex: "1 1 8rem" }),
							bg("neutral.tint"),
							fg("neutral.emphasis"),
							weight("medium"),
						]}
					>
						<Link href={group.href}>{group.title}</Link>
					</p>
				)}
				<ul
					aria-labelledby={group ? id : undefined}
					mix={[
						flex(),
						m(0),
						when("&&", p(0)),
						raw({
							flex: "999 1 20rem",
							flexWrap: "wrap",
							columnGap: "1.25rem",
							minInlineSize: 0,
						}),
						when("&&", [pi(3), raw({ listStyleType: "none" })]),
					]}
				>
					{children}
				</ul>
			</div>
		);
	};
}
