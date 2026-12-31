/**
 * A passenger's boarding pass with its scannable code, the same pass before a gate is known,
 * and the code alone for two different strings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { BoardingPass, PassCode } from "./boarding-pass.js";

/** One detail printed on the pass. */
interface Detail {
	field: string;
	label: string;
	value: string;
	wide?: boolean;
	large?: boolean;
}

/** Everything known once the gate opens. */
const AT_THE_GATE: Detail[] = [
	{ field: "passenger", label: "Passenger", value: "Ana Ortiz", wide: true },
	{ field: "flight", label: "Flight", value: "LK 482" },
	{ field: "date", label: "Date", value: "14 Mar" },
	{ field: "boards", label: "Boards", value: "08:05" },
	{ field: "gate", label: "Gate", value: "B12", large: true },
	{ field: "seat", label: "Seat", value: "14C", large: true },
	{ field: "zone", label: "Zone", value: "3", large: true },
	{ field: "cabin", label: "Cabin", value: "Economy" },
	{ field: "confirmation", label: "Confirmation", value: "K7Q2XR" },
];

/** What check-in prints for a long name, days before a gate is assigned. */
const BEFORE_THE_GATE: Detail[] = [
	{
		field: "passenger",
		label: "Passenger",
		value: "Maximiliana Fernández de la Vega-Whitcombe",
		wide: true,
	},
	{ field: "flight", label: "Flight", value: "LK 482" },
	{ field: "date", label: "Date", value: "14 Mar" },
	{ field: "gate", label: "Gate", value: "TBA", large: true },
	{ field: "seat", label: "Seat", value: "2A", large: true },
];

/** The morning flight from Marrow Bay to Vellis, printed with the `details` known so far. */
function Pass(handle: Handle<{ details: Detail[]; code: string }>) {
	return () => (
		<div mix={css({ maxInlineSize: "22rem" })}>
			<BoardingPass aria-label="Boarding pass, Marrow Bay to Vellis">
				<BoardingPass.Main>
					<BoardingPass.Band>
						<BoardingPass.Mark>
							<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
								<path d="M2 14 C7 6 14 5 22 7 C15 8 11 11 9 17 C8 14 5 13 2 14 Z" />
							</svg>
						</BoardingPass.Mark>
						Larkwing Air
					</BoardingPass.Band>
					<BoardingPass.Route>
						<BoardingPass.Place label="From">
							<BoardingPass.Code>MRW</BoardingPass.Code>
							<BoardingPass.City>Marrow Bay</BoardingPass.City>
							<BoardingPass.Time>08:40</BoardingPass.Time>
						</BoardingPass.Place>
						<BoardingPass.Place label="To">
							<BoardingPass.Code>VLS</BoardingPass.Code>
							<BoardingPass.City>Vellis</BoardingPass.City>
							<BoardingPass.Time>11:05</BoardingPass.Time>
						</BoardingPass.Place>
					</BoardingPass.Route>
					<BoardingPass.Fields>
						{handle.props.details.map((detail) => (
							<BoardingPass.Field
								key={detail.field}
								field={detail.field}
								wide={detail.wide}
								large={detail.large}
							>
								<BoardingPass.FieldLabel>{detail.label}</BoardingPass.FieldLabel>
								<BoardingPass.FieldValue>{detail.value}</BoardingPass.FieldValue>
							</BoardingPass.Field>
						))}
					</BoardingPass.Fields>
				</BoardingPass.Main>
				<BoardingPass.Stub>
					<PassCode code={handle.props.code} label="Boarding code" />
				</BoardingPass.Stub>
			</BoardingPass>
		</div>
	);
}

export default {
	atTheGate: () => <Pass details={AT_THE_GATE} code="LK482|20260314|MRWVLS|14C|K7Q2XR" />,
	beforeTheGate: () => <Pass details={BEFORE_THE_GATE} code="LK482|20260314|MRWVLS|2A|K7Q2XS" />,
	codes: () => (
		<div
			mix={css({
				display: "flex",
				flexWrap: "wrap",
				gap: "1.5rem",
				"& > *": { inlineSize: "9rem" },
			})}
		>
			<PassCode code="LK482|14C" label="Code of seat 14C" />
			<PassCode code="LK482|14D" label="Code of seat 14D" />
		</div>
	),
} satisfies Stories;
