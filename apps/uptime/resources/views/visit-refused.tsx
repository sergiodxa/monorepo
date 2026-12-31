/**
 * The page a support visitor reads when they open something the person did not allow: it says
 * the limit is the visit's and leads back, so it never looks like a missing page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { flex, flexCol } from "@sdxc/u/layout";
import { m, maxIs, minBs, p } from "@sdxc/u/size";
import { LinkButton } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";

import routes from "~/routes/web";

namespace VisitRefusedView {
	export interface Props {
		title: string;
		/** Names the visited person and what the visit is limited to. */
		description: string;
		backLabel: string;
	}
}

/** Renders the refusal and the link back to a page the visit can open. */
export default function VisitRefusedView(handle: Handle<VisitRefusedView.Props>) {
	return () => (
		<main mix={[flex(), flexCol(), minBs("80vh"), p(4)]}>
			<Empty mix={[m("auto"), maxIs("480px")]}>
				<Empty.Title>{handle.props.title}</Empty.Title>
				<Empty.Description>{handle.props.description}</Empty.Description>
				<Empty.Action>
					<LinkButton href={routes.app.index.href()}>{handle.props.backLabel}</LinkButton>
				</Empty.Action>
			</Empty>
		</main>
	);
}
