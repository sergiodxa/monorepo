/**
 * Live preview for `BoardingPass`: a Larkwing Air pass from Marrow Bay to Vellis with the route,
 * gate, seat and zone, torn off above a code drawn from the booking's data.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { BoardingPass, PassCode } from "@sdxc/ui/travel/boarding-pass";

/** The source the page shows, matching the markup below. */
const CODE = `<BoardingPass aria-label="Boarding pass, Marrow Bay to Vellis">
	<BoardingPass.Main>
		<BoardingPass.Band>
			<BoardingPass.Mark>
				<LarkwingMark />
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
			<BoardingPass.Field field="passenger" wide>
				<BoardingPass.FieldLabel>Passenger</BoardingPass.FieldLabel>
				<BoardingPass.FieldValue>Ana Ortiz</BoardingPass.FieldValue>
			</BoardingPass.Field>
			<BoardingPass.Field field="flight">
				<BoardingPass.FieldLabel>Flight</BoardingPass.FieldLabel>
				<BoardingPass.FieldValue>LK 482</BoardingPass.FieldValue>
			</BoardingPass.Field>
			<BoardingPass.Field field="date">
				<BoardingPass.FieldLabel>Date</BoardingPass.FieldLabel>
				<BoardingPass.FieldValue>14 Mar</BoardingPass.FieldValue>
			</BoardingPass.Field>
			<BoardingPass.Field field="boards">
				<BoardingPass.FieldLabel>Boards</BoardingPass.FieldLabel>
				<BoardingPass.FieldValue>08:05</BoardingPass.FieldValue>
			</BoardingPass.Field>
			<BoardingPass.Field field="gate" large>
				<BoardingPass.FieldLabel>Gate</BoardingPass.FieldLabel>
				<BoardingPass.FieldValue>B12</BoardingPass.FieldValue>
			</BoardingPass.Field>
			<BoardingPass.Field field="seat" large>
				<BoardingPass.FieldLabel>Seat</BoardingPass.FieldLabel>
				<BoardingPass.FieldValue>14C</BoardingPass.FieldValue>
			</BoardingPass.Field>
			<BoardingPass.Field field="zone" large>
				<BoardingPass.FieldLabel>Zone</BoardingPass.FieldLabel>
				<BoardingPass.FieldValue>3</BoardingPass.FieldValue>
			</BoardingPass.Field>
			<BoardingPass.Field field="cabin">
				<BoardingPass.FieldLabel>Cabin</BoardingPass.FieldLabel>
				<BoardingPass.FieldValue>Economy</BoardingPass.FieldValue>
			</BoardingPass.Field>
			<BoardingPass.Field field="confirmation">
				<BoardingPass.FieldLabel>Confirmation</BoardingPass.FieldLabel>
				<BoardingPass.FieldValue>K7Q2XR</BoardingPass.FieldValue>
			</BoardingPass.Field>
		</BoardingPass.Fields>
	</BoardingPass.Main>
	<BoardingPass.Stub>
		<PassCode
			code="LK482|20260314|MRWVLS|14C|K7Q2XR"
			label="Boarding code for confirmation K7Q2XR"
		/>
	</BoardingPass.Stub>
</BoardingPass>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "22rem", marginBlock: "1.5rem" })]}>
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
						<BoardingPass.Field field="passenger" wide>
							<BoardingPass.FieldLabel>Passenger</BoardingPass.FieldLabel>
							<BoardingPass.FieldValue>Ana Ortiz</BoardingPass.FieldValue>
						</BoardingPass.Field>
						<BoardingPass.Field field="flight">
							<BoardingPass.FieldLabel>Flight</BoardingPass.FieldLabel>
							<BoardingPass.FieldValue>LK 482</BoardingPass.FieldValue>
						</BoardingPass.Field>
						<BoardingPass.Field field="date">
							<BoardingPass.FieldLabel>Date</BoardingPass.FieldLabel>
							<BoardingPass.FieldValue>14 Mar</BoardingPass.FieldValue>
						</BoardingPass.Field>
						<BoardingPass.Field field="boards">
							<BoardingPass.FieldLabel>Boards</BoardingPass.FieldLabel>
							<BoardingPass.FieldValue>08:05</BoardingPass.FieldValue>
						</BoardingPass.Field>
						<BoardingPass.Field field="gate" large>
							<BoardingPass.FieldLabel>Gate</BoardingPass.FieldLabel>
							<BoardingPass.FieldValue>B12</BoardingPass.FieldValue>
						</BoardingPass.Field>
						<BoardingPass.Field field="seat" large>
							<BoardingPass.FieldLabel>Seat</BoardingPass.FieldLabel>
							<BoardingPass.FieldValue>14C</BoardingPass.FieldValue>
						</BoardingPass.Field>
						<BoardingPass.Field field="zone" large>
							<BoardingPass.FieldLabel>Zone</BoardingPass.FieldLabel>
							<BoardingPass.FieldValue>3</BoardingPass.FieldValue>
						</BoardingPass.Field>
						<BoardingPass.Field field="cabin">
							<BoardingPass.FieldLabel>Cabin</BoardingPass.FieldLabel>
							<BoardingPass.FieldValue>Economy</BoardingPass.FieldValue>
						</BoardingPass.Field>
						<BoardingPass.Field field="confirmation">
							<BoardingPass.FieldLabel>Confirmation</BoardingPass.FieldLabel>
							<BoardingPass.FieldValue>K7Q2XR</BoardingPass.FieldValue>
						</BoardingPass.Field>
					</BoardingPass.Fields>
				</BoardingPass.Main>
				<BoardingPass.Stub>
					<PassCode
						code="LK482|20260314|MRWVLS|14C|K7Q2XR"
						label="Boarding code for confirmation K7Q2XR"
					/>
				</BoardingPass.Stub>
			</BoardingPass>
		</div>
	),
};
