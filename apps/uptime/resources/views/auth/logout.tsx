/**
 * The page that asks a person to confirm signing out, so a link that points at `/logout`
 * signs nobody out until the button is pressed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { border } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flex, flexCol, gap, items } from "@sdxc/u/layout";
import { dark } from "@sdxc/u/responsive";
import { m, maxIs, minBs, p } from "@sdxc/u/size";
import { textAlign } from "@sdxc/u/typography";
import { Button } from "@sdxc/ui";

import routes from "~/routes/web";

namespace LogoutView {
	export interface Props {
		title: string;
		/** The button's text. */
		cta: string;
	}
}

/** Renders the question and the button that posts the sign-out. */
export default function LogoutView(handle: Handle<LogoutView.Props>) {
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
					border({ color: "oklch(0.83 0.011 250)", width: 1, style: "dashed" }),
					rounded("12px"),
					dark(border("oklch(0.42 0.012 250)")),
				]}
			>
				<h1 mix={[m(0)]}>{handle.props.title}</h1>
				<form method="post" action={routes.logout.action.href()} data-rmx-document="">
					<Button type="submit">{handle.props.cta}</Button>
				</form>
			</div>
		</main>
	);
}
