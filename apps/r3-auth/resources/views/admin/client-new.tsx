/**
 * The client registration form, and the one-time reveal that follows it: the generated
 * secret is shown once, in the same response that created it, and never again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Form } from "@sdxc/ui";
import type { Handle } from "remix/component";

import type { AdminView } from "~/app/http/view-models/admin";
import type { ClientFormLabels, SecretRevealLabels } from "~/app/http/view-models/client-form";
import type { LogoFieldProps } from "~/resources/components/logo-field";

import AdminLayout from "~/resources/layouts/admin";
import { AdminForm } from "~/resources/views/admin/admin-form";
import { ClientFields } from "~/resources/views/admin/client-fields";
import SecretReveal from "~/resources/views/admin/secret-reveal";

namespace ClientNewView {
	/** The client as it exists for exactly one render, secret included. */
	export interface Created {
		id: string;
		secret: string;
		href: string;
	}

	export interface Labels extends ClientFormLabels {
		reveal: SecretRevealLabels;
	}

	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		labels: Labels;
		cancelHref: string;
		/** Set only on the render that follows a successful creation. */
		created?: Created;
		/** The logo control, filled for this client. */
		logo: LogoFieldProps;
		/** Why the previous submission was refused. */
		issues?: Form.Issue[];
		/** What a refused submission typed into each field. */
		values?: ClientFields.Values;
	}
}

/** Renders the registration form, or the created client's one-time secret reveal. */
export default function ClientNewView(handle: Handle<ClientNewView.Props>) {
	return () => {
		let { chrome, assets, labels, cancelHref, created, logo, issues, values } = handle.props;

		return (
			<AdminLayout chrome={chrome} assets={assets}>
				{created ? (
					<SecretReveal
						labels={labels.reveal}
						clientId={created.id}
						secret={created.secret}
						href={created.href}
					/>
				) : (
					<AdminForm
						labels={labels.form}
						cancelHref={cancelHref}
						issues={issues}
						encType="multipart/form-data"
					>
						<ClientFields labels={labels} logo={logo} values={values} />
					</AdminForm>
				)}
			</AdminLayout>
		);
	};
}
