/**
 * Stories of the form that reaches support, in every state it comes back in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { DocsPageHeader } from "@sdxc/ui/docs";

import type { SupportForm as SupportFormView } from "~/resources/views/support-form";

import { STORY_T, STORY_T_ES } from "~/app/test/stories";
import { StoryHelp } from "~/app/test/story-help";
import SupportForm from "~/resources/views/support-form";
import routes from "~/routes/web";

/** A message somebody took the time to write. */
const VALUES: SupportFormView.Values = {
	name: "Ada Lovelace",
	email: "ada@reader.example.com",
	topic: "problem",
	page: "feed-not-updating",
	message:
		"Harbor Daily stopped updating three days ago.\n\nIts page says the site answered with an error, and the site opens fine in my browser.",
};

namespace SupportPage {
	export interface Props extends Partial<SupportFormView.Model> {
		spanish?: boolean;
	}
}

/** The form under its heading, in the help area where a reader finds it. */
function SupportPage(handle: Handle<SupportPage.Props>) {
	return () => {
		let { issues = [], spanish, state = "idle", values = {} } = handle.props;
		let t = spanish ? STORY_T_ES : STORY_T;
		return (
			<StoryHelp path={routes.support.index.href()} spanish={spanish}>
				<DocsPageHeader mix={[raw({ marginBlockEnd: "0.75rem" })]}>
					<DocsPageHeader.Title>{t("support.title")}</DocsPageHeader.Title>
					<DocsPageHeader.Description>{t("support.description")}</DocsPageHeader.Description>
				</DocsPageHeader>
				<SupportForm t={t} state={state} values={values} issues={issues} />
			</StoryHelp>
		);
	};
}

export default {
	empty: () => <SupportPage />,
	fromAGuide: () => <SupportPage values={{ email: VALUES.email, page: VALUES.page }} />,
	refused: () => (
		<SupportPage
			state="invalid"
			values={{ name: "Ada", email: "ada", message: "Help" }}
			issues={[
				{ message: "support.errors.emailInvalid", path: ["email"] },
				{ message: "support.errors.topic", path: ["topic"] },
				{ message: "support.errors.messageShort", path: ["message"] },
			]}
		/>
	),
	notSent: () => <SupportPage state="failed" values={VALUES} />,
	tooMany: () => <SupportPage state="rate-limited" values={VALUES} />,
	sendAgain: () => <SupportPage state="resubmit" values={VALUES} spanish />,
	sent: () => <SupportPage state="sent" />,
} satisfies Stories;
