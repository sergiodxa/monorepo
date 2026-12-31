/**
 * The page a person reads when a link or a sign-in could not finish: what happened, why, and
 * the way home. A failed sign-in and an invite that cannot be accepted both end here, since
 * neither leaves the reader anything to fix on the page itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flex, flexCol, gap, items } from "@sdxc/u/layout";
import { m, maxIs, minBs, p } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { fontSize, textAlign, textDecoration } from "@sdxc/u/typography";

import routes from "~/routes/web";

namespace RefusedView {
	export interface Props {
		title: string;
		/** Why it could not finish, shown as given. */
		message: string;
		homeLabel: string;
	}
}

/** Renders the title, the reason and a link to the home page. */
export default function RefusedView(handle: Handle<RefusedView.Props>) {
	return () => {
		let { homeLabel, message, title } = handle.props;

		return (
			<main mix={[flex(), flexCol(), items("center"), minBs("100vh"), p(16, 4)]}>
				<div
					mix={[
						flex(),
						flexCol(),
						items("center"),
						textAlign("center"),
						gap("12px"),
						p(12, 8),
						maxIs("32rem"),
						border({ color: "neutral", width: 1, style: "dashed" }),
						rounded("12px"),
					]}
				>
					<h1 mix={[m("0")]}>{title}</h1>
					<p mix={[fontSize("0.8125rem"), fg("neutral.muted")]}>{message}</p>
					<a
						href={routes.home.href()}
						mix={[fg("brand"), textDecoration("none"), hover(textDecoration("underline"))]}
					>
						{homeLabel}
					</a>
				</div>
			</main>
		);
	};
}
