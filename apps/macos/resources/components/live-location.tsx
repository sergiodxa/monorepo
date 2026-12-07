/**
 * Where the notes are written, kept current while the About page is open: the island watches
 * the Mac's position and rewrites the place each time it moves far enough. Leaving the page
 * ends the watch; when it cannot start, the server-rendered place stays.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent } from "remix/component";

import * as location from "@sdxc/desktop/macos/location";
import { intl } from "@sdxc/i18n/ui";
import { isFailure, wrap } from "@sdxc/result";
import { Text } from "@sdxc/ui/text";
import { clientEntry } from "remix/component";

/** Meters the Mac moves before the place is read again, about the precision it is shown at. */
const WATCH_DISTANCE = 500;

/**
 * Props the server serializes for hydration, which is why they are a `type`:
 * `SerializableProps` rejects an interface.
 */
export type LiveLocationProps = {
	/** The place when the page was rendered. */
	place: string;
};

/** A position as two decimals of latitude and longitude, about a kilometer, never a street. */
export function placeOf({ latitude, longitude }: location.Position): string {
	return `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
}

/** Renders "Written near …" in the page's language, marked `data-live` once a new position arrived. */
export const LiveLocation: EntryComponent<LiveLocationProps> = clientEntry(
	"~/resources/components/live-location#LiveLocation",
	function LiveLocation(handle) {
		let place: string | undefined;

		/** Reads positions until the page moves on; losing permission mid-watch ends the loop quietly. */
		async function follow(positions: AsyncIterable<location.Position>) {
			await wrap(async () => {
				for await (let position of positions) {
					place = placeOf(position);
					void handle.update();
				}
			});
		}

		handle.queueTask(async () => {
			if (handle.signal.aborted) return;
			let positions = await location.watch({
				accuracy: "medium",
				distance: WATCH_DISTANCE,
				signal: handle.signal,
			});
			if (isFailure(positions)) return;
			await follow(positions.data);
		});

		return () => {
			let { t } = intl(handle);
			return (
				<Text>
					<span data-slot="live-location" data-live={place === undefined ? undefined : ""}>
						{t("about.permissions.near", { place: place ?? handle.props.place })}
					</span>
				</Text>
			);
		};
	},
);
