/**
 * The column a sign-in step goes in: this server's own step, one on the way to an app with a logo and
 * links in its corner, and an app without a logo, whose initial stands in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { is } from "@sdxc/u/size";
import { Button, Card, Form, Link, TextField } from "@sdxc/ui";

import { STORY_CONTEXT, STORY_PICTURE, StoryPage } from "~/app/test/stories";
import { FlowCard } from "~/resources/components/flow-card";
import FlowLayout, { FlowFooter } from "~/resources/layouts/flow";
import routes from "~/routes/web";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** A step's card, short so the frame is what shows. */
function EmailStep() {
	return () => (
		<FlowCard>
			<Card.Content>
				<Form method="post">
					<TextField
						type="email"
						name="email"
						placeholder={t("authorize.forms.emailCode.email.placeholder")}
					>
						<TextField.Label>{t("authorize.forms.emailCode.email.label")}</TextField.Label>
					</TextField>
					<Button type="submit" color="brand" mix={[is("100%")]}>
						{t("authorize.forms.next")}
					</Button>
				</Form>
			</Card.Content>
		</FlowCard>
	);
}

export default {
	server: () => (
		<StoryPage>
			<FlowLayout title={t("password.forgot.title")} description={t("password.forgot.description")}>
				<EmailStep />
				<FlowFooter>
					<Link href={routes.authorize.href()} color="neutral">
						{t("password.forgot.back")}
					</Link>
				</FlowFooter>
			</FlowLayout>
		</StoryPage>
	),
	appWithCorner: () => (
		<StoryPage>
			<FlowLayout
				app={{ name: "Reader", logoUrl: STORY_PICTURE }}
				title={t("continueTo.title", { client: "Reader" })}
				corner={
					<>
						<Link href={routes.legal.terms.href()} color="neutral">
							{t("legal.terms")}
						</Link>
						{" · "}
						<Link href={routes.legal.privacy.href()} color="neutral">
							{t("legal.privacy")}
						</Link>
					</>
				}
			>
				<EmailStep />
			</FlowLayout>
		</StoryPage>
	),
	appWithoutLogo: () => (
		<StoryPage>
			<FlowLayout
				app={{ name: "Reader", logoUrl: null }}
				title={t("passkeyOffer.title")}
				description={t("passkeyOffer.description")}
			>
				<EmailStep />
			</FlowLayout>
		</StoryPage>
	),
} satisfies Stories;
