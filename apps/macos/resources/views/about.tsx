/**
 * The about page. It exists so a link navigates, and so the rendered text says
 * where the HTML came from: a Remix router running inside this process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { Heading } from "@sdxc/ui/heading";
import { Link } from "@sdxc/ui/link";

import routes from "~/routes/web";

/** Renders the second page, with a way back to the notes. */
export default function AboutView(_handle: Handle) {
	return () => (
		<div mix={vstack({ gap: 3, align: "stretch" })}>
			<Heading size="display">About</Heading>
			<p mix={m(0)}>
				This window is AppKit. The page was rendered by a Remix router running in another WebKit
				view, and the request never left the process.
			</p>
			<p mix={m(0)}>
				<Link href={routes.home.index.href()}>Back to notes</Link>
			</p>
		</div>
	);
}
