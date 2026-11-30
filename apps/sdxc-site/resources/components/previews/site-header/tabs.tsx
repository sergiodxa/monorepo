/**
 * Live example for `SiteHeader.Tabs`: a collection's sections as colour-keyed tabs under the
 * bar, the current one filled, folding on a phone into a disclosure that opens onto search
 * and a grid of the same sections.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { SiteHeader } from "@sdxc/ui/landing";

import { BeaconLogo } from "~/resources/components/previews/site-header";

/** The source the page shows, matching the markup below. */
const CODE = `<SiteHeader>
	<SiteHeader.Brand>
		<a href="/" aria-label="Beacon home"><BeaconLogo /></a>
	</SiteHeader.Brand>
	<SiteHeader.Tabs aria-label="Collections">
		<SiteHeader.TabsSummary>Open the collections</SiteHeader.TabsSummary>
		<SiteHeader.TabsSearch>
			<form method="get" action="/search" role="search">…</form>
		</SiteHeader.TabsSearch>
		<SiteHeader.Tab href="/records" color="var(--ui-danger-bg-solid)">
			<SiteHeader.TabKey>A</SiteHeader.TabKey>
			Records
		</SiteHeader.Tab>
		<SiteHeader.Tab href="/photographs" color="var(--ui-brand-bg-solid)" aria-current="page">
			<SiteHeader.TabKey>B</SiteHeader.TabKey>
			Photographs
		</SiteHeader.Tab>
		…
	</SiteHeader.Tabs>
</SiteHeader>`;

/** One collection and the colour its tab is keyed by. */
interface Section {
	key: string;
	label: string;
	href: string;
	color: string;
}

const SECTIONS: Section[] = [
	{ key: "A", label: "Records", href: "#records", color: "var(--ui-danger-bg-solid)" },
	{ key: "B", label: "Photographs", href: "#photographs", color: "var(--ui-brand-bg-solid)" },
	{ key: "C", label: "Games", href: "#games", color: "var(--ui-success-bg-solid)" },
	{ key: "D", label: "Journeys", href: "#journeys", color: "var(--ui-chart-6)" },
	{ key: "E", label: "Keys", href: "#keys", color: "var(--ui-chart-5)" },
];

/** What the preview registry reads: the title, the source to show, and the header to draw. */
export default {
	title: "Colour-keyed section tabs",
	code: CODE,
	flush: true,
	viewports: true,
	render: () => (
		<SiteHeader>
			<SiteHeader.Brand>
				<a href="#top" aria-label="Beacon home" mix={[fg("neutral.emphasis")]}>
					<BeaconLogo />
				</a>
			</SiteHeader.Brand>
			<SiteHeader.Tabs aria-label="Collections">
				<SiteHeader.TabsSummary>Open the collections</SiteHeader.TabsSummary>
				<SiteHeader.TabsSearch>
					<form method="get" action="#search" role="search" mix={[raw({ display: "flex" })]}>
						<input
							type="search"
							name="q"
							aria-label="Search the collections"
							placeholder="Search every collection"
							mix={[
								raw({
									flex: "1 1 auto",
									minInlineSize: "0",
									minBlockSize: "2.75rem",
									paddingInline: "0.75rem",
									border: "1px solid var(--ui-neutral-border)",
									borderRadius: "0.5rem",
									backgroundColor: "var(--ui-bg)",
									color: "var(--ui-neutral-fg-emphasis)",
									font: "inherit",
								}),
							]}
						/>
					</form>
				</SiteHeader.TabsSearch>
				{SECTIONS.map((section) => (
					<SiteHeader.Tab
						href={section.href}
						color={section.color}
						aria-current={section.key === "B" ? "page" : undefined}
					>
						<SiteHeader.TabKey>{section.key}</SiteHeader.TabKey>
						{section.label}
					</SiteHeader.Tab>
				))}
			</SiteHeader.Tabs>
		</SiteHeader>
	),
};
