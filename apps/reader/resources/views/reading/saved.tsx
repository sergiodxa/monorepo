/**
 * The posts a reader kept, as their page draws them: the list with the labels on each post,
 * what a refused label has to say, and what stands there before anything was kept.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { Alert, HeadingScope } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";

import type { ListPaging } from "~/app/http/controllers/list-paging";
import type { Timeline as TimelineView } from "~/resources/views/timeline";

import { timelineCopy } from "~/app/http/controllers/timeline-entries";
import { pageNote } from "~/resources/layouts/app";
import StalePlace from "~/resources/views/reading/stale-place";
import Timeline from "~/resources/views/timeline";
import routes from "~/routes/web";

export namespace SavedPosts {
	export interface Props {
		intl: I18n;
		entries: TimelineView.Entry[];
		/** Where this page sits in the list, and the ways off both ends of it. */
		placement: ListPaging.Placement;
		/** What the strip of labels prints, or `null` for a reader who has none to use. */
		tagging: TimelineView.Tagging | null;
		/** Why the last label was refused, or `null` for an ordinary visit. */
		refused: string | null;
		/** Whether the place asked for is gone, so the newest page is shown instead. */
		isStale: boolean;
	}
}

/** Renders the kept posts under their header. */
export default function SavedPosts(handle: Handle<SavedPosts.Props>) {
	return () => {
		let { entries, intl, isStale, placement, refused, tagging } = handle.props;

		return (
			<div mix={[vstack({ gap: 6 })]}>
				{isStale && <StalePlace intl={intl} href={routes.saved.href()} />}

				{refused && (
					<Alert color="warning" mix={pageNote()}>
						<Alert.Description>{refused}</Alert.Description>
					</Alert>
				)}

				{entries.length > 0 ? (
					<Timeline entries={entries} copy={timelineCopy(intl)} tagging={tagging} {...placement} />
				) : (
					/** Level 2, since the layout's own page heading is the document's only `h1`. */
					<HeadingScope level={2}>
						<Empty>
							<Empty.Title>{intl.t("saved.empty.title")}</Empty.Title>
							<Empty.Description>{intl.t("saved.empty.description")}</Empty.Description>
						</Empty>
					</HeadingScope>
				)}
			</div>
		);
	};
}
