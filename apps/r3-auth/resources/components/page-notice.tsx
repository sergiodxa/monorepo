/**
 * A notice at the top of an account or admin page: what went wrong, or what needs the person's
 * attention. It sits closer to the heading and to the content than two sections sit to each
 * other, so it reads as part of the page it talks about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Handle } from "remix/component";

import { mbe, mbs, pb } from "@sdxc/u/size";
import { Alert } from "@sdxc/ui";

export namespace PageNotice {
	export interface Props extends Alert.Props {
		/**
		 * Keeps the full space between sections, for a page whose next section has its own title.
		 *
		 * @default false
		 */
		titled?: boolean;
	}
}

/** Renders the notice; its parts are the {@link Alert} ones. It must be its page's first child. */
export function PageNotice(handle: Handle<PageNotice.Props>) {
	return () => {
		let { titled = false, ...alert } = handle.props;
		return <Alert {...alert} mix={[pb(3), mbs(-2), !titled && mbe(-4)]} />;
	};
}
