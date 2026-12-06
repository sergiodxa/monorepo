/**
 * The page an address with no route renders, with a link back to the notes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font } from "@sdxc/u/typography";
import { Heading } from "@sdxc/ui/heading";
import { Link } from "@sdxc/ui/link";
import { Text } from "@sdxc/ui/text";

import routes from "~/routes/web";

namespace NotFoundView {
	export interface Props {
		/** The path the request asked for. */
		path: string;
	}
}

/** Renders the not-found page, including the path that missed. */
export default function NotFoundView(handle: Handle<NotFoundView.Props>) {
	return () => {
		let { path } = handle.props;
		return (
			<div mix={vstack({ gap: 3, align: "stretch" })}>
				<Heading size="display">Not found</Heading>
				<p mix={m(0)}>That address is not part of this app.</p>
				<Text mix={font("mono")}>{path}</Text>
				<p mix={m(0)}>
					<Link href={routes.home.index.href()}>Back to notes</Link>
				</p>
			</div>
		);
	};
}
