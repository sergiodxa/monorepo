/**
 * A wallet-style boarding pass as composable parts: the airline's band, the route in large airport
 * codes, a grid of flight details, a perforated tear and a scannable-looking code. `PassCode` draws
 * that code as a square pattern from the caller's string, the same string giving the same art.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { PlaneIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";

/** Modules along each side of the code art, finder squares included. */
const CODE_SIZE = 25;

/** Light modules around the code art, so the pattern reads apart from the card. */
const QUIET_ZONE = 2;

/** Modules along each side of a finder square. */
const FINDER_SIZE = 7;

/** Radius of the half-circle notches cut where the stub tears off. */
const NOTCH = "0.75rem";

/** Container the pass names, so its parts measure the pass instead of the page. */
const CONTAINER_NAME = "ui-boarding-pass";

/** Selects a route's places among its children, by the marker the route owns. */
const PLACE = "[data-boarding-pass-part='place']";

/** The light colour the code art's quiet zone and finder rings are painted with. */
const LIGHT = "var(--ui-surface-raised, var(--ui-bg))";

/** Prop types for {@link BoardingPass} and its compound parts. */
export namespace BoardingPass {
	/** What a {@link BoardingPass.Field} shares with its caption and value. */
	export interface FieldContext {
		large: boolean;
	}

	/** Every native `<article>` attribute; name it with `aria-label`, such as "Boarding pass, MRW to VLS". */
	export interface Props extends TagProps<"article"> {}

	/** Every native `<div>` attribute; the top part, above the tear. */
	export interface MainProps extends TagProps<"div"> {}

	/** Every native `<header>` attribute; the airline's band, holding its mark and name. */
	export interface BandProps extends TagProps<"header"> {}

	/** Every native `<span>` attribute; the airline's small logo, such as an `<svg>` or `<img>`. */
	export interface MarkProps extends TagProps<"span"> {}

	/** Every native `<div>` attribute; holds the two places either side of the plane. */
	export interface RouteProps extends TagProps<"div"> {}

	/** Every native `<p>` attribute, plus the hidden words read before it. */
	export interface PlaceProps extends TagProps<"p"> {
		/** Read before the code for assistive technology, such as "From" or "To". */
		label?: string;
	}

	/** Every native `<span>` attribute; the airport's three-letter code, set large. */
	export interface CodeProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the city under the code. */
	export interface CityProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; the departure or arrival time, formatted by the caller. */
	export interface TimeProps extends TagProps<"span"> {}

	/** Every native `<dl>` attribute; holds the {@link BoardingPass.Field}s. */
	export interface FieldsProps extends TagProps<"dl"> {}

	/** Every native `<div>` attribute, plus how the field sits and reads. */
	export interface FieldProps extends TagProps<"div"> {
		/** Written to `data-field`, so a test or a script finds the field by name. */
		field?: string;
		/** Spans the whole row, for the passenger's name. */
		wide?: boolean;
		/** Sets the value a step larger, for what a traveller scans for at the gate. */
		large?: boolean;
	}

	/** Every native `<dt>` attribute; the caption over a value, such as "Gate". */
	export interface FieldLabelProps extends TagProps<"dt"> {}

	/** Every native `<dd>` attribute; the value under its caption, such as "B12". */
	export interface FieldValueProps extends TagProps<"dd"> {}

	/** Every native `<div>` attribute; the stub below the tear, holding a {@link PassCode}. */
	export interface StubProps extends TagProps<"div"> {}
}

/** Prop types for {@link PassCode}. */
export namespace PassCode {
	/** Every native `<svg>` attribute, plus the data to draw and its spoken name. */
	export interface Props extends Omit<TagProps<"svg">, "children"> {
		/** The data the pattern is derived from. */
		code: string;
		/** Names the image, e.g. "Boarding code for confirmation K7Q2XR". */
		label: string;
	}
}

/**
 * Hashes a string with 32-bit FNV-1a, a fixed function, so a code renders the same pattern on
 * the server, in every browser and on every visit.
 *
 * @param text The string to hash.
 * @returns An unsigned 32-bit hash.
 */
function hash(text: string): number {
	let value = 0x811c9dc5;
	for (let index = 0; index < text.length; index++) {
		value ^= text.charCodeAt(index);
		value = Math.imul(value, 0x01000193);
	}
	return value >>> 0;
}

/**
 * A seeded mulberry32 generator: each call returns the next number in [0, 1) of a sequence
 * fixed by `seed`.
 *
 * @param seed The sequence's starting state.
 * @returns A function drawing the next number.
 */
function sequence(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Whether a module belongs to a finder square or the light ring around it, at the top-left,
 * top-right and bottom-left corners.
 */
function inFinder(x: number, y: number): boolean {
	let near = FINDER_SIZE + 1;
	let far = CODE_SIZE - near;
	return (x < near && y < near) || (x >= far && y < near) || (x < near && y >= far);
}

/**
 * The dark data modules of a code as one SVG path: timing stripes along row and column six,
 * and a seeded half-and-half fill everywhere outside the finder squares.
 *
 * @param code The data the pattern is derived from.
 * @returns Path data in module units, offset by the quiet zone.
 */
function modulePath(code: string): string {
	let next = sequence(hash(code));
	let parts: string[] = [];
	for (let y = 0; y < CODE_SIZE; y++) {
		for (let x = 0; x < CODE_SIZE; x++) {
			if (inFinder(x, y)) continue;
			let dark = x === 6 || y === 6 ? (x + y) % 2 === 0 : next() < 0.5;
			if (dark) parts.push(`M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`);
		}
	}
	return parts.join("");
}

/**
 * Renders a code-like pattern as an `<svg role="img">` named by `label`: a 25-module square
 * with a finder square in three corners and a quiet zone around it. It is decorative art standing
 * in for a real code; equal `code` strings always draw equal patterns, and different ones differ.
 *
 * @param handle Runtime handle carrying the art's props.
 * @returns The render function producing the art's markup.
 * @example
 * <PassCode code="LKW482|K7Q2XR|14C" label="Boarding code for confirmation K7Q2XR" />
 */
export function PassCode(handle: Handle<PassCode.Props>) {
	return () => {
		let { code, label, mix, ...rest } = handle.props;
		let extent = CODE_SIZE + QUIET_ZONE * 2;
		let corners: Array<[number, number]> = [
			[0, 0],
			[CODE_SIZE - FINDER_SIZE, 0],
			[0, CODE_SIZE - FINDER_SIZE],
		];
		return (
			<svg
				role="img"
				aria-label={label}
				viewBox={`0 0 ${extent} ${extent}`}
				shape-rendering="crispEdges"
				data-slot="pass-code"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "block",
							inlineSize: "var(--ui-pass-code-size, 100%)",
							maxInlineSize: "9rem",
							aspectRatio: "1",
							color: "var(--ui-neutral-fg-emphasis)",
							"& [data-light]": { fill: LIGHT },
						}),
					],
					mix,
				)}
			>
				<rect data-light="" width={extent} height={extent} />
				<path data-slot="pass-code-modules" d={modulePath(code)} fill="currentColor" />
				{corners.map(([x, y]) => (
					<g
						key={`${x}-${y}`}
						data-slot="pass-code-finder"
						transform={`translate(${x + QUIET_ZONE} ${y + QUIET_ZONE})`}
					>
						<rect width={FINDER_SIZE} height={FINDER_SIZE} fill="currentColor" />
						<rect data-light="" x="1" y="1" width={FINDER_SIZE - 2} height={FINDER_SIZE - 2} />
						<rect
							x="2"
							y="2"
							width={FINDER_SIZE - 4}
							height={FINDER_SIZE - 4}
							fill="currentColor"
						/>
					</g>
				))}
			</svg>
		);
	};
}

/**
 * The CSS mask cutting a half-circle notch out of both corners on one edge of a pass part, so the
 * two parts meet at a tear line with a round bite out of each side.
 */
function notchMask(edge: "top" | "bottom"): string {
	let y = edge === "top" ? "0" : "100%";
	let circle = (x: string) =>
		`radial-gradient(circle at ${x} ${y}, transparent ${NOTCH}, black calc(${NOTCH} + 0.5px))`;
	return `${circle("0")} 0 0 / 51% 100% no-repeat, ${circle("100%")} 100% 0 / 51% 100% no-repeat`;
}

/**
 * The surface both parts of the pass share: the light card colour, outlined and unmasked when
 * printed.
 */
const PART = raw({
	backgroundColor: LIGHT,
	"@media print": {
		mask: "none",
		border: "1px solid var(--ui-neutral-border-strong)",
	},
});

/**
 * Renders the pass as an `<article>` holding a {@link BoardingPass.Main} over a
 * {@link BoardingPass.Stub}. It prints in full colour, unshadowed and outlined, on one page.
 *
 * @param handle Runtime handle carrying the pass's props.
 * @returns The render function producing the pass's markup.
 * @example
 * <BoardingPass aria-label="Boarding pass, MRW to VLS">
 * 	<BoardingPass.Main>
 * 		<BoardingPass.Band>Larkwing Air</BoardingPass.Band>
 * 		<BoardingPass.Route>
 * 			<BoardingPass.Place label="From">
 * 				<BoardingPass.Code>MRW</BoardingPass.Code>
 * 				<BoardingPass.City>Marrow Bay</BoardingPass.City>
 * 				<BoardingPass.Time>08:40</BoardingPass.Time>
 * 			</BoardingPass.Place>
 * 			<BoardingPass.Place label="To">…</BoardingPass.Place>
 * 		</BoardingPass.Route>
 * 		<BoardingPass.Fields>
 * 			<BoardingPass.Field field="gate" large>
 * 				<BoardingPass.FieldLabel>Gate</BoardingPass.FieldLabel>
 * 				<BoardingPass.FieldValue>B12</BoardingPass.FieldValue>
 * 			</BoardingPass.Field>
 * 		</BoardingPass.Fields>
 * 	</BoardingPass.Main>
 * 	<BoardingPass.Stub><PassCode code="LK482|K7Q2XR|14C" label="Boarding code" /></BoardingPass.Stub>
 * </BoardingPass>
 */
export function BoardingPass(handle: Handle<BoardingPass.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<article
				data-slot="boarding-pass"
				{...rest}
				mix={mergeMix(
					[
						raw({
							container: `${CONTAINER_NAME} / inline-size`,
							inlineSize: "100%",
							maxInlineSize: "24rem",
							color: "var(--ui-neutral-fg-emphasis)",
							filter:
								"drop-shadow(0 1px 1px color-mix(in oklab, var(--ui-neutral-fg-emphasis) 10%, transparent)) drop-shadow(0 8px 20px color-mix(in oklab, var(--ui-neutral-fg-emphasis) 12%, transparent))",
							"@media print": {
								filter: "none",
								breakInside: "avoid",
								printColorAdjust: "exact",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * Renders the top part of the pass, rounded at the top and notched at the tear, stacking its
 * band, route and fields.
 *
 * @param handle Runtime handle carrying the part's props.
 * @returns The render function producing the main part's markup.
 * @example
 * <BoardingPass.Main>…</BoardingPass.Main>
 */
BoardingPass.Main = function BoardingPassMain(handle: Handle<BoardingPass.MainProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="boarding-pass-main"
				{...rest}
				mix={mergeMix(
					[
						PART,
						raw({
							overflow: "hidden",
							borderStartStartRadius: "1rem",
							borderStartEndRadius: "1rem",
							paddingBlockEnd: "1rem",
							mask: notchMask("bottom"),
							"@media print": { borderBlockEnd: "0" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the airline's band in the brand colour: any {@link BoardingPass.Mark} before the
 * airline's name.
 *
 * @param handle Runtime handle carrying the header's props.
 * @returns The render function producing the band's markup.
 * @example
 * <BoardingPass.Band><BoardingPass.Mark><LarkwingMark /></BoardingPass.Mark>Larkwing Air</BoardingPass.Band>
 */
BoardingPass.Band = function BoardingPassBand(handle: Handle<BoardingPass.BandProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<header
				data-slot="boarding-pass-band"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							gap: "0.5rem",
							paddingBlock: "0.75rem",
							paddingInline: "1.25rem",
							backgroundColor: "var(--ui-brand-bg-solid)",
							color: "var(--ui-brand-fg-on-solid)",
							fontWeight: "600",
							"& svg, & img": { blockSize: "1.25rem", inlineSize: "auto" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the airline's small logo before its name on the band.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the mark's markup.
 * @example
 * <BoardingPass.Mark><img src="/lw.svg" alt="" /></BoardingPass.Mark>
 */
BoardingPass.Mark = function BoardingPassMark(handle: Handle<BoardingPass.MarkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="boarding-pass-mark"
				{...rest}
				mix={mergeMix([raw({ display: "flex" })], mix)}
			/>
		);
	};
};

/**
 * Renders the route: a plane between the two {@link BoardingPass.Place}s, the first hugging the
 * start and a later one the end.
 *
 * @param handle Runtime handle carrying the route's props.
 * @returns The render function producing the route's markup.
 * @example
 * <BoardingPass.Route>
 * 	<BoardingPass.Place label="From">…</BoardingPass.Place>
 * 	<BoardingPass.Place label="To">…</BoardingPass.Place>
 * </BoardingPass.Route>
 */
BoardingPass.Route = function BoardingPassRoute(handle: Handle<BoardingPass.RouteProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="boarding-pass-route"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
							alignItems: "center",
							gap: "0.5rem",
							paddingBlock: "1.25rem 1rem",
							paddingInline: "1.25rem",
							[`& > ${PLACE} ~ ${PLACE}`]: { textAlign: "end" },
						}),
					],
					mix,
				)}
			>
				<span
					aria-hidden="true"
					data-slot="boarding-pass-plane"
					mix={[
						raw({
							display: "flex",
							gridColumn: "2",
							gridRow: "1",
							alignItems: "center",
							gap: "0.25rem",
							color: "var(--ui-brand-fg)",
							"&::before, &::after": {
								content: '""',
								inlineSize: "1rem",
								borderBlockStart: "1.5px dashed var(--ui-neutral-border-strong)",
							},
							"& svg": { rotate: "45deg", inlineSize: "1.25rem", blockSize: "1.25rem" },
							"&:dir(rtl) svg": { rotate: "-135deg" },
						}),
					]}
				>
					<PlaneIcon />
				</span>
				{children}
			</div>
		);
	};
};

/**
 * Renders one end of the route: its code set large over the city and the time, led by
 * `label` for assistive technology.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the place's markup.
 * @example
 * <BoardingPass.Place label="From">
 * 	<BoardingPass.Code>MRW</BoardingPass.Code>
 * 	<BoardingPass.City>Marrow Bay</BoardingPass.City>
 * 	<BoardingPass.Time>08:40</BoardingPass.Time>
 * </BoardingPass.Place>
 */
BoardingPass.Place = function BoardingPassPlace(handle: Handle<BoardingPass.PlaceProps>) {
	return () => {
		let { label, children, mix, ...rest } = handle.props;
		return (
			<p
				data-slot="boarding-pass-place"
				{...rest}
				data-boarding-pass-part="place"
				mix={mergeMix(
					[raw({ display: "grid", margin: "0", minInlineSize: "0", lineHeight: "1.2" })],
					mix,
				)}
			>
				{label === undefined ? null : <span mix={[visuallyHidden()]}>{`${label} `}</span>}
				{children}
			</p>
		);
	};
};

/**
 * Renders the airport's code large and bold in tabular figures.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the code's markup.
 * @example
 * <BoardingPass.Code>VLS</BoardingPass.Code>
 */
BoardingPass.Code = function BoardingPassCode(handle: Handle<BoardingPass.CodeProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="boarding-pass-code"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontSize: "2.25rem",
							fontWeight: "700",
							letterSpacing: "0.02em",
							lineHeight: "1",
							fontVariantNumeric: "tabular-nums",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the city in small muted type on one truncated line.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the city's markup.
 * @example
 * <BoardingPass.City>Vellis</BoardingPass.City>
 */
BoardingPass.City = function BoardingPassCity(handle: Handle<BoardingPass.CityProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="boarding-pass-city"
				{...rest}
				mix={mergeMix(
					[
						raw({
							overflow: "hidden",
							textOverflow: "ellipsis",
							whiteSpace: "nowrap",
							fontSize: "0.75rem",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the departure or arrival time in bold under the city.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the time's markup.
 * @example
 * <BoardingPass.Time>11:05</BoardingPass.Time>
 */
BoardingPass.Time = function BoardingPassTime(handle: Handle<BoardingPass.TimeProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="boarding-pass-time"
				{...rest}
				mix={mergeMix([raw({ fontSize: "0.875rem", fontWeight: "600" })], mix)}
			/>
		);
	};
};

/**
 * Renders the flight details as a `<dl>` grid, three to a row, or two once the pass is under
 * 17rem.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the fields' markup.
 * @example
 * <BoardingPass.Fields><BoardingPass.Field field="seat" large>…</BoardingPass.Field></BoardingPass.Fields>
 */
BoardingPass.Fields = function BoardingPassFields(handle: Handle<BoardingPass.FieldsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<dl
				data-slot="boarding-pass-fields"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
							gap: "0.875rem 0.75rem",
							margin: "0",
							paddingInline: "1.25rem",
							[`@container ${CONTAINER_NAME} (inline-size < 17rem)`]: {
								gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders one detail of the pass as a caption over its value, spanning the row when `wide` and
 * set a step larger when `large`.
 *
 * @param handle Runtime handle carrying the field's props and sharing its size with its parts.
 * @returns The render function producing the field's markup.
 * @example
 * <BoardingPass.Field field="passenger" wide>
 * 	<BoardingPass.FieldLabel>Passenger</BoardingPass.FieldLabel>
 * 	<BoardingPass.FieldValue>Ana Ortiz</BoardingPass.FieldValue>
 * </BoardingPass.Field>
 */
BoardingPass.Field = function BoardingPassField(
	handle: Handle<BoardingPass.FieldProps, BoardingPass.FieldContext>,
) {
	return () => {
		let { field, wide = false, large = false, mix, ...rest } = handle.props;
		handle.context.set({ large });
		return (
			<div
				data-slot="boarding-pass-field"
				data-field={field}
				{...rest}
				mix={mergeMix([raw({ minInlineSize: "0", gridColumn: wide ? "1 / -1" : undefined })], mix)}
			/>
		);
	};
};

/**
 * Renders a field's caption in small upper-case muted type.
 *
 * @param handle Runtime handle carrying the term's props.
 * @returns The render function producing the caption's markup.
 * @example
 * <BoardingPass.FieldLabel>Boards</BoardingPass.FieldLabel>
 */
BoardingPass.FieldLabel = function BoardingPassFieldLabel(
	handle: Handle<BoardingPass.FieldLabelProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<dt
				data-slot="boarding-pass-field-label"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontSize: "0.625rem",
							fontWeight: "600",
							letterSpacing: "0.06em",
							textTransform: "uppercase",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders a field's value in bold tabular figures, a step larger inside a `large` field.
 *
 * @param handle Runtime handle carrying the definition's props.
 * @returns The render function producing the value's markup.
 * @example
 * <BoardingPass.FieldValue>08:05</BoardingPass.FieldValue>
 */
BoardingPass.FieldValue = function BoardingPassFieldValue(
	handle: Handle<BoardingPass.FieldValueProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		let field = handle.context.get(BoardingPass.Field) as BoardingPass.FieldContext | undefined;
		let large = field?.large ?? false;
		return (
			<dd
				data-slot="boarding-pass-field-value"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							overflowWrap: "anywhere",
							fontSize: large ? "1.25rem" : "0.9375rem",
							fontWeight: large ? "700" : "600",
							fontVariantNumeric: "tabular-nums",
							lineHeight: "1.25",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders the stub below a perforated tear, centring its {@link PassCode} at 60% of its width.
 *
 * @param handle Runtime handle carrying the part's props.
 * @returns The render function producing the stub's markup.
 * @example
 * <BoardingPass.Stub><PassCode code="LK482|K7Q2XR|14C" label="Boarding code" /></BoardingPass.Stub>
 */
BoardingPass.Stub = function BoardingPassStub(handle: Handle<BoardingPass.StubProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="boarding-pass-stub"
				{...rest}
				mix={mergeMix(
					[
						PART,
						raw({
							display: "grid",
							justifyItems: "center",
							gap: "1rem",
							paddingBlockEnd: "1.25rem",
							borderEndStartRadius: "1rem",
							borderEndEndRadius: "1rem",
							mask: notchMask("top"),
							"--ui-pass-code-size": "60%",
							"@media print": { borderBlockStartStyle: "dashed" },
						}),
					],
					mix,
				)}
			>
				<div
					aria-hidden="true"
					data-slot="boarding-pass-tear"
					mix={[
						raw({
							justifySelf: "stretch",
							marginInline: `calc(${NOTCH} + 0.375rem)`,
							borderBlockStart: "2px dashed var(--ui-neutral-border)",
							"@media print": { display: "none" },
						}),
					]}
				/>
				{children}
			</div>
		);
	};
};
