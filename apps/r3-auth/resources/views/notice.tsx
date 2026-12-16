/**
 * A page that states an outcome and offers the way onward: the ends of the reset and email
 * verification flows, and an address that leads nowhere. They differ only in their copy and
 * where their one button goes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { is } from "@sdxc/u/size";
import { Link, LinkButton } from "@sdxc/ui";

import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";

namespace NoticeView {
	export interface Props {
		/** The outcome in one line. */
		title: string;
		/** What it means for the reader. */
		description: string;
		/** The step that follows, or `null` when the reader's next move is elsewhere. */
		action: { label: string; href: string } | null;
		/** Quieter ways on, for a reader the main step does not suit. */
		links?: ReadonlyArray<{ label: string; href: string }>;
	}
}

/** Renders the outcome, its button, and any quieter links. */
export default function NoticeView(handle: Handle<NoticeView.Props>) {
	return () => {
		let { title, description, action, links = [] } = handle.props;

		return (
			<FlowLayout title={title} description={description}>
				{action && (
					<LinkButton href={action.href} color="brand" mix={[is("100%")]}>
						{action.label}
					</LinkButton>
				)}

				{links.length > 0 && (
					<FlowFooter>
						{links.map((link) => (
							<Link key={link.href} href={link.href} color="neutral">
								{link.label}
							</Link>
						))}
					</FlowFooter>
				)}
			</FlowLayout>
		);
	};
}
