/**
 * The development login's page: who the button signs in as, and the button. It is served only
 * on a developer's own machine, where no identity provider answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flex, flexCol, gap, items } from "@sdxc/u/layout";
import { m, maxIs, minBs, p } from "@sdxc/u/size";
import { textAlign } from "@sdxc/u/typography";
import { Button } from "@sdxc/ui";

import routes from "~/routes/web";

namespace DevLoginView {
	export interface Props {
		title: string;
		/** Names the address the session will belong to. */
		description: string;
		/** The button's text, naming the seeded person. */
		cta: string;
	}
}

/** Renders who the button signs in as and the form that posts it. */
export default function DevLoginView(handle: Handle<DevLoginView.Props>) {
	return () => (
		<main mix={[flex(), flexCol(), items("center"), minBs("100vh"), p(16, 4)]}>
			<div
				mix={[
					flex(),
					flexCol(),
					items("center"),
					textAlign("center"),
					gap(3),
					p(12, 8),
					maxIs("32rem"),
					border({ color: "neutral", width: 1, style: "dashed" }),
					rounded("12px"),
				]}
			>
				<h1 mix={[m(0)]}>{handle.props.title}</h1>
				<p mix={[m(0), fg("neutral.muted")]}>{handle.props.description}</p>
				<form method="post" action={routes.devLogin.action.href()} data-rmx-document="">
					<Button type="submit">{handle.props.cta}</Button>
				</form>
			</div>
		</main>
	);
}
