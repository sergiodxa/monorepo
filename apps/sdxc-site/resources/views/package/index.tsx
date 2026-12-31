/**
 * Every published package under its group, each linking to its own site, with a button that opens
 * search for a reader who already knows the name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { SearchIcon } from "@sdxc/icons";
import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font, text, textTransform, tracking } from "@sdxc/u/typography";
import { Button, Keyboard } from "@sdxc/ui";
import { DocsPageHeader } from "@sdxc/ui/docs";

import type { PackageGroup } from "~/app/services/packages";

import { pkgHref } from "~/app/services/package-sites";
import RuledGrid, { RuledCell } from "~/resources/components/ruled-grid";
import { SEARCH_DIALOG_ID } from "~/resources/components/search-trigger";

namespace PackagesView {
	export interface Props {
		description: string;
		groups: PackageGroup[];
	}
}

/** The packages by the problem they solve. */
export default function PackagesView(handle: Handle<PackagesView.Props>) {
	return () => {
		let { description, groups } = handle.props;

		return (
			<article mix={[mf("h-feed")]}>
				<DocsPageHeader>
					<DocsPageHeader.Title>
						<span mix={[mf("p-name")]}>Every package</span>
					</DocsPageHeader.Title>
					<DocsPageHeader.Description>
						<span mix={[mf("p-summary")]}>{description}</span>
					</DocsPageHeader.Description>
				</DocsPageHeader>

				<div mix={[m("2rem", 0, 0, 0)]}>
					<Button
						type="button"
						color="neutral"
						variant="outline"
						commandfor={SEARCH_DIALOG_ID}
						command="show-modal"
					>
						<SearchIcon size={16} aria-hidden="true" />
						Search the packages
						<Keyboard mix={[fg("inherit")]}>⌘K</Keyboard>
					</Button>
				</div>

				<div mix={[vstack({ gap: 10, align: "stretch" }), m("3rem", 0, 0, 0)]}>
					{groups.map((group) => (
						<section key={group.title} mix={[vstack({ gap: 4, align: "stretch" })]}>
							<h2
								mix={[
									m(0),
									font("mono"),
									text("xs"),
									textTransform("uppercase"),
									tracking("widest"),
									fg("neutral"),
								]}
							>
								{group.title}
							</h2>

							<RuledGrid min="16rem">
								{group.packages.map((entry) => (
									<RuledCell
										key={entry.name}
										href={pkgHref.site(entry.directory)}
										name={entry.name}
										description={entry.description}
										entry
									/>
								))}
							</RuledGrid>
						</section>
					))}
				</div>
			</article>
		);
	};
}
