/**
 * The client registration form: what people see of the app, where it lives and how they sign in
 * to it. A refused form comes back as it was typed, with each issue on its field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form } from "@sdxc/ui";
import type { Handle } from "remix/component";

import type { ClientFormLabels } from "~/app/http/view-models/client-form";
import type { LogoFieldProps } from "~/resources/components/logo-field";

import { AdminForm } from "~/resources/views/admin/admin-form";
import { ClientFields } from "~/resources/views/admin/client-fields";

namespace ClientNewView {
	export interface Props {
		labels: ClientFormLabels;
		cancelHref: string;
		/** The logo control, filled for this client. */
		logo: LogoFieldProps;
		/** Why the previous submission was refused. */
		issues?: Form.Issue[];
		/** What a refused submission typed into each field. */
		values?: ClientFields.Values;
	}
}

/** Renders the registration form. */
export default function ClientNewView(handle: Handle<ClientNewView.Props>) {
	return () => {
		let { labels, cancelHref, logo, issues, values } = handle.props;

		return (
			<AdminForm
				labels={labels.form}
				cancelHref={cancelHref}
				issues={issues}
				encType="multipart/form-data"
			>
				<ClientFields labels={labels} logo={logo} values={values} />
			</AdminForm>
		);
	};
}
