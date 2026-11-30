/**
 * The Attic: boxes stacked under the eaves, oldest first, each a cardboard box with its label
 * in marker, and a box page that unpacks it into the letter tucked in the top and a packing
 * list of what is inside and why it was put away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";

import type { AtticBox } from "~/resources/views/demo-personal/fennel-lane/things";

import { annotation, RoomPlate, Trail } from "~/resources/views/demo-personal/fennel-lane/frame";
import { Band, inlineLink } from "~/resources/views/demo-personal/fennel-lane/parts";
import { BOXES } from "~/resources/views/demo-personal/fennel-lane/things";

/** Cardboard: a kraft brown with packing tape across the top, the same in both schemes. */
function cardboard() {
	return raw({
		backgroundColor: "oklch(0.72 0.075 68)",
		backgroundImage:
			"linear-gradient(to bottom, transparent 0.9rem, oklch(0.82 0.04 80 / 0.75) 0.9rem 2.1rem, transparent 2.1rem), repeating-linear-gradient(90deg, oklch(0.68 0.07 66) 0 3px, transparent 3px 7px)",
		color: "oklch(0.22 0.03 60)",
		boxShadow: "inset 0 -6px 0 oklch(0.6 0.07 62), 0 12px 20px -12px oklch(0.15 0.03 60 / 0.6)",
	});
}

/** The Attic's index: every box under the eaves, with its label and what it holds. */
export function AtticPage(handle: Handle<{ href: (page?: string) => string }>) {
	return () => {
		let { href } = handle.props;
		return (
			<>
				<RoomPlate slug="attic" />
				<Band label="Boxes under the eaves">
					<ul
						data-slot="fennel-lane-boxes"
						mix={[
							raw({
								listStyle: "none",
								margin: 0,
								padding: 0,
								display: "grid",
								gap: "2rem",
								alignItems: "end",
								"@media (min-width: 48rem)": { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" },
							}),
						]}
					>
						{BOXES.map((box, index) => (
							<li>
								<BoxFront box={box} href={href(`attic/${box.slug}`)} lift={index === 1 ? 2.5 : 0} />
							</li>
						))}
					</ul>
					<p
						mix={[
							raw({
								margin: "3rem 0 0",
								maxInlineSize: "38rem",
								fontFamily: "var(--fl-serif)",
								fontStyle: "italic",
								color: "var(--ui-neutral-fg-muted)",
							}),
						]}
					>
						Things come up here by the logbook too: when something is put away, the{" "}
						<a href={`${href("changes")}?room=attic`} mix={[inlineLink()]}>
							logbook says so
						</a>
						.
					</p>
				</Band>
			</>
		);
	};
}

namespace BoxFront {
	export interface Props {
		box: AtticBox;
		href: string;
		/** How far the box sits proud of its neighbours, in rem, so the stack is uneven. */
		lift: number;
	}
}

/** One box seen from the front: tape, the label in marker, the years and how much is inside. */
function BoxFront(handle: Handle<BoxFront.Props>) {
	return () => {
		let { box, href, lift } = handle.props;
		return (
			<article
				mix={[
					cardboard(),
					raw({
						position: "relative",
						display: "grid",
						alignContent: "end",
						gap: "0.4rem",
						minBlockSize: `${13 + lift}rem`,
						padding: "3rem 1.4rem 1.6rem",
						"&:has(a:focus-visible)": {
							outline: "3px solid var(--ui-brand-ring)",
							outlineOffset: "4px",
						},
					}),
				]}
			>
				<p
					mix={[
						annotation(),
						raw({ margin: 0, fontSize: "0.65rem", color: "oklch(0.35 0.05 60)" }),
					]}
				>
					{box.years}
				</p>
				<h2
					mix={[
						raw({
							margin: 0,
							fontFamily: "var(--fl-hand)",
							fontWeight: 700,
							fontSize: "1.6rem",
							lineHeight: 1.15,
						}),
					]}
				>
					<a
						href={href}
						mix={[
							raw({
								color: "inherit",
								textDecoration: "none",
								outline: "none",
								"&::after": { content: '""', position: "absolute", inset: 0 },
								"&:hover": { textDecoration: "underline" },
							}),
						]}
					>
						{box.label}
					</a>
				</h2>
				<p mix={[raw({ margin: 0, fontSize: "0.9rem" })]}>
					{box.items.length} things inside, and a letter
				</p>
			</article>
		);
	};
}

/** One box unpacked: the letter from the top of it, then the packing list. */
export function BoxPage(handle: Handle<{ box: AtticBox; href: (page?: string) => string }>) {
	return () => {
		let { box, href } = handle.props;
		let index = BOXES.findIndex((other) => other.slug === box.slug);
		let older = BOXES[index - 1];
		let newer = BOXES[index + 1];
		return (
			<>
				<RoomPlate
					slug="attic"
					title={box.label}
					trail={<Trail href={href} slug="attic" />}
					lede={<p mix={[raw({ margin: 0 })]}>Packed {box.years}. Opened for you.</p>}
				/>
				<Band>
					<div
						mix={[
							raw({
								display: "grid",
								gap: "3rem",
								alignItems: "start",
								"@media (min-width: 60rem)": {
									gridTemplateColumns: "minmax(0, 22rem) minmax(0, 1fr)",
								},
							}),
						]}
					>
						<article
							aria-label="The letter in the box"
							data-slot="fennel-lane-letter"
							mix={[
								raw({
									padding: "1.75rem 1.75rem 1.5rem",
									backgroundColor: "light-dark(oklch(0.96 0.025 85), oklch(0.88 0.03 85))",
									color: "oklch(0.25 0.02 60)",
									rotate: "-1.2deg",
									boxShadow: "0 16px 26px -18px oklch(0.15 0.03 60 / 0.7)",
									fontFamily: "var(--fl-hand)",
									fontSize: "1.15rem",
									lineHeight: 1.5,
									"& p": { margin: "0 0 0.9em" },
								}),
							]}
						>
							{box.letter.map((paragraph) => (
								<p>{paragraph}</p>
							))}
							<p mix={[raw({ textAlign: "end" })]}>— O.</p>
						</article>
						<section aria-labelledby="box-manifest" data-slot="fennel-lane-manifest">
							<h2
								id="box-manifest"
								mix={[
									annotation(),
									raw({ margin: 0, fontFamily: "var(--fl-sans)", color: "var(--room-ink)" }),
								]}
							>
								Packing list
							</h2>
							<ol
								mix={[
									raw({
										listStyle: "none",
										margin: "1rem 0 0",
										padding: 0,
										borderBlockStart: "2px solid var(--ui-neutral-fg-emphasis)",
									}),
								]}
							>
								{box.items.map((item, position) => (
									<li
										mix={[
											raw({
												display: "grid",
												gridTemplateColumns: "2rem minmax(0, 1fr)",
												gap: "0.2rem 1rem",
												paddingBlock: "1rem",
												borderBlockEnd: "1px solid var(--ui-neutral-border)",
												"@media (min-width: 40rem)": {
													gridTemplateColumns: "2rem minmax(0, 14rem) minmax(0, 1fr)",
												},
											}),
										]}
									>
										<span
											aria-hidden="true"
											mix={[
												raw({
													fontFamily: "var(--fl-serif)",
													color: "var(--room-accent)",
													fontVariantNumeric: "oldstyle-nums",
												}),
											]}
										>
											{position + 1}.
										</span>
										<div>
											<h3 mix={[raw({ margin: 0, fontSize: "1.15rem" })]}>{item.name}</h3>
											<p
												mix={[
													annotation(),
													raw({
														margin: "0.2rem 0 0",
														fontSize: "0.62rem",
														color: "var(--room-ink)",
													}),
												]}
											>
												{item.kind} · {item.year}
											</p>
										</div>
										<p
											mix={[
												raw({
													margin: 0,
													gridColumn: "2",
													fontFamily: "var(--fl-serif)",
													lineHeight: 1.5,
													"@media (min-width: 40rem)": { gridColumn: "auto" },
												}),
											]}
										>
											{item.note}
										</p>
									</li>
								))}
							</ol>
							<p
								mix={[
									raw({
										margin: "1.5rem 0 0",
										fontSize: "0.9rem",
										color: "var(--ui-neutral-fg-muted)",
									}),
								]}
							>
								{older === undefined ? null : (
									<>
										Older box:{" "}
										<a href={href(`attic/${older.slug}`)} mix={[inlineLink()]}>
											{older.label}
										</a>
										.{" "}
									</>
								)}
								{newer === undefined ? null : (
									<>
										Newer box:{" "}
										<a href={href(`attic/${newer.slug}`)} mix={[inlineLink()]}>
											{newer.label}
										</a>
										.
									</>
								)}
							</p>
						</section>
					</div>
				</Band>
			</>
		);
	};
}
