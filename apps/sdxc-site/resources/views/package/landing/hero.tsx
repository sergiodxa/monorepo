/**
 * The first band of a package's own page: the package, how to install it, the guide to start
 * with, and how much its site holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flexWrap, hstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";

import type { PackageDeprecation } from "~/resources/content/deprecated";

import PackageHero from "~/resources/components/package-hero";
import { LANDING_HUB_ID } from "~/resources/views/package/landing/hub";

namespace LandingHero {
	export interface Props {
		/** The taxonomy group the package is listed under. */
		group?: string;
		/** The published name, `@sdxc/<directory>`. */
		name: string;
		href: string;
		description: string;
		/** A first look at the package in code, drawn beside the pitch. */
		example?: RemixNode;
		/** The package and the peers installed beside it. */
		packages: string[];
		/** The package manager the reader last picked. */
		manager?: string;
		markdownHref: string;
		markdownUrl: string;
		sourceUrl: string;
		/** The page the first button opens. */
		start: { title: string; href: string };
		apiHref: string;
		/** What to use instead, for a package the site no longer recommends. */
		deprecated?: PackageDeprecation;
		/** Short facts about the package's site, joined in one line. */
		facts: string[];
	}
}

/** The package as a pitch: its name, its install command, and where to go first. */
export default function LandingHero(handle: Handle<LandingHero.Props>) {
	return () => {
		let { apiHref, deprecated, description, example, facts, group, href, manager } = handle.props;
		let { markdownHref, markdownUrl, name, packages, sourceUrl, start } = handle.props;

		return (
			<PackageHero
				group={group}
				name={name}
				href={href}
				description={description}
				deprecated={deprecated}
				example={example}
				packages={packages}
				manager={manager}
				markdownHref={markdownHref}
				markdownUrl={markdownUrl}
				sourceUrl={sourceUrl}
			>
				<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
					<LinkButton href={start.href} size="lg" color="brand" variant="solid">
						{start.title}
					</LinkButton>
					<LinkButton href={apiHref} size="lg" color="neutral" variant="outline">
						API reference
					</LinkButton>
				</div>
				{facts.length > 0 ? (
					<p mix={[m(0), text("sm"), fg("neutral")]}>{facts.join(" · ")}</p>
				) : null}
				<a href={`#${LANDING_HUB_ID}`} mix={[text("sm"), fg("brand")]}>
					What's inside ↓
				</a>
			</PackageHero>
		);
	};
}
