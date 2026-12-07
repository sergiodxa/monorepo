/**
 * A live Apple map of the places a note names, laid over the page by the host and following
 * its box as the window scrolls and resizes. Tapping a pin names the place under the map.
 * Outside the app the box shows the places as a list, so the page reads the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent } from "remix/component";

import * as maps from "@sdxc/desktop/macos/maps";
import { intl } from "@sdxc/i18n/ui";
import { isSuccess } from "@sdxc/result";
import { rounded } from "@sdxc/u/effects";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { Text } from "@sdxc/ui/text";
import { clientEntry, css, on, ref } from "remix/component";

/**
 * Props the server serializes for hydration, which is why they are a `type`:
 * `SerializableProps` rejects an interface.
 */
export type NoteMapProps = {
	/** The places to pin, each tapped pin reporting its index in this list. */
	places: { name: string; latitude: number; longitude: number }[];
};

/** Pins every place on a live map and names the one last tapped. */
export const NoteMap: EntryComponent<NoteMapProps> = clientEntry(
	"~/resources/components/note-map#NoteMap",
	function NoteMap(handle) {
		let live = false;
		let selected: string | undefined;

		let attach = ref((node, signal) => {
			let markers = handle.props.places.map((place, index) => ({
				...place,
				id: String(index),
				title: place.name,
			}));
			void maps.attach(node, { markers, radius: 2000, signal }).then((map) => {
				live = isSuccess(map);
				if (live) void handle.update();
			});
		});

		return () => {
			let { t } = intl(handle);
			let { places } = handle.props;
			return (
				<div mix={vstack({ gap: 2, align: "stretch" })}>
					<div
						data-slot="note-map"
						data-live={live ? "" : undefined}
						mix={[
							attach,
							rounded("lg"),
							css({ height: "280px", background: "var(--ui-color-surface-muted, #8882)" }),
							on("map:select", (event) => {
								selected = places[Number(event.id)]?.name;
								void handle.update();
							}),
						]}
					>
						{live ? null : (
							<ul mix={m(0)}>
								{places.map((place) => (
									<li>{place.name}</li>
								))}
							</ul>
						)}
					</div>
					<Text>
						{selected === undefined
							? t("note.places", { count: places.length })
							: t("note.selected", { place: selected })}
					</Text>
				</div>
			);
		};
	},
);
