/**
 * View for the page behind an email's "Stop emails about replies": whether the commenter gets
 * them now, and one button that switches it, so a change of mind needs no account page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import { StoryShell } from "~/resources/views/stories/parts";
import routes from "~/routes/web";

/** Type contracts for the reply emails page. */
export namespace ReplyEmailsView {
	/** Everything the page renders. */
	export interface Model {
		/** Where the button posts. */
		action: string;
		/** Whether the commenter gets reply emails, or `null` for a link that names nobody. */
		on: boolean | null;
	}
}

/**
 * Creates the reply emails page renderer.
 *
 * @returns A view function that renders from the page's model.
 */
export function ReplyEmailsView() {
	return ({ model, assets }: { model: ReplyEmailsView.Model; assets: DocumentAssets }) => (
		<StoryShell
			assets={assets}
			title="Emails about replies"
			description="Emails when someone replies to your comments."
		>
			<main class="comment-page reply-emails">
				{model.on === null ? (
					<>
						<h1>This link does not work</h1>
						<p>
							It may be cut short. Open it again from the email, or{" "}
							<a href={routes.stories.href()}>go to the stories</a>.
						</p>
					</>
				) : (
					<form method="post" action={model.action} class="comment-sign-in">
						<h1>{model.on ? "Stop emails about replies?" : "Emails about replies are off"}</h1>
						<p>
							{model.on
								? "You get an email when someone replies to one of your comments."
								: "You will not get an email when someone replies to one of your comments."}
						</p>
						<input type="hidden" name="replies" value={model.on ? "off" : "on"} />
						<button type="submit">{model.on ? "Stop the emails" : "Turn them back on"}</button>
					</form>
				)}
			</main>
		</StoryShell>
	);
}
