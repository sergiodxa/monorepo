/**
 * Not-found view component for the uptime app. Renders the 404 page body — a
 * title, a short description, and a link back to the homepage — using the title
 * and description the not-found view model supplies through its handle props.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexCol } from "@sdxc/u/layout";
import { m, maxIs, minBs, p } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { textDecoration } from "@sdxc/u/typography";
import { Empty } from "@sdxc/ui/app";

import routes from "~/routes/web";

namespace NotFoundView {
	export interface Setup {
		title: string;
		description: string;
		goBackHomeLabel: string;
	}
}

/** Renders the 404 body using the `title`/`description`/`goBackHomeLabel` the caller supplies via `Setup`. */
export default function NotFoundView(handle: Handle<NotFoundView.Setup>) {
	return () => {
		let { title, description, goBackHomeLabel } = handle.props;

		return (
			<main mix={[flex(), flexCol(), minBs("100vh"), p(4)]}>
				<Empty mix={[m("auto"), maxIs("480px")]}>
					<Empty.Title>{title}</Empty.Title>
					<Empty.Description>{description}</Empty.Description>
					<Empty.Action>
						<a
							href={routes.home.href()}
							mix={[fg("brand"), textDecoration("none"), hover(textDecoration("underline"))]}
						>
							{goBackHomeLabel}
						</a>
					</Empty.Action>
				</Empty>
			</main>
		);
	};
}
