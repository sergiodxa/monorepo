/**
 * The centered column every signed-out step shares: the mark of the app the step belongs
 * to, the heading and a sentence, then whatever the step needs. A person moving from
 * sign-in to a reset or a passkey offer stays visibly in the same place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap, items, justify } from "@sdxc/u/layout";
import { is, m, maxIs, minBs, p } from "@sdxc/u/size";
import { balance, text, textAlign } from "@sdxc/u/typography";
import { Heading, Logo, Text } from "@sdxc/ui";
import { css } from "remix/component";

import { AUTH_SERVER_NAME } from "~/config/oidc";
import FallbackImage from "~/resources/components/fallback-image";

/** Width of the column, so a step never changes size under the person walking the flow. */
const COLUMN_MEASURE = "24rem";

namespace FlowLayout {
	export interface Props {
		/**
		 * The app the step leads to; its initial stands in for a missing logo. Steps that
		 * belong to this server show its own mark.
		 */
		app?: { name: string; logoUrl: string | null };
		/** Page heading: what this step asks for, or what just happened. */
		title: string;
		/** Sentence under the heading. */
		description?: string | null;
		/** The step itself: a card for fields, or full-width buttons for a plain choice. */
		children?: RemixNode;
	}
}

/** Renders the column with its mark and heading above the step. */
export default function FlowLayout(handle: Handle<FlowLayout.Props>) {
	return () => {
		let { app, title, description, children } = handle.props;
		let name = app?.name ?? AUTH_SERVER_NAME;

		return (
			<main
				mix={[flex(), flexCol(), items("center"), justify("center"), minBs("100dvh"), p(10, 4)]}
			>
				<div mix={[flex(), flexCol(), gap(6), is("100%"), maxIs(COLUMN_MEASURE)]}>
					<header mix={[flex(), flexCol(), items("center"), gap(4), textAlign("center")]}>
						<Logo size="lg">
							{app?.logoUrl && <FallbackImage whole src={app.logoUrl} />}
							<Logo.Fallback aria-hidden="true">{name.charAt(0)}</Logo.Fallback>
						</Logo>

						<div mix={[flex(), flexCol(), gap(2)]}>
							<Heading level={1} mix={[m(0), text("2xl"), balance()]}>
								{title}
							</Heading>
							{description && (
								<Text
									mix={[m(0), fg("neutral.muted"), balance(), css({ overflowWrap: "anywhere" })]}
								>
									{description}
								</Text>
							)}
						</div>
					</header>

					{children}
				</div>
			</main>
		);
	};
}

/** The quiet lines under a step: the ways around it, and where it leads. */
export function FlowFooter(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<footer mix={[flex(), flexCol(), items("center"), gap(2), textAlign("center"), text("sm")]}>
			{handle.props.children}
		</footer>
	);
}
