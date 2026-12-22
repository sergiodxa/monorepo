/**
 * The chamber as a picture: every seat a dot in a half circle, coloured by bloc, with the
 * majority line across it, so a vote or an election reads at a glance; and the approval bar with
 * each bloc's bar marked on it. Every figure comes from the engine's chamber and votes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import { DISPLAY_FONT } from "./hud";

/** One run of seats in the half circle: a bloc, or the part of a bloc that voted one way. */
export interface SeatPart {
	key: string;
	label: string;
	seats: number;
	/** The bloc the seats belong to, which picks their colour. */
	bloc: string;
	/** Drawn as rings rather than dots: seats that voted against, or are not won. */
	hollow?: boolean;
}

/** Each scenario bloc's colour; a bloc the page does not know takes one from `SPARE_COLORS`. */
const BLOC_COLORS: Readonly<Record<string, string>> = {
	governing: "#4c6ef5",
	"moderate-opposition": "#f59f00",
	"hard-opposition": "#e8590c",
};

/** Colours for blocs beyond the known three, in the order they appear. */
const SPARE_COLORS: ReadonlyArray<string> = ["#12b886", "#be4bdb", "#868e96"];

/** The colour a bloc is drawn in, the same in every picture of the chamber. */
export function blocColor(bloc: string, index = 0): string {
	return BLOC_COLORS[bloc] ?? SPARE_COLORS[index % SPARE_COLORS.length] ?? "#868e96";
}

/** A seat's place in the half circle: its angle from the left end and the row it sits in. */
interface Place {
	angle: number;
	row: number;
}

/**
 * Every seat's place, left to right across the half circle: each row holds seats in proportion
 * to its length, so the dots stand evenly apart, and the order runs by angle so blocs form wedges.
 */
function places(total: number): Place[] {
	let rows = rowsFor(total);
	let radii = Array.from({ length: rows }, (_, row) => radiusOf(row, rows));
	let length = radii.reduce((sum, radius) => sum + radius, 0);
	let counts = radii.map((radius) => Math.floor((total * radius) / length));
	let short = total - counts.reduce((sum, count) => sum + count, 0);
	for (let added = 0; added < short; added++) {
		let row = rows - 1 - (added % rows);
		counts[row] = (counts[row] ?? 0) + 1;
	}
	let all: Place[] = [];
	counts.forEach((count, row) => {
		for (let seat = 0; seat < count; seat++) {
			all.push({ angle: count === 1 ? Math.PI / 2 : (Math.PI * seat) / (count - 1), row });
		}
	});
	return all.sort((a, b) => a.angle - b.angle || a.row - b.row);
}

/** How many rows a chamber of `total` seats sits in, so its dots stay large enough to read. */
function rowsFor(total: number): number {
	if (total <= 24) return 2;
	if (total <= 60) return 4;
	return 5;
}

/** A row's radius as a share of the outer one: rows fill the band from 0.42 out to 1. */
function radiusOf(row: number, rows: number): number {
	return rows === 1 ? 1 : 0.42 + (0.58 * row) / (rows - 1);
}

/** The half circle's size in its own units; the picture scales to its box. */
const WIDTH = 200;
const HEIGHT = 108;
const CENTER_X = 100;
const CENTER_Y = 100;
const RADIUS = 92;

/**
 * The chamber drawn as a half circle of seats: `parts` in order from the left, and a line at
 * `majority` seats, the count a bill needs, so whether a side reaches it is visible. With no
 * `majority` the line marks half the chamber, straight up the middle.
 */
export function Hemicycle(
	handle: Handle<{
		parts: ReadonlyArray<SeatPart>;
		majority?: number;
		/** What the picture shows, for screen readers: the parts and their seats. */
		label: string;
		caption?: string;
	}>,
) {
	return () => {
		let { parts, majority, label, caption } = handle.props;
		let total = parts.reduce((sum, part) => sum + part.seats, 0);
		let seats = places(total);
		let rows = Math.max(...seats.map((seat) => seat.row)) + 1;
		let gap = (RADIUS * (1 - radiusOf(0, rows))) / Math.max(1, rows - 1);
		let dot = Math.min(gap * 0.42, ((Math.PI * RADIUS) / (total / rows + 1)) * 0.42);
		let owners = parts.flatMap((part, index) =>
			Array.from({ length: part.seats }, () => ({ part, index })),
		);
		let line = majority === undefined ? Math.PI / 2 : majorityAngle(seats, majority);
		return (
			<figure mix={css({ margin: "0", display: "grid", gap: "0.25rem", justifyItems: "center" })}>
				<svg
					viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
					role="img"
					aria-label={label}
					mix={css({ inlineSize: "100%", maxInlineSize: "16rem", blockSize: "auto" })}
				>
					{seats.map((seat, index) => {
						let owner = owners[index];
						if (owner === undefined) return null;
						let radius = RADIUS * radiusOf(seat.row, rows);
						let x = CENTER_X - radius * Math.cos(seat.angle);
						let y = CENTER_Y - radius * Math.sin(seat.angle);
						let color = blocColor(owner.part.bloc, owner.index);
						return owner.part.hollow === true ? (
							<circle
								key={index}
								cx={x}
								cy={y}
								r={dot * 0.8}
								fill="none"
								stroke={color}
								stroke-width={dot * 0.4}
								opacity="0.7"
							/>
						) : (
							<circle key={index} cx={x} cy={y} r={dot} fill={color} />
						);
					})}
					{line === null ? null : (
						<line
							x1={CENTER_X - RADIUS * 0.3 * Math.cos(line)}
							y1={CENTER_Y - RADIUS * 0.3 * Math.sin(line)}
							x2={CENTER_X - RADIUS * 1.07 * Math.cos(line)}
							y2={CENTER_Y - RADIUS * 1.07 * Math.sin(line)}
							stroke="currentColor"
							stroke-width="1.5"
							stroke-dasharray="3 2"
							opacity="0.75"
						/>
					)}
				</svg>
				{caption === undefined ? null : (
					<figcaption
						mix={css({
							fontFamily: DISPLAY_FONT,
							fontSize: "0.75rem",
							fontWeight: "800",
							color: "var(--hud-muted)",
						})}
					>
						{caption}
					</figcaption>
				)}
			</figure>
		);
	};
}

/** The angle of the line between the seat that reaches `majority` and the one before it. */
function majorityAngle(seats: ReadonlyArray<Place>, majority: number): number | null {
	let before = seats[majority - 1];
	let after = seats[majority];
	if (before === undefined || after === undefined) return null;
	return (before.angle + after.angle) / 2;
}

/** The parts of a picture as chips under it: each part's colour, name and seats. */
export function SeatLegend(handle: Handle<{ parts: ReadonlyArray<SeatPart> }>) {
	return () => (
		<ul
			mix={css({
				display: "flex",
				flexWrap: "wrap",
				justifyContent: "center",
				gap: "0.25rem 0.75rem",
				margin: "0",
				padding: "0",
				listStyle: "none",
				fontSize: "0.75rem",
			})}
		>
			{handle.props.parts.map((part, index) => (
				<li
					key={part.key}
					mix={css({ display: "inline-flex", alignItems: "center", gap: "0.3rem" })}
				>
					<span
						aria-hidden="true"
						mix={css({
							inlineSize: "0.625rem",
							blockSize: "0.625rem",
							borderRadius: "50%",
							boxSizing: "border-box",
							background: part.hollow === true ? "transparent" : blocColor(part.bloc, index),
							border: `2px solid ${blocColor(part.bloc, index)}`,
						})}
					/>
					<span>{part.label}</span>
					<strong mix={css({ fontFamily: DISPLAY_FONT, fontVariantNumeric: "tabular-nums" })}>
						{part.seats}
					</strong>
				</li>
			))}
		</ul>
	);
}

/** One bloc's bar on the approval scale: where its support for the player's bills begins. */
export interface ApprovalMark {
	bloc: string;
	label: string;
	threshold: number;
	/** The threshold as written under its tick, in the player's language. */
	value: string;
}

/**
 * Approval as a bar from 0 to 100%, filled to today's figure, with a tick where each bloc
 * starts backing the player's bills, so which blocs are with the player shows as a picture.
 */
export function ApprovalBar(
	handle: Handle<{ approval: number; marks: ReadonlyArray<ApprovalMark>; label: string }>,
) {
	return () => {
		let { approval, marks, label } = handle.props;
		let share = Math.max(0, Math.min(1, approval));
		return (
			<div
				role="img"
				aria-label={label}
				mix={css({ display: "grid", gap: "0.375rem", paddingBlock: "0.25rem 1.25rem" })}
			>
				<div
					mix={css({
						position: "relative",
						blockSize: "0.75rem",
						borderRadius: "999px",
						background: "var(--hud-well)",
						boxShadow: "inset 0 1px 2px rgba(0,0,0,0.25)",
					})}
				>
					<div
						mix={css({
							position: "absolute",
							insetBlock: "0",
							insetInlineStart: "0",
							inlineSize: `${share * 100}%`,
							borderRadius: "999px",
							background: "linear-gradient(180deg, #ff9d52, #f0731f)",
						})}
					/>
					{marks.map((mark, index) => (
						<span
							key={mark.bloc}
							title={mark.label}
							mix={css({
								position: "absolute",
								insetBlockStart: "-0.25rem",
								insetInlineStart: `calc(${mark.threshold * 100}% - 1.5px)`,
								inlineSize: "3px",
								blockSize: "1.25rem",
								borderRadius: "2px",
								background: blocColor(mark.bloc, index),
								boxShadow: "0 0 0 1.5px var(--hud-panel-flat)",
							})}
						>
							<span
								mix={css({
									position: "absolute",
									insetBlockStart: "1.375rem",
									insetInlineStart: "50%",
									transform: "translateX(-50%)",
									fontFamily: DISPLAY_FONT,
									fontSize: "0.6875rem",
									fontWeight: "800",
									whiteSpace: "nowrap",
									color: blocColor(mark.bloc, index),
								})}
							>
								{mark.value}
							</span>
						</span>
					))}
				</div>
			</div>
		);
	};
}
