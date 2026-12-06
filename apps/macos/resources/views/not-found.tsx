/**
 * The page an address with no route renders, with a link back to the notes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { text } from "@sdxc/u/typography";
import { css } from "remix/component";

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
			<div mix={[vstack({ gap: 3 })]}>
				<h1 mix={[text("3xl"), heading]}>Not found</h1>
				<p mix={[copy]}>That address is not part of this app.</p>
				<p mix={[copy]}>{path}</p>
				<p mix={[copy]}>
					<a href={routes.home.index.href()} mix={[link]}>
						Back to notes
					</a>
				</p>
			</div>
		);
	};
}

/** The page heading, without the browser's default margin. */
const heading = css({ margin: "0" });

/** A paragraph. */
const copy = css({ margin: "0" });

/** The way back. */
const link = css({ color: "LinkText" });
