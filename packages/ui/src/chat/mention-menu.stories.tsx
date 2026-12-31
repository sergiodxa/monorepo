/**
 * A team composer whose `@` lists the people to mention: with nothing written, with the list
 * open on a half-written name, and with a name nobody has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, css, on } from "@remix-run/component";
import { maxIs } from "@sdxc/u/size";

import { Keyboard } from "../components/keyboard.js";

import type { MentionPerson } from "./mention-menu.js";

import { ComposerSubmit } from "./composer-submit.js";
import { Composer } from "./composer.js";
import { MentionMenu } from "./mention-menu.js";

/** The team the composer can mention. */
const PEOPLE: MentionPerson[] = [
	{ id: "1", handle: "ana", name: "Ana Lima", detail: "Design", initials: "AL", color: "#7c3aed" },
	{
		id: "2",
		handle: "marco",
		name: "Marco Díaz",
		detail: "Backend",
		initials: "MD",
		color: "#0e7490",
	},
	{
		id: "3",
		handle: "mei",
		name: "Mei Tanaka",
		detail: "On call",
		initials: "MT",
		color: "#be185d",
	},
	{
		id: "4",
		handle: "sam",
		name: "Sam Okafor",
		detail: "Support",
		initials: "SO",
		color: "#c2410c",
	},
];

/** Leaves the caret after the draft on the press, where writing it by hand would. */
function placeCaretAtEnd(event: Event) {
	if (!(event.target instanceof HTMLTextAreaElement)) return;
	event.target.focus();
	event.target.setSelectionRange(event.target.value.length, event.target.value.length);
}

/** The composer, low enough for the list to open over it; a `draft` is pressed to open the list. */
export const TeamComposer = clientEntry(
	import.meta.url,
	function TeamComposer(handle: Handle<{ draft?: string }>) {
		return () => (
			<Composer
				method="post"
				action="/channels/general/messages"
				mix={[
					css({ marginBlockStart: "16rem" }),
					maxIs("26rem"),
					on<HTMLFormElement, "click">("click", placeCaretAtEnd, true),
				]}
			>
				<Composer.Input
					name="body"
					aria-label="Message #general"
					placeholder="Message #general"
					defaultValue={handle.props.draft}
					data-story-press={handle.props.draft === undefined ? undefined : ""}
				/>
				<MentionMenu people={PEOPLE} aria-label="People">
					Nobody matches
				</MentionMenu>
				<Composer.Toolbar>
					<Composer.Hint>
						<Keyboard>@</Keyboard> to mention
					</Composer.Hint>
					<ComposerSubmit labels={{ send: "Send message", stop: "Stop" }} />
				</Composer.Toolbar>
			</Composer>
		);
	},
);

export default {
	composer: () => <TeamComposer />,
	open: () => <TeamComposer draft="@m" />,
	noMatches: () => <TeamComposer draft="@zed" />,
} satisfies Stories;
