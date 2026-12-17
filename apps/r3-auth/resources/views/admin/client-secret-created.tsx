/**
 * The page answering a new secret for a client that already exists: the one-time reveal, in
 * the same response that created the secret.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import type { AdminView } from "~/app/http/view-models/admin";
import type { SecretRevealLabels } from "~/app/http/view-models/client-form";

import AdminLayout from "~/resources/layouts/admin";
import SecretReveal from "~/resources/views/admin/secret-reveal";

namespace ClientSecretCreatedView {
	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		labels: SecretRevealLabels;
		clientId: string;
		secret: string;
		/** The client's own page. */
		detailHref: string;
	}
}

/** Renders the reveal inside the admin area. */
export default function ClientSecretCreatedView(handle: Handle<ClientSecretCreatedView.Props>) {
	return () => {
		let { chrome, assets, labels, clientId, secret, detailHref } = handle.props;

		return (
			<AdminLayout chrome={chrome} assets={assets}>
				<SecretReveal labels={labels} clientId={clientId} secret={secret} href={detailHref} />
			</AdminLayout>
		);
	};
}
