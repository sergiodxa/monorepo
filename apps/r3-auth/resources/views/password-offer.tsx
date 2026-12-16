/**
 * The form that creates a first password right after a sign-in, under the app the person is
 * on their way to. The address rides along hidden so a password manager saves the pair, and
 * "Not now" answers the offer this page belongs to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Form as FormTypes } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Button, Card, Form, TextField } from "@sdxc/ui";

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
		/** Why the previous password was refused, beside the field. */
		issues: FormTypes.Issue[];
		labels: { password: string; rule: string; submit: string; skip: string };
	}
}

/** Renders the new-password form and the way past it. */
export default function PasswordOfferView(handle: Handle<PasswordOfferView.Props>) {
	return () => {
		let { app, email, title, minLength, issues, labels } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={email}>
				<Card>
					<Card.Content mix={[flex(), flexCol(), gap(2)]}>
						<Form
							method="post"
							action={routes.passwordOffer.action.href()}
							issues={issues}
							data-rmx-document=""
						>
							<input
								type="email"
								name="email"
								value={email}
								autoComplete="username"
								hidden
								readOnly
							/>
							<TextField
								type="password"
								name="password"
								required
								autoComplete="new-password"
								minLength={minLength}
							>
								<TextField.Label>{labels.password}</TextField.Label>
								{issues.length === 0 && (
									<TextField.Description>{labels.rule}</TextField.Description>
								)}
							</TextField>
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
