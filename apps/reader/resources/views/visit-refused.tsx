/**
 * The page a support visitor reads on opening something the reader did not allow, saying the
 * limit is the visit's and leading back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { flex, flexCol } from "@sdxc/u/layout";
import { m, maxIs, minBs, p } from "@sdxc/u/size";
import { LinkButton } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";

import routes from "~/routes/web";

export namespace VisitRefused {
	export interface Props {
		intl: I18n;
		/** How the visited reader is named. */
		person: string;
	}
}

/** Renders whose account the limit is on, over the way back to what was allowed. */
export default function VisitRefused(handle: Handle<VisitRefused.Props>) {
	return () => {
		let { intl, person } = handle.props;

		return (
			<main mix={[flex(), flexCol(), minBs("80vh"), p(4)]}>
				<Empty mix={[m("auto"), maxIs("480px")]}>
					<Empty.Title>{intl.t("visit.refused.title")}</Empty.Title>
					<Empty.Description>{intl.t("visit.refused.description", { person })}</Empty.Description>
					<Empty.Action>
						<LinkButton href={routes.home.href()}>{intl.t("visit.refused.back")}</LinkButton>
					</Empty.Action>
				</Empty>
			</main>
		);
	};
}
