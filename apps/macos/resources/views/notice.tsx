/**
 * The one-time notice above a page, saying what the last button did or why macOS
 * refused it. A page with no notice renders nothing in its place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Callout } from "@sdxc/ui/callout";

import type { Notice } from "~/app/services/notice";

namespace NoticeCallout {
	export interface Props {
		notice: Notice | undefined;
	}
}

/** Renders the notice as a tip, or as a warning for a refusal or failure. */
export default function NoticeCallout(handle: Handle<NoticeCallout.Props>) {
	return () => {
		let { notice } = handle.props;
		if (notice === undefined) return null;
		return (
			<Callout kind={notice.kind}>
				<Callout.Title>{notice.title}</Callout.Title>
				{notice.body === undefined ? null : <p>{notice.body}</p>}
			</Callout>
		);
	};
}
