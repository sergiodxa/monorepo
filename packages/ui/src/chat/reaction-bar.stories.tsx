/**
 * A message's reactions, which flip and recount as they are pressed: one of them the reader's
 * own, one a custom image, and a button to add another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import { PlusIcon } from "@sdxc/icons";

import { Button } from "../components/button.js";
import { storyPhoto } from "../test/story-page.js";

import { reactionSync } from "./mixins/reaction-sync.js";
import { ReactionBar } from "./reaction-bar.js";

/** An address that accepts any post without a server, so a pressed chip keeps its new count. */
const ACTION = "data:,";

/** One chip and the form it posts. */
function Chip(handle: Handle<ReactionBar.ReactionProps>) {
	return () => (
		<form method="post" action={ACTION}>
			<input type="hidden" name="emoji" value={handle.props.emoji} />
			<ReactionBar.Reaction {...handle.props} />
		</form>
	);
}

/** The bar as an island, so a press flips its chip in place. */
export const Reactions = clientEntry(import.meta.url, function Reactions() {
	return () => (
		<>
			<span hidden mix={[reactionSync()]} />
			<ReactionBar aria-label="Reactions">
				<Chip emoji="🎉" label="Party popper" count={4} pressed title="You, Mira, Theo and Kenji" />
				<Chip emoji="👀" label="Eyes" count={1} title="Theo" />
				<Chip emoji="🚀" label="Rocket" count={12} title="Mira, Priya and 10 more" />
				<Chip
					emoji=":harbour:"
					image={storyPhoto(200, 64, 64)}
					label="Harbour"
					count={2}
					title="Ana and Kenji"
				/>
				<ReactionBar.Add>
					<Button variant="ghost" color="neutral" size="sm" aria-label="Add a reaction">
						<PlusIcon size={16} />
					</Button>
				</ReactionBar.Add>
			</ReactionBar>
		</>
	);
});

export default {
	reactions: () => <Reactions />,
} satisfies Stories;
