/**
 * Live preview for `DocsPageHeader`: a reference page opening with its trail, a title a
 * reader types, the lead, a plan notice and the meta row holding the date and page actions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { fg } from "@sdxc/u/color";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { DocsPageHeader, PageActions } from "@sdxc/ui/docs";

/** The source the page shows, matching the markup below. */
const CODE = `<DocsPageHeader>
	<DocsPageHeader.Crumbs aria-label="Breadcrumb">
		<DocsPageHeader.Crumb href="/docs">Docs</DocsPageHeader.Crumb>
		<DocsPageHeader.Crumb>Packages</DocsPageHeader.Crumb>
		<DocsPageHeader.Crumb current>@sdxc/result</DocsPageHeader.Crumb>
	</DocsPageHeader.Crumbs>
	<DocsPageHeader.Title mono>@sdxc/result</DocsPageHeader.Title>
	<DocsPageHeader.Description>
		Return failures as values, so every caller sees the error it has to handle.
	</DocsPageHeader.Description>
	<PlanNotice>Available on every plan</PlanNotice>
	<DocsPageHeader.Meta>
		<DocsPageHeader.Updated>
			Last updated <time dateTime="2026-10-12">Oct 12, 2026</time>
		</DocsPageHeader.Updated>
		<PageActions>…</PageActions>
	</DocsPageHeader.Meta>
</DocsPageHeader>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<DocsPageHeader>
			<DocsPageHeader.Crumbs aria-label="Breadcrumb">
				<DocsPageHeader.Crumb href="#docs">Docs</DocsPageHeader.Crumb>
				<DocsPageHeader.Crumb>Packages</DocsPageHeader.Crumb>
				<DocsPageHeader.Crumb current>@sdxc/result</DocsPageHeader.Crumb>
			</DocsPageHeader.Crumbs>
			<DocsPageHeader.Title mono>@sdxc/result</DocsPageHeader.Title>
			<DocsPageHeader.Description>
				Return failures as values, so every caller sees the error it has to handle.
			</DocsPageHeader.Description>
			<p mix={[m(0), text("sm"), fg("neutral.muted")]}>Works in Workers, Bun and Node.</p>
			<DocsPageHeader.Meta>
				<DocsPageHeader.Updated>
					Last updated <time dateTime="2026-10-12">Oct 12, 2026</time>
				</DocsPageHeader.Updated>
				<PageActions>
					<PageActions.Copy href="#result.md" copied="Copied" failed="Could not copy the page">
						Copy page
					</PageActions.Copy>
					<PageActions.More aria-label="More ways to use this page" />
					<PageActions.Menu aria-label="More ways to use this page">
						<PageActions.Link href="#result.md">
							<PageActions.LinkText>
								<PageActions.LinkTitle>View as Markdown</PageActions.LinkTitle>
							</PageActions.LinkText>
						</PageActions.Link>
					</PageActions.Menu>
				</PageActions>
			</DocsPageHeader.Meta>
		</DocsPageHeader>
	),
};
