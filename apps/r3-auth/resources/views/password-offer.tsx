/**
 * The form that creates a first password right after a sign-in, under the app the person is
 * on their way to. The address rides along hidden so a password manager saves the pair, and
 * "Not now" answers the offer this page belongs to. After several refusals that answer
 * explains itself: signing in by emailed code needs no password.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flex, flexCol, gap } from "@sdxc/u/layout";
import { is, mbs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Button, Card, Form, Separator, Text } from "@sdxc/ui";

import type { NewPasswordFieldProps } from "~/resources/components/new-password-field";

import { FlowCard } from "~/resources/components/flow-card";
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
		/** The new-password field, with why the previous one was refused. */
		field: NewPasswordFieldProps;
		/** Whether to point out that no password is needed, for a person who keeps being refused. */
		offerCodes: boolean;
		labels: {
			submit: string;
			skip: string;
			/** The reminder that a code by email is enough, and the button that takes it. */
			codes: { description: string; submit: string };
		};
	}
}

/** Renders the new-password form and the way past it. */
export default function PasswordOfferView(handle: Handle<PasswordOfferView.Props>) {
	return () => {
		let { app, email, title, field, offerCodes, labels } = handle.props;

		return (
			<FlowLayout app={app} title={title} description={email}>
				<FlowCard>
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
							<NewPasswordField {...field} />
							<Button type="submit" color="brand" mix={[is("100%")]}>
								{labels.submit}
							</Button>
						</Form>

						<Form method="post" action={routes.passkeyOffer.action.href()} data-rmx-document="">
							<input type="hidden" name="intent" value="skip" />
							{offerCodes && (
								<>
									<Separator mix={[mbs(2)]} />
									<Text
										role="status"
										mix={[text("sm"), fg("neutral"), raw({ textAlign: "center" })]}
									>
										{labels.codes.description}
									</Text>
								</>
							)}
							<Button
								type="submit"
								color="neutral"
								variant={offerCodes ? "surface" : "ghost"}
								mix={[is("100%")]}
							>
								{offerCodes ? labels.codes.submit : labels.skip}
							</Button>
						</Form>
					</Card.Content>
				</FlowCard>
			</FlowLayout>
		);
	};
}
