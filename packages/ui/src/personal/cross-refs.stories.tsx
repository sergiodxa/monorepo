/**
 * Objects from other collections kept near this one, each with the reason they belong together:
 * leaning as if pinned up, and squared to a grid.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { CrossRefs } from "./cross-refs.js";

/** Three related objects from other collections. */
const RELATED = [
	{
		number: "C.0412",
		collection: "Records",
		hue: 25,
		title: "Saudade for machines",
		because: "Recorded the same foggy week the photograph was taken.",
	},
	{
		number: "F.0031",
		collection: "Keys",
		hue: 145,
		title: "The ferry locker key",
		because: "Found two lockers down from where this film was shot.",
	},
	{
		number: "B.0207",
		collection: "Films",
		hue: 280,
		title: "Night Ferry, 1958",
		because: "The same crossing, sixty years earlier.",
	},
];

/** One related object, its collection keyed by color. */
function Related(handle: Handle<{ item: (typeof RELATED)[number] }>) {
	return () => {
		let { because, collection, hue, number, title } = handle.props.item;
		return (
			<CrossRefs.Item href={`/objects/${number}`}>
				<CrossRefs.Kind style={{ "--ui-cross-refs-kind-color": `oklch(0.62 0.14 ${hue})` }}>
					{number} · {collection}
				</CrossRefs.Kind>
				<CrossRefs.Title>{title}</CrossRefs.Title>
				<CrossRefs.Reason>{because}</CrossRefs.Reason>
			</CrossRefs.Item>
		);
	};
}

export default {
	pinnedUp: () => (
		<CrossRefs
			items={RELATED}
			tilt={1}
			aria-label="Kept near it"
			mix={css({ maxInlineSize: "52rem" })}
		>
			{(item) => <Related key={item.number} item={item} />}
		</CrossRefs>
	),
	straight: () => (
		<CrossRefs items={RELATED} aria-label="Kept near it" mix={css({ maxInlineSize: "52rem" })}>
			{(item) => <Related key={item.number} item={item} />}
		</CrossRefs>
	),
} satisfies Stories;
