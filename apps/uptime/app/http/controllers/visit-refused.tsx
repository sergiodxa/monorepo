/**
 * The page a support visitor reads when they open something the person did not allow. It is
 * rendered by the guard that refuses them, so it says the limit is the visit's and leads back,
 * instead of looking like a missing page or a broken account.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RequestContext } from "remix/router";

import { flex, flexCol } from "@sdxc/u/layout";
import { m, maxIs, minBs } from "@sdxc/u/size";
import { LinkButton } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";

import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/**
 * Renders the refusal as a 403. A section of a page the visit can open renders as nothing
 * instead, so the page shows what was allowed with no error where the rest would be.
 *
 * @param person - How the visited person is named on the page
 */
export default function visitRefused(ctx: RequestContext, person: string): Promise<Response> {
	if (ctx.request.headers.get("x-remix-frame") === "true") {
		return Promise.resolve(
			new Response("", { headers: { "content-type": "text/html; charset=utf-8" } }),
		);
	}

	let title = ctx.intl.t("support.refused.title");

	return Promise.resolve(
		ctx.render(
			<DocumentLayout assets={ctx.assets} title={title} locale={ctx.locale}>
				<main mix={[flex(), flexCol(), minBs("80vh")]}>
					<Empty mix={[m("auto"), maxIs("480px")]}>
						<Empty.Title>{title}</Empty.Title>
						<Empty.Description>
							{ctx.intl.t("support.refused.description", { person })}
						</Empty.Description>
						<Empty.Action>
							<LinkButton href={routes.app.index.href()}>
								{ctx.intl.t("support.refused.back")}
							</LinkButton>
						</Empty.Action>
					</Empty>
				</main>
			</DocumentLayout>,
			{ status: 403 },
		),
	);
}
