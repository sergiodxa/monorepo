/**
 * The form that creates a first password right after a sign-in, under the app the person is
 * on their way to. The address rides along hidden so a password manager saves the pair, and
 * "Not now" answers the offer this page belongs to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PasswordStrength } from "@sdxc/password-policy/strength";
import type { Handle } from "remix/component";

import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Button, Card, Form } from "@sdxc/ui";

import { NewPasswordField } from "~/resources/components/new-password-field";
import FlowLayout from "~/resources/layouts/flow";
import routes from "~/routes/web";

namespace PasswordOfferView {
	export interface Props {
		/** The app waiting for this sign-in. */
		app: { name: string; logoUrl: string | null };
		/** The account's address, shown so the person knows which account gets the password. */
		email: string;
		title: string;
		/** Shortest password the browser lets through, the same floor the server holds. */
		minLength: number;
		/** The account's address and username, which a password may not contain. */
		identifiers: string[];
		/** Why the previous password was refused, beside the field. */
		error: string | null;
		labels: {
			password: string;
			rule: string;
			/** Accessible name of the strength meter, then what each reading says. */
			strength: string;
			strengths: Record<PasswordStrength, string>;
			submit: string;
			skip: string;
		};
	}
}

/** Renders the new-password form and the way past it. */
export default function PasswordOfferView(handle: Handle<PasswordOfferView.Props>) {
	return () => {
		let { app, email, title, identifiers, minLength, error, labels } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={email}>
				<Card>
					<Card.Content mix={[flex(), flexCol(), gap(2)]}>
						<Form method="post" action={routes.passwordOffer.action.href()} data-rmx-document="">
							<input
								type="email"
								name="email"
								value={email}
								autoComplete="username"
								hidden
								readOnly
							/>
							<NewPasswordField
								label={labels.password}
								minLength={minLength}
								rule={labels.rule}
								strengthLabel={labels.strength}
								strengths={labels.strengths}
								identifiers={identifiers}
								error={error}
							/>
							<Button type="submit" color="brand" mix={[is("100%")]}>
								{labels.submit}
							</Button>
						</Form>

						<Form method="post" action={routes.passkeyOffer.action.href()} data-rmx-document="">
							<input type="hidden" name="intent" value="skip" />
							<Button type="submit" color="neutral" variant="ghost" mix={[is("100%")]}>
								{labels.skip}
							</Button>
						</Form>
					</Card.Content>
				</Card>
			</FlowLayout>
		);
	};
}
