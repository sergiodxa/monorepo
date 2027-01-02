/**
 * Access and parking at Hollyhock, the facts a visitor checks before setting out, each beside a
 * drawing of the door or the car park.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { CheckList, CheckRow, LandingHeader, LandingSection } from "@sdxc/ui/landing";

import { BERRY, BUTTER, CREAM, INK, SAGE } from "~/resources/views/demos/hollyhock/art";
import { renderNearView } from "~/resources/views/demos/near-view";

/** The details a wheelchair user, a parent with a pram or a driver checks before coming. */
const ACCESS = [
	"Step-free front door, 36 inches wide, with a push-button opener.",
	"Two tables at wheelchair height, and chairs with arms to push up from.",
	"An accessible toilet with grab rails, through the café.",
	"A large-print menu at the counter, and we're happy to read it out.",
	"A quiet hour on Tuesdays from 2 to 3 pm: music off, lights low.",
	"Assistance dogs welcome inside; every other dog gets water on the porch.",
] as const;

/** Parking and the back way in. */
const PARKING = [
	"Six free spaces behind the shop, reached by the lane off 3rd Avenue.",
	"Two of them are wide accessible bays, nearest the back door.",
	"A gentle ramp from the back door straight to the counter.",
	"Street parking on Alder is free after 6 pm and all day Sunday.",
	"Racks for eight bikes under the awning, out of the rain.",
] as const;

/**
 * The getting-in band: access inside the shop and parking outside it, as two cards of
 * checked facts, each with a small drawing of the door or the car park.
 *
 * @returns The render function producing the band.
 */
export function GettingIn() {
	return () => (
		<LandingSection id="getting-in" tone="tinted" mix={[renderNearView(591, 1142)]}>
			<LandingHeader>
				<LandingHeader.Eyebrow>Access and parking</LandingHeader.Eyebrow>
				<LandingHeader.Title>Easy to get in, easy to park</LandingHeader.Title>
				<LandingHeader.Description>
					Everything we could think of. If there's something we've missed, call us and we'll sort it
					before you arrive.
				</LandingHeader.Description>
			</LandingHeader>
			<div
				mix={[
					raw({
						display: "grid",
						gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 22rem), 1fr))",
						gap: "1.5rem",
					}),
				]}
			>
				<InfoCard title="Getting in" drawing={<DoorDrawing />} items={ACCESS} />
				<InfoCard title="Parking" drawing={<ParkingDrawing />} items={PARKING} />
			</div>
		</LandingSection>
	);
}

namespace InfoCard {
	/** The card's title, its drawing and its checked facts. */
	export interface Props {
		title: string;
		drawing: RemixNode;
		items: readonly string[];
	}
}

/**
 * One card of facts: the drawing and title side by side, then the facts as a checked list.
 *
 * @param handle Runtime handle carrying the title, drawing and facts.
 * @returns The render function producing the card.
 */
function InfoCard(handle: Handle<InfoCard.Props>) {
	return () => {
		let { drawing, items, title } = handle.props;
		return (
			<div
				mix={[
					raw({
						display: "flex",
						flexDirection: "column",
						gap: "1.25rem",
						padding: "1.5rem",
						borderRadius: "var(--ui-landing-card-radius-outer)",
						backgroundColor: "var(--ui-surface-raised, var(--ui-bg))",
						boxShadow: "var(--ui-shadow-surface)",
					}),
				]}
			>
				<div mix={[raw({ display: "flex", alignItems: "center", gap: "1rem" })]}>
					<span mix={[raw({ inlineSize: "4.5rem", flexShrink: "0" })]}>{drawing}</span>
					<span
						mix={[
							raw({
								fontFamily: "var(--ui-font-display)",
								fontWeight: "700",
								fontSize: "1.5rem",
								color: "var(--ui-neutral-fg-emphasis)",
							}),
						]}
					>
						{title}
					</span>
				</div>
				<CheckList>
					{items.map((item) => (
						<CheckRow key={item}>{item}</CheckRow>
					))}
				</CheckList>
			</div>
		);
	};
}

/**
 * The front door with its ramp and push button, the access card's picture.
 *
 * @returns The render function producing the drawing.
 */
function DoorDrawing() {
	return () => (
		<svg
			viewBox="0 0 80 80"
			aria-hidden="true"
			focusable="false"
			mix={[raw({ display: "block", inlineSize: "100%" })]}
		>
			<path d="M8 72h64" stroke={INK} stroke-width="3" stroke-linecap="round" />
			<path
				d="M4 72l16-6h40l16 6Z"
				fill={BUTTER}
				stroke={INK}
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<rect x="22" y="10" width="36" height="56" rx="3" fill={SAGE} stroke={INK} stroke-width="3" />
			<rect
				x="28"
				y="16"
				width="24"
				height="20"
				rx="2"
				fill={CREAM}
				stroke={INK}
				stroke-width="2"
			/>
			<circle cx="52" cy="44" r="2.5" fill={BUTTER} stroke={INK} stroke-width="1.5" />
			<rect
				x="62"
				y="34"
				width="10"
				height="12"
				rx="2"
				fill="oklch(0.6 0.12 250)"
				stroke={INK}
				stroke-width="2"
			/>
		</svg>
	);
}

/**
 * A parking sign beside a small car, the parking card's picture.
 *
 * @returns The render function producing the drawing.
 */
function ParkingDrawing() {
	return () => (
		<svg
			viewBox="0 0 80 80"
			aria-hidden="true"
			focusable="false"
			mix={[raw({ display: "block", inlineSize: "100%" })]}
		>
			<path d="M18 36v38" stroke={INK} stroke-width="3" />
			<rect
				x="4"
				y="6"
				width="28"
				height="30"
				rx="5"
				fill="oklch(0.6 0.12 250)"
				stroke={INK}
				stroke-width="3"
			/>
			<text
				x="18"
				y="29"
				text-anchor="middle"
				font-size="20"
				font-weight="800"
				fill="white"
				mix={[raw({ fontFamily: "var(--ui-font-sans)" })]}
			>
				P
			</text>
			<path
				d="M36 62v-8l6-12h24l6 12v8Z"
				fill={BERRY}
				stroke={INK}
				stroke-width="3"
				stroke-linejoin="round"
			/>
			<path
				d="M44 44h20l3 8H41Z"
				fill={CREAM}
				stroke={INK}
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<circle cx="44" cy="64" r="6" fill={INK} />
			<circle cx="64" cy="64" r="6" fill={INK} />
		</svg>
	);
}
