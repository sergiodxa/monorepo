/**
 * Draws the picture of a person who has none, the same one every time: the color comes from
 * their id, so it survives a change of name and tells people with the same initials apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";

import type { SelectSubject } from "~/database/schema";

import { personInitials } from "~/app/services/person-initials";
import DefaultAvatar from "~/resources/components/default-avatar";

/** The backgrounds, each with a contrast of at least 4.5:1 against white text. */
export const DEFAULT_PICTURE_COLORS = [
	"#b91c1c",
	"#c2410c",
	"#a16207",
	"#15803d",
	"#0f766e",
	"#0369a1",
	"#1d4ed8",
	"#4338ca",
	"#7e22ce",
	"#be185d",
] as const;

/** Picks a color by summing the id's characters, each weighted by where it is. */
function colorOf(subjectId: string): string {
	let sum = 0;
	for (let index = 0; index < subjectId.length; index++) {
		sum = (sum * 31 + subjectId.charCodeAt(index)) % 1_000_003;
	}
	return DEFAULT_PICTURE_COLORS[sum % DEFAULT_PICTURE_COLORS.length] ?? DEFAULT_PICTURE_COLORS[0];
}

/** Renders the drawing as SVG source, with the person's name escaped by the renderer. */
export async function drawDefaultPicture(
	person: Pick<SelectSubject, "id" | "display_name" | "username">,
): Promise<string> {
	return await renderToString(
		<DefaultAvatar initials={personInitials(person)} color={colorOf(person.id)} />,
	);
}
