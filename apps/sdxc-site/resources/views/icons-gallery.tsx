/**
 * The icon gallery: how to install and use the icons, who draws them, and every one of them
 * behind a filter and the controls that restyle it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { LUCIDE_VERSION } from "@sdxc/icons";
import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Callout, CodeBlock } from "@sdxc/ui";
import { DocsPageHeader, InstallCommand } from "@sdxc/ui/docs";

import type { IconStyle } from "~/app/services/icon-style";
import type { IconEntry } from "~/app/services/icons";

import { filterIcons, LUCIDE_LINKS } from "~/app/services/icons";
import { pkgHref } from "~/app/services/package-sites";
import { PACKAGE_MANAGER_KEY, REMEMBERED_TABS } from "~/app/services/remembered-tabs";
import { CODE_LABELS, TERMINAL_TITLE } from "~/resources/components/docs-labels";
import { EntryContent, EntrySummary, EntryTitle } from "~/resources/components/entry";
import IconControls from "~/resources/components/icon-controls";
import IconDialog from "~/resources/components/icon-dialog";
import IconGrid, { ICON_FRAME_ATTRIBUTE } from "~/resources/components/icon-grid";
import IconSprite from "~/resources/components/icon-sprite";
import PageActions from "~/resources/components/page-actions";
import ReferenceSection from "~/resources/components/reference-section";

/** The two ways to render an icon, which is all a reader needs before picking one. */
const USAGE = `import { HeartIcon, Icon } from "@sdxc/icons";

<HeartIcon aria-hidden="true" />
<Icon name="heart" aria-hidden="true" />`;

/** The grid the controls narrow and the dialog opens from. */
const GRID_ID = "icon-grid";

/** The one dialog every tile opens. */
const DIALOG_ID = "icon-detail";

namespace IconsGalleryView {
	export interface Props {
		/** The published name, `@sdxc/icons`. */
		name: string;
		description: string;
		/** The package and the peers installed beside it. */
		packages: string[];
		/** The package manager the reader last picked. */
		manager?: string;
		packageHref: string;
		href: string;
		markdownHref: string;
		markdownUrl: string;
		sourceUrl: string;
		icons: IconEntry[];
		/** The words that narrow the grid. */
		query: string;
		style: IconStyle;
	}
}

/** The reference's header, its usage, then the grid with its controls and dialog. */
export default function IconsGalleryView(handle: Handle<IconsGalleryView.Props>) {
	return () => {
		let {
			description,
			href,
			icons,
			manager,
			markdownHref,
			markdownUrl,
			name,
			packageHref,
			packages,
			query,
			sourceUrl,
			style,
		} = handle.props;

		return (
			<article mix={[mf("h-entry"), vstack({ gap: 10, align: "stretch" })]}>
				<header mix={[vstack({ gap: 4, align: "stretch" })]}>
					<DocsPageHeader>
						<DocsPageHeader.Crumbs>
							<DocsPageHeader.Crumb href={pkgHref.index()}>Packages</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb href={packageHref}>{name}</DocsPageHeader.Crumb>
							<DocsPageHeader.Crumb current>Gallery</DocsPageHeader.Crumb>
						</DocsPageHeader.Crumbs>
						<DocsPageHeader.Title mono>
							<EntryTitle href={href}>{name}</EntryTitle>
						</DocsPageHeader.Title>
						<DocsPageHeader.Description>
							<EntrySummary>{description}</EntrySummary>
						</DocsPageHeader.Description>
						<DocsPageHeader.Meta>
							<PageActions
								markdownHref={markdownHref}
								markdownUrl={markdownUrl}
								sourceUrl={sourceUrl}
							/>
						</DocsPageHeader.Meta>
					</DocsPageHeader>

					<InstallCommand
						packages={packages}
						persist="cookie"
						selected={manager}
						labels={CODE_LABELS}
						aria-label={REMEMBERED_TABS[PACKAGE_MANAGER_KEY].label}
					>
						{TERMINAL_TITLE}
					</InstallCommand>

					<Callout
						kind="note"
						aria-label="Credit: These icons are Lucide’s"
						mix={[raw({ maxInlineSize: "none" })]}
					>
						<Callout.Title>These icons are Lucide’s</Callout.Title>
						<p mix={[m(0), raw({ maxInlineSize: "none" })]}>
							Every icon here is drawn by the{" "}
							<a href={LUCIDE_LINKS.home} mix={[fg("brand")]}>
								Lucide
							</a>{" "}
							contributors and published under the{" "}
							<a href={LUCIDE_LINKS.license} mix={[fg("brand")]}>
								ISC license
							</a>
							. @sdxc/icons packages Lucide {LUCIDE_VERSION} as remix/component components. Lucide’s{" "}
							<a href={LUCIDE_LINKS.docs} mix={[fg("brand")]}>
								own documentation
							</a>{" "}
							covers the design guidelines behind them, and if they serve your app,{" "}
							<a href={LUCIDE_LINKS.sponsor} mix={[fg("brand")]}>
								sponsor Lucide
							</a>
							.
						</p>
					</Callout>
				</header>

				<EntryContent>
					<ReferenceSection
						id="usage"
						title="Usage"
						lead="Import the icon you know by its component, or render one chosen at runtime by name."
					>
						<div mix={[vstack({ gap: 3, align: "stretch" })]}>
							<CodeBlock language="tsx" labels={CODE_LABELS} code={USAGE} />
							<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
								Props, defaults and accessible names are in the{" "}
								<a href={markdownHref} mix={[fg("brand")]}>
									package reference
								</a>
								.
							</p>
						</div>
					</ReferenceSection>

					<ReferenceSection
						id="icons"
						title="Icons"
						lead="Filter by name or tag, set the size and stroke, then open an icon for its code."
					>
						<div mix={[vstack({ gap: 6, align: "stretch" })]}>
							<IconControls
								action={href}
								gridId={GRID_ID}
								query={query}
								size={style.size}
								strokeWidth={style.strokeWidth}
								absoluteStrokeWidth={style.absoluteStrokeWidth}
								color={style.color}
								matching={filterIcons(icons, query).length}
								total={icons.length}
								version={LUCIDE_VERSION}
							/>
							<IconSprite />
							<IconGrid id={GRID_ID} icons={icons} query={query} style={style} />
							<IconDialog id={DIALOG_ID} gridId={GRID_ID} frameAttribute={ICON_FRAME_ATTRIBUTE} />
						</div>
					</ReferenceSection>
				</EntryContent>
			</article>
		);
	};
}
