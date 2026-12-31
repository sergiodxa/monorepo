/**
 * A product's pillars as separate cards, the first led by an availability chart, and as one box
 * of four hairline cells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";

import { HeadingScope } from "../components/heading-scope.js";

import { Bento } from "./bento.js";

/** Days in the availability strip, one bar per day. */
const DAYS = Array.from({ length: 45 }, (_, day) => day);

/** Days the strip marks as an outage, so the chart reads like a real quarter. */
const OUTAGE_DAYS = new Set([12, 31]);

/** The availability of the last 45 days, one bar per day. */
function DailyBars() {
	return () => (
		<svg viewBox="0 0 360 140" role="img" aria-label="Availability over the last 45 days">
			{DAYS.map((day) => (
				<rect
					key={day}
					x={day * 8}
					y={OUTAGE_DAYS.has(day) ? 64 : 24}
					width="5"
					height={OUTAGE_DAYS.has(day) ? 76 : 116}
					rx="2"
					fill="currentColor"
					mix={fg(OUTAGE_DAYS.has(day) ? "danger" : "success")}
				/>
			))}
		</svg>
	);
}

export default {
	cards: () => (
		<HeadingScope>
			<Bento columns={3}>
				<Bento.Cell>
					<Bento.Media>
						<DailyBars />
					</Bento.Media>
					<Bento.Title size="lg">Monitors</Bento.Title>
					<Bento.Body>
						HTTP, TCP and DNS checks every thirty seconds from six regions, with
						<strong> response time per region</strong> beside up or down.
					</Bento.Body>
				</Bento.Cell>
				<Bento.Cell>
					<Bento.Title>Incidents</Bento.Title>
					<Bento.Body>
						An outage opens an incident, pages whoever holds the pager and
						<strong> closes itself</strong> once every region recovers.
					</Bento.Body>
				</Bento.Cell>
				<Bento.Cell>
					<Bento.Title>Status pages</Bento.Title>
					<Bento.Body>
						Publish live status on your own domain, with
						<strong> subscriber updates</strong> by email and RSS.
					</Bento.Body>
				</Bento.Cell>
			</Bento>
		</HeadingScope>
	),
	mosaic: () => (
		<HeadingScope>
			<Bento columns={4} variant="mosaic">
				<Bento.Cell>
					<Bento.Title>Monitors</Bento.Title>
					<Bento.Body>
						HTTP, TCP and DNS checks every thirty seconds from <strong>six regions</strong>.
					</Bento.Body>
				</Bento.Cell>
				<Bento.Cell>
					<Bento.Title>Incidents</Bento.Title>
					<Bento.Body>
						An outage opens an incident and <strong>closes itself</strong> once every region
						recovers.
					</Bento.Body>
				</Bento.Cell>
				<Bento.Cell>
					<Bento.Title>Status pages</Bento.Title>
					<Bento.Body>
						Live status on your own domain, with <strong>subscriber updates</strong>.
					</Bento.Body>
				</Bento.Cell>
				<Bento.Cell>
					<Bento.Title>On-call</Bento.Title>
					<Bento.Body>
						A page nobody acknowledges moves to <strong>the next person</strong> on the rotation.
					</Bento.Body>
				</Bento.Cell>
			</Bento>
		</HeadingScope>
	),
} satisfies Stories;
