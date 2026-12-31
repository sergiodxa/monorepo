/**
 * The count beside the field it follows: a few characters from the limit, past it with the button
 * held, and on an empty short field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { Button } from "./button.js";
import { CharacterCount } from "./character-count.js";
import { Input } from "./input.js";
import { TextArea } from "./textarea.js";

/** The strings a screen reader hears, with the count filled in. */
const LABELS = {
	remaining: "{count} characters left",
	over: "{count} characters over the limit",
};

/** A draft 269 characters long, eleven short of the limit. */
const DRAFT =
	"Shipped the new sign-up form today: three fields instead of nine. Everything else we used to ask for now comes later, when people actually need it. Conversion is up, support tickets are down, and the sales team still gets every answer they asked for. Asking later wins.";

/** A post composer that opens with `draft` in it. */
function Composer(handle: Handle<{ id: string; draft: string }>) {
	return () => (
		<form
			method="post"
			action="/posts"
			mix={[vstack({ gap: 2, align: "stretch" }), maxIs("26rem")]}
		>
			<TextArea
				id={handle.props.id}
				name="text"
				aria-label="Post"
				rows={7}
				defaultValue={handle.props.draft}
			/>
			<div mix={hstack({ gap: 3, align: "center", justify: "end" })}>
				<CharacterCount
					for={handle.props.id}
					max={280}
					value={handle.props.draft}
					holdSubmit
					labels={LABELS}
				/>
				<Button type="submit">Post</Button>
			</div>
		</form>
	);
}

export default {
	nearTheLimit: () => <Composer id="near-draft" draft={DRAFT} />,
	overTheLimit: () => <Composer id="over-draft" draft={`${DRAFT} Next week: the billing form.`} />,
	emptyField: () => (
		<form
			method="post"
			action="/profile"
			mix={[hstack({ gap: 3, align: "center" }), maxIs("26rem")]}
		>
			<Input id="bio" name="bio" aria-label="Bio" placeholder="A line about you" mix={is("full")} />
			<CharacterCount for="bio" max={60} warn={10} holdSubmit labels={LABELS} />
			<Button type="submit">Save</Button>
		</form>
	),
} satisfies Stories;
