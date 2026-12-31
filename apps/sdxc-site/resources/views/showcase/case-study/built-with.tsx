/**
 * What a showcase item is made of: every package it installs and every component it imports, each
 * linked to its reference.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { gap, grid, gridTemplate, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { font, leading, text, weight } from "@sdxc/u/typography";

import type { ShowcaseUsage } from "~/scripts/showcase-usage";

import { pkgHref } from "~/app/services/package-sites";
import { isUiSubpath } from "~/app/services/ui-subpaths";
import SectionBlock from "~/resources/components/section-block";

namespace UsageList {
	export interface Props {
		id: string;
		title: string;
		links: Array<{ label: string; href: string }>;
	}
}

/** One titled list of links to the reference pages of what the item imports. */
function UsageList(handle: Handle<UsageList.Props>) {
	return () => {
		let { id, links, title } = handle.props;
		return (
			<div id={id} mix={[vstack({ gap: 3, align: "stretch" })]}>
				<h3 mix={[m(0), text("base"), weight("semibold")]}>{title}</h3>
				<ul
					mix={[
						grid(),
						gridTemplate({ columns: "repeat(auto-fill, minmax(min(100%, 12rem), 1fr))" }),
						gap(2, 4),
						m(0),
						p(0),
						text("sm"),
						font("mono"),
						raw({ listStyle: "none" }),
					]}
				>
					{links.map((link) => (
						<li key={link.href}>
							<a href={link.href}>{link.label}</a>
						</li>
					))}
				</ul>
			</div>
		);
	};
}

namespace CaseStudyBuiltWith {
	export interface Props {
		usage: ShowcaseUsage;
	}
}

/** The packages, then the UI components when it uses any. */
export default function CaseStudyBuiltWith(handle: Handle<CaseStudyBuiltWith.Props>) {
	return () => {
		let { usage } = handle.props;

		return (
			<SectionBlock id="built-with" title="Built with" tone="tinted">
				<UsageList
					id="packages"
					title={`${usage.packages.length} @sdxc/* ${usage.packages.length === 1 ? "package" : "packages"}`}
					links={usage.packages.map((name) => ({
						label: name,
						href: pkgHref.site(name.slice("@sdxc/".length)),
					}))}
				/>
				{usage.components.length > 0 ? (
					<UsageList
						id="components"
						title={`${usage.components.length} @sdxc/ui components, mixins and behaviors`}
						links={usage.components.map((component) => ({
							label: component.name,
							href: uiPageHref(component.path),
						}))}
					/>
				) : null}
				<p mix={[m(0), text("sm"), fg("neutral"), leading("relaxed")]}>
					Read from the imports in its source at build time.
				</p>
			</SectionBlock>
		);
	};
}

/**
 * A `@sdxc/ui` page by its path under the package, as the usage list records it: an export's
 * `<subpath>/<slug>`, or a component's slug.
 */
function uiPageHref(path: string): string {
	let [first = "", slug] = path.split("/");
	if (slug !== undefined && isUiSubpath(first)) return pkgHref.item("ui", first, slug);
	return pkgHref.item("ui", "components", path);
}
