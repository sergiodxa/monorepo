/**
 * The page behind an email's unsubscribe link: one card asking for confirmation, saying it is
 * done, or saying the link does not work. It needs no sign-in, so it carries only its own
 * question and the one control that answers it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode, Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { m, maxIs, mi, minBs, p } from "@sdxc/u/size";
import { textAlign } from "@sdxc/u/typography";
import { Card, Heading, Text } from "@sdxc/ui";

namespace UnsubscribeView {
	export interface Props {
		title: string;
		body: string;
		/** The button or link the page offers under its text. */
		children?: RemixNode;
	}
}

/** Renders the card, centered in the window. */
export default function UnsubscribeView(handle: Handle<UnsubscribeView.Props>) {
	return () => {
		let { body, children, title } = handle.props;

		return (
			<main mix={[vstack({ gap: 8, align: "center", justify: "center" }), minBs("100vh"), p(8)]}>
				<Card mix={[maxIs("560px"), mi("auto")]}>
					<Card.Content mix={[vstack({ gap: 5, align: "center" }), textAlign("center"), p(10, 8)]}>
						<Heading level={1} mix={[m(0)]}>
							{title}
						</Heading>
						<Text>{body}</Text>
						{children}
					</Card.Content>
				</Card>
			</main>
		);
	};
}
