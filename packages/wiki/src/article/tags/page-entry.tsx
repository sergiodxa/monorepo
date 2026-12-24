/**
 * A page as lists show it: its icon and its title in one link, with the page being read set apart. Every tag
 * that lists pages draws them with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { inlineFlex, items } from "@sdxc/u/layout";
import { bs, is, minBs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { textDecoration, weight } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui/link";

import type { PageSummary } from "../../types.js";

import { ArticleScope } from "../scope.js";
import { safeURL } from "../urls.js";

/** Links a page of a list. Its title keeps its own language, which a page not translated yet differs in. */
export function PageEntry(handle: Handle<{ page: PageSummary }>) {
	return () => {
		let { page } = handle.props;
		let scope = handle.context.get(ArticleScope);
		let icon = page.icon === undefined ? undefined : safeURL(page.icon);
		return (
			<Link
				href={scope.address(page.slug)}
				lang={page.language}
				aria-current={page.slug === scope.slug ? "page" : undefined}
				data-wiki-entry
				mix={[
					inlineFlex(),
					items("center"),
					minBs(9),
					raw({ columnGap: "0.4em", maxInlineSize: "100%" }),
					when("&[aria-current]", [
						fg("neutral.emphasis"),
						weight("semibold"),
						textDecoration("none"),
					]),
				]}
			>
				{icon && (
					<img
						src={icon}
						alt=""
						loading="lazy"
						mix={[is("1.5em"), bs("1.5em"), raw({ objectFit: "contain", flex: "none" })]}
					/>
				)}
				{page.title}
			</Link>
		);
	};
}
