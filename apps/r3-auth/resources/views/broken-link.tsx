/**
 * A sign-in that cannot start: what is wrong in a sentence for the person who followed the
 * link, and under it the refused value for whoever runs the app. The value is shown as text
 * only, since it came from the link.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font, text } from "@sdxc/u/typography";
import { Card, Text } from "@sdxc/ui";
import { css } from "remix/component";

import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";

namespace BrokenLinkView {
	export interface Props {
		/** The app the link is for, when this server knows it. */
		app?: { name: string; logoUrl: string | null };
		title: string;
		description: string;
		/** What the person who followed the link can do. */
		help: string;
		/** The part of the link that was refused. */
		detail: { label: string; value: string };
	}
}

/** Renders the explanation above the refused value. */
export default function BrokenLinkView(handle: Handle<BrokenLinkView.Props>) {
	return () => {
		let { app, title, description, help, detail } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={description}>
				<Card>
					<Card.Content mix={[flex(), flexCol(), gap(1)]}>
						<Text mix={[m(0), text("sm"), fg("neutral.muted")]}>{detail.label}</Text>
						<Text mix={[m(0), text("sm"), font("mono"), css({ overflowWrap: "anywhere" })]}>
							{detail.value}
						</Text>
					</Card.Content>
				</Card>
				<FlowFooter>
					<Text mix={[m(0), text("sm"), fg("neutral.muted")]}>{help}</Text>
				</FlowFooter>
			</FlowLayout>
		);
	};
}
