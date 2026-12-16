/**
 * The logout confirmation page: the interactive way out of the identity provider,
 * shown when a browser reaches `/oidc/logout` without a usable RP-initiated logout
 * request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Button, Form, LinkButton } from "@sdxc/ui";

import DocumentLayout from "~/resources/layouts/document";
import FlowLayout from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace LogoutView {
	export interface Setup {
		/** The request's document assets. */
		assets: DocumentAssets;
		/** Document title, translated by the caller. */
		documentTitle: string;
		/** The question the page asks. */
		title: string;
		/** What signing out ends. */
		description: string;
		/** Label of the button that performs the sign-out. */
		cta: string;
		/** Label of the way out that keeps the person signed in. */
		cancel: string;
	}
}

/**
 * Renders the sign-out confirmation form.
 *
 * The confirmation renders as static markup, picking up the palette, reset and
 * token layer straight from the shared document layout.
 */
export default function LogoutView(handle: Handle<LogoutView.Setup>) {
	return () => {
		let { assets, documentTitle, title, description, cta, cancel } = handle.props;

		return (
			<DocumentLayout assets={assets} title={documentTitle} clientRuntime={false}>
				<FlowLayout title={title} description={description}>
					<div mix={[flex(), flexCol(), gap(2)]}>
						<Form method="post" action={routes.oidc.logout.action.href()}>
							<Button type="submit" color="danger" mix={[is("100%")]}>
								{cta}
							</Button>
						</Form>
						<LinkButton
							href={routes.account.profile.href()}
							color="neutral"
							variant="ghost"
							mix={[is("100%")]}
						>
							{cancel}
						</LinkButton>
					</div>
				</FlowLayout>
			</DocumentLayout>
		);
	};
}
