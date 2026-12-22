/**
 * View for a chapter's kudos as one reader sees them: the fragment the reading page frames at
 * the chapter's end, with a line saying why when a tap was not counted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { KudosForm } from "~/resources/components/stories/kudos-form";
import { KudosFormFrame } from "~/resources/components/stories/kudos-form-frame";

/** Type contracts for the kudos fragment. */
export namespace ChapterKudosView {
	/** Everything the fragment renders. */
	export interface Model {
		action: string;
		count: number;
		/** How many of them are the reader's own. */
		given: number;
		/** Whether the reader's network met its cap, so their kudos were not counted. */
		limited: boolean;
	}
}

/**
 * Creates the kudos fragment renderer.
 *
 * @returns A view function that renders from the kudos model.
 */
export function ChapterKudosView() {
	return ({ model }: { model: ChapterKudosView.Model }) => (
		<>
			<KudosForm action={model.action} count={model.count} given={model.given}>
				<KudosFormFrame />
			</KudosForm>
			{model.limited ? (
				<p class="kudos-notice" role="status">
					Your network has given a lot of kudos already. Try again tomorrow.
				</p>
			) : null}
		</>
	);
}
