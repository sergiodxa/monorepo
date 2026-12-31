/**
 * A cabin to pick a seat in, with extra legroom, an exit row and the wing beside its legend,
 * and a small two-by-one jet with premium and blocked seats.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { SeatMap } from "./seat-map.js";

/** Seats someone already holds. */
const TAKEN = new Set(["10A", "10F", "11B", "11C", "13D", "14E", "15A", "15B", "17C", "18F"]);

/** Rows 10 to 19 of a three-and-three cabin: row 10 has extra legroom, row 12 sits at the exit. */
const ROWS: SeatMap.Row[] = Array.from({ length: 10 }, (_, index) => {
	let number = 10 + index;
	return {
		number,
		seats: Array.from("ABCDEF", (letter): SeatMap.Seat => {
			let id = `${number}${letter}`;
			let status: SeatMap.Status = TAKEN.has(id) ? "taken" : "available";
			if (number === 10) return { id, status, kind: "extra-legroom", price: "$38" };
			if (number === 12) return { id, status, kind: "exit", price: "$24" };
			return { id, status };
		}),
	};
});

/** Six rows of a small jet: two premium ones in front, and a last row the crew keeps. */
const JET_ROWS: SeatMap.Row[] = Array.from({ length: 6 }, (_, index) => {
	let number = index + 1;
	return {
		number,
		seats: Array.from("ABC", (letter): SeatMap.Seat => {
			let id = `${number}${letter}`;
			if (number <= 2) return { id, status: "available", kind: "premium", price: "$120" };
			return { id, status: number === 6 ? "blocked" : "available" };
		}),
	};
});

export default {
	threeAndThree: () => (
		<form
			mix={css({
				display: "grid",
				gap: "1rem",
				maxInlineSize: "22rem",
				"--ui-seat-map-max-height": "36rem",
			})}
		>
			<SeatMap
				name="seat"
				label="Choose a seat"
				labels={{
					taken: "taken",
					aisle: "aisle",
					window: "window",
					exit: "exit row",
					kinds: { "extra-legroom": "extra legroom", exit: "exit seat" },
				}}
				layout="ABC DEF"
				rows={ROWS}
				selected="14C"
				exitRows={[12]}
				wings={[12, 17]}
			>
				<SeatMap.Deck>Main deck · LK 482</SeatMap.Deck>
				<SeatMap.Section from={10}>Larkwing Plus</SeatMap.Section>
				<SeatMap.Section from={11}>Economy</SeatMap.Section>
			</SeatMap>
			<SeatMap.Legend>
				<SeatMap.LegendItem swatch="available">Available</SeatMap.LegendItem>
				<SeatMap.LegendItem swatch="selected">Your seat</SeatMap.LegendItem>
				<SeatMap.LegendItem swatch="extra-legroom">Extra legroom</SeatMap.LegendItem>
				<SeatMap.LegendItem swatch="exit">Exit row</SeatMap.LegendItem>
				<SeatMap.LegendItem swatch="taken">Taken</SeatMap.LegendItem>
			</SeatMap.Legend>
		</form>
	),
	smallJet: () => (
		<form mix={css({ display: "grid", gap: "1rem", maxInlineSize: "16rem" })}>
			<SeatMap
				name="seat"
				label="Choose a seat"
				labels={{
					taken: "taken",
					blocked: "kept for the crew",
					aisle: "aisle",
					window: "window",
					kinds: { premium: "premium" },
				}}
				layout="AB C"
				rows={JET_ROWS}
			/>
			<SeatMap.Legend>
				<SeatMap.LegendItem swatch="premium">Premium</SeatMap.LegendItem>
				<SeatMap.LegendItem swatch="available">Available</SeatMap.LegendItem>
				<SeatMap.LegendItem swatch="blocked">Kept for the crew</SeatMap.LegendItem>
			</SeatMap.Legend>
		</form>
	),
} satisfies Stories;
