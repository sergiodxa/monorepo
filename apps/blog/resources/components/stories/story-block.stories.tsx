/**
 * Stories of a chapter's blocks one kind at a time, as every look of the reading settings sets
 * them, and a character's card open over the text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { RemixNode } from "remix/component";

import { unsafeHTML } from "remix/component";

import type { BlockKind } from "~/database/schema/stories";

import { STORY_ASSETS } from "~/app/test/stories";
import { BLOCKS, CAST, PORTRAITS } from "~/app/test/story-fiction";
import { cardId, CharacterCard, StoryBlock } from "~/resources/components/stories/story-block";
import { voiceStyles } from "~/resources/views/stories/chapter";
import { StoryShell } from "~/resources/views/stories/parts";

/** The blocks of these kinds, set as a chapter sets them. */
function blocks(kinds: ReadonlyArray<BlockKind>, after: RemixNode = null): RemixNode {
	let voices = new Map(Object.values(CAST).map((voice) => [voice.id, voice]));
	return (
		<StoryShell assets={STORY_ASSETS} title="Blocks" description="Blocks">
			<style innerHTML={unsafeHTML(voiceStyles([...voices.values()]))} />
			<main class="chapter">
				<div class="chapter-body">
					<section class="scene">
						{BLOCKS.filter((block) => kinds.includes(block.kind)).map((block) => (
							<StoryBlock
								block={block}
								voice={voices.get(block.character_id ?? "") ?? null}
								together={voices.get(block.together_character_id ?? "") ?? null}
							/>
						))}
					</section>
				</div>
			</main>
			{after}
		</StoryShell>
	);
}

/** A character's card, opened as pressing their name does. */
function card(name: keyof typeof CAST): RemixNode {
	let character = CAST[name];
	return blocks(
		["paragraph"],
		<>
			<CharacterCard character={character} portrait={PORTRAITS.get(character.id) ?? null} />
			<button hidden type="button" popovertarget={cardId(character)} data-story-press="" />
		</>,
	);
}

export default {
	dialogue: () => blocks(["paragraph", "thought"]),
	letters: () => blocks(["letter", "note"]),
	article: () => blocks(["article"]),
	signsAndDecrees: () => blocks(["sign", "decree"]),
	characterCard: () => card("ines"),
	characterWithoutPortrait: () => card("oona"),
} satisfies Stories;
