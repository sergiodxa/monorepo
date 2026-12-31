/**
 * What someone reads when a sign-in link cannot be followed: that it does not work, and what to do
 * next. It offers no button, since the way back is the app they came from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import FlowLayout from "~/resources/layouts/flow";

namespace BrokenLinkView {
	export interface Props {
		/** The app the link is for; an unknown one shows this server's own mark. */
		app?: { name: string; logoUrl: string | null };
		title: string;
		description: string;
	}
}

/** Renders the reason and the advice under the app's mark. */
export default function BrokenLinkView(handle: Handle<BrokenLinkView.Props>) {
	return () => {
		let { app, title, description } = handle.props;

		return <FlowLayout app={app} title={title} description={description} />;
	};
}
