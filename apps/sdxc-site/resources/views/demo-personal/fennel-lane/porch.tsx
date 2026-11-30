/**
 * The Front Porch: who lives here and how the house is arranged, the note pinned to the door
 * about what she is doing now, and the guestbook, whose form posts to the porch and comes
 * back to a thank-you so a reload never signs twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { Button, Label, TextArea, TextField } from "@sdxc/ui";

import {
	GUESTBOOK,
	longDate,
	NOW,
	NOW_UPDATED,
	OWNER,
} from "~/resources/views/demo-personal/fennel-lane/content";
import { annotation, RoomPlate, Trail } from "~/resources/views/demo-personal/fennel-lane/frame";
import { Band, inlineLink, prose } from "~/resources/views/demo-personal/fennel-lane/parts";

/** The porch's welcome page: who she is, how the house works, and the two doors further in. */
export function PorchPage(handle: Handle<{ href: (page?: string) => string }>) {
	return () => {
		let { href } = handle.props;
		return (
			<>
				<RoomPlate slug="porch" />
				<Band label="Who lives here">
					<div
						mix={[
							raw({
								display: "grid",
								gap: "3rem",
								"@media (min-width: 60rem)": {
									gridTemplateColumns: "minmax(0, 38rem) minmax(0, 20rem)",
									justifyContent: "space-between",
								},
							}),
						]}
					>
						<div mix={[prose()]} data-slot="fennel-lane-about">
							<h2 mix={[raw({ margin: "0 0 1rem", fontSize: "1.9rem", lineHeight: 1.15 })]}>
								Hello, I'm {OWNER.short}.
							</h2>
							<p>
								I write essays, mostly about making things. I build small pieces of software, mostly
								for the people on my street. I am learning to bind books by hand and Portuguese by
								stubbornness, and I bake the same loaf every Tuesday and write down what I changed.
							</p>
							<p>
								For ten years all of that had to fit into a blog. This house is what I built
								instead: each kind of thing lives in the room that suits it, and you can wander
								between them. The{" "}
								<a href={href("study/the-house-as-an-index")} mix={[inlineLink()]}>
									essay about why
								</a>{" "}
								is upstairs in the study.
							</p>
							<p>
								I answer every letter, slowly. Write to{" "}
								<a href={`mailto:${OWNER.email}`} mix={[inlineLink()]}>
									{OWNER.email}
								</a>
								, or leave a line in the guestbook on your way out.
							</p>
						</div>
						<aside
							aria-labelledby="porch-rules"
							mix={[
								raw({
									alignSelf: "start",
									padding: "1.5rem",
									border: "1px solid var(--room-line)",
									backgroundColor: "var(--room-wash)",
								}),
							]}
						>
							<h2
								id="porch-rules"
								mix={[
									annotation(),
									raw({ margin: 0, fontFamily: "var(--fl-sans)", color: "var(--room-ink)" }),
								]}
							>
								House rules
							</h2>
							<ol
								mix={[
									raw({
										margin: "0.9rem 0 0",
										paddingInlineStart: "1.2rem",
										display: "grid",
										gap: "0.7rem",
										fontFamily: "var(--fl-serif)",
										lineHeight: 1.45,
									}),
								]}
							>
								<li>
									Every room keeps its things its own way. There are no categories, only rooms.
								</li>
								<li>Nothing is sorted by date, except the logbook by the gate.</li>
								<li>Garden notes may be wrong. They say how grown they are.</li>
								<li>The attic is not a bin. Everything up there has a reason written on it.</li>
							</ol>
						</aside>
					</div>
				</Band>
				<Band label="Further in">
					<div
						mix={[
							raw({
								display: "grid",
								gap: "1.5rem",
								"@media (min-width: 48rem)": { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" },
							}),
						]}
					>
						<DoorCard
							href={href("porch/now")}
							title="The note on the door"
							kicker={`Rewritten ${longDate(NOW_UPDATED)}`}
						>
							What I'm making, learning, reading and baking at the moment. It changes in place; it
							is never a post.
						</DoorCard>
						<DoorCard
							href={href("porch/guestbook")}
							title="The guestbook"
							kicker={`${GUESTBOOK.length} signatures and counting`}
						>
							Say hello, tell me where you're from, leave a recipe suggestion. Pell from two doors
							down already has.
						</DoorCard>
					</div>
				</Band>
			</>
		);
	};
}

namespace DoorCard {
	export interface Props {
		href: string;
		title: string;
		kicker: string;
		children: RemixNode;
	}
}

/** A way further in from the porch, drawn as a panelled door with its sign. */
function DoorCard(handle: Handle<DoorCard.Props>) {
	return () => {
		let { children, href, kicker, title } = handle.props;
		return (
			<article
				mix={[
					raw({
						position: "relative",
						display: "grid",
						gridTemplateColumns: "4rem minmax(0, 1fr)",
						gap: "1.25rem",
						padding: "1.5rem",
						border: "1px solid var(--ui-neutral-border)",
						backgroundColor: "light-dark(oklch(0.99 0.006 85 / 0.7), oklch(0.22 0.015 60))",
						"&:hover": { borderColor: "var(--room-accent)" },
						"&:has(a:focus-visible)": {
							outline: "3px solid var(--ui-brand-ring)",
							outlineOffset: "3px",
						},
					}),
				]}
			>
				<svg
					viewBox="0 0 64 96"
					aria-hidden="true"
					mix={[raw({ inlineSize: "4rem", blockSize: "auto" })]}
				>
					<path
						d="M6 92 V24 A26 26 0 0 1 58 24 V92 Z"
						fill="light-dark(oklch(0.46 0.09 160), oklch(0.4 0.07 160))"
						stroke="currentColor"
						stroke-width="2.5"
					/>
					<rect
						x="14"
						y="30"
						width="36"
						height="24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						opacity="0.5"
					/>
					<rect
						x="14"
						y="60"
						width="36"
						height="26"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						opacity="0.5"
					/>
					<circle cx="49" cy="58" r="3" fill="oklch(0.76 0.11 85)" />
				</svg>
				<div>
					<p mix={[annotation(), raw({ margin: 0, color: "var(--room-ink)" })]}>{kicker}</p>
					<h2 mix={[raw({ margin: "0.4rem 0 0", fontSize: "1.5rem" })]}>
						<a
							href={href}
							mix={[
								raw({
									color: "var(--ui-neutral-fg-emphasis)",
									textDecoration: "none",
									outline: "none",
									"&::after": { content: '""', position: "absolute", inset: 0 },
								}),
							]}
						>
							{title} <span aria-hidden="true">→</span>
						</a>
					</h2>
					<p
						mix={[
							raw({
								margin: "0.5rem 0 0",
								fontFamily: "var(--fl-serif)",
								lineHeight: 1.5,
								color: "var(--ui-neutral-fg)",
							}),
						]}
					>
						{children}
					</p>
				</div>
			</article>
		);
	};
}

/** The note pinned to the door: what she is doing now, rewritten in place rather than posted. */
export function NowPage(handle: Handle<{ href: (page?: string) => string }>) {
	return () => {
		let { href } = handle.props;
		return (
			<>
				<RoomPlate
					slug="porch"
					title="The note on the door"
					trail={<Trail href={href} slug="porch" />}
					lede={
						<p mix={[raw({ margin: 0 })]}>
							What I'm doing now, rewritten whenever it stops being true. Last rewritten{" "}
							<time datetime={NOW_UPDATED}>{longDate(NOW_UPDATED)}</time>.
						</p>
					}
				/>
				<Band label="The note">
					<article
						data-slot="fennel-lane-now"
						mix={[
							raw({
								position: "relative",
								maxInlineSize: "44rem",
								marginInline: "auto",
								padding: "clamp(2rem, 5vw, 3rem) clamp(1.25rem, 5vw, 3rem)",
								backgroundColor: "light-dark(oklch(0.97 0.035 95), oklch(0.3 0.03 90))",
								backgroundImage:
									"repeating-linear-gradient(to bottom, transparent 0 1.95rem, var(--room-line) 1.95rem calc(1.95rem + 1px))",
								backgroundPosition: "0 2.6rem",
								rotate: "-0.4deg",
								boxShadow: "0 18px 30px -20px oklch(0.25 0.05 60 / 0.6)",
								"&::before": {
									content: '""',
									position: "absolute",
									insetBlockStart: "-0.6rem",
									insetInlineStart: "50%",
									inlineSize: "1.1rem",
									blockSize: "1.1rem",
									borderRadius: "50%",
									backgroundColor: "oklch(0.58 0.17 28)",
									boxShadow: "0 2px 3px oklch(0.2 0.05 30 / 0.4)",
								},
							}),
						]}
					>
						{NOW.map((entry) => (
							<section mix={[raw({ marginBlockEnd: "1.5rem" })]}>
								<h2
									mix={[
										annotation(),
										raw({ margin: 0, fontFamily: "var(--fl-sans)", color: "var(--room-ink)" }),
									]}
								>
									{entry.heading}
								</h2>
								<ul
									mix={[
										raw({
											margin: "0.5rem 0 0",
											paddingInlineStart: "1.1rem",
											fontFamily: "var(--fl-serif)",
											fontSize: "1.12rem",
											lineHeight: 1.75,
										}),
									]}
								>
									{entry.lines.map((line) => (
										<li>{line}</li>
									))}
								</ul>
							</section>
						))}
						<p
							mix={[
								raw({
									margin: "2rem 0 0",
									fontFamily: "var(--fl-hand)",
									fontSize: "1.3rem",
									textAlign: "end",
								}),
							]}
						>
							Back soon, {OWNER.short}
						</p>
					</article>
					<p
						mix={[
							raw({
								margin: "2.5rem auto 0",
								maxInlineSize: "44rem",
								textAlign: "center",
								fontStyle: "italic",
								fontFamily: "var(--fl-serif)",
								color: "var(--ui-neutral-fg-muted)",
							}),
						]}
					>
						Older versions of this note are not kept. What changed since is in{" "}
						<a href={`${href("changes")}?room=porch`} mix={[inlineLink()]}>
							the logbook
						</a>
						.
					</p>
				</Band>
			</>
		);
	};
}

namespace GuestbookPage {
	export interface Props {
		href: (page?: string) => string;
		query: URLSearchParams;
	}
}

/**
 * The guestbook as an open book: the left page to sign, the right page the signatures so far.
 * `?signed=1` thanks a visitor who just signed; `?missing=1` asks for the lines left blank.
 */
export function GuestbookPage(handle: Handle<GuestbookPage.Props>) {
	return () => {
		let { href, query } = handle.props;
		let signed = query.get("signed") === "1";
		let missing = query.get("missing") === "1";
		return (
			<>
				<RoomPlate
					slug="porch"
					title="The guestbook"
					trail={<Trail href={href} slug="porch" />}
					lede={
						<p mix={[raw({ margin: 0 })]}>
							Sign on the left. Everyone who came before you is on the right.
						</p>
					}
				/>
				<Band label="The open book">
					<div
						data-slot="fennel-lane-guestbook"
						mix={[
							raw({
								display: "grid",
								backgroundColor: "light-dark(oklch(0.975 0.015 85), oklch(0.25 0.015 60))",
								boxShadow:
									"0 0 0 1px var(--ui-neutral-border), 0 24px 40px -28px oklch(0.2 0.04 60 / 0.7)",
								"@media (min-width: 56rem)": {
									gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
									backgroundImage:
										"linear-gradient(90deg, transparent calc(50% - 1.5rem), oklch(0.3 0.03 60 / 0.12) 50%, transparent calc(50% + 1.5rem))",
								},
							}),
						]}
					>
						<section
							aria-labelledby="guestbook-sign"
							mix={[raw({ padding: "clamp(1.5rem, 4vw, 3rem)" })]}
						>
							<h2 id="guestbook-sign" mix={[raw({ margin: 0, fontSize: "1.6rem" })]}>
								Sign the book
							</h2>
							{signed ? (
								<p
									role="status"
									data-slot="fennel-lane-thanks"
									mix={[
										raw({
											margin: "1rem 0 0",
											padding: "1rem 1.1rem",
											borderInlineStart: "4px solid var(--room-accent)",
											backgroundColor: "var(--room-wash)",
											fontFamily: "var(--fl-serif)",
											lineHeight: 1.5,
										}),
									]}
								>
									Thank you for signing. I read every one, usually with a cup of tea, and your line
									will be on the right once I have copied it in by hand.
								</p>
							) : null}
							{missing ? (
								<p
									role="alert"
									mix={[
										raw({
											margin: "1rem 0 0",
											padding: "1rem 1.1rem",
											borderInlineStart: "4px solid var(--ui-danger-fg, oklch(0.55 0.18 25))",
											backgroundColor: "light-dark(oklch(0.96 0.03 25), oklch(0.28 0.04 25))",
											fontFamily: "var(--fl-serif)",
										}),
									]}
								>
									The book needs a name and a line to go beside it. Nothing else is required.
								</p>
							) : null}
							<form
								method="post"
								action={href("porch/guestbook")}
								mix={[raw({ display: "grid", gap: "1.1rem", marginBlockStart: "1.5rem" })]}
							>
								<TextField name="name" required maxLength={60} autoComplete="nickname">
									<TextField.Label>Your name</TextField.Label>
								</TextField>
								<TextField name="from" maxLength={80}>
									<TextField.Label>Where you're writing from</TextField.Label>
									<TextField.Description>
										Anywhere: a town, a street, a website, a narrowboat.
									</TextField.Description>
								</TextField>
								<div mix={[raw({ display: "grid", gap: "0.4rem" })]}>
									<Label htmlFor="guestbook-message">Your line</Label>
									<TextArea
										id="guestbook-message"
										name="message"
										required
										rows={4}
										maxLength={400}
									/>
								</div>
								<div
									aria-hidden="true"
									mix={[raw({ position: "absolute", insetInlineStart: "-100vw" })]}
								>
									<label htmlFor="guestbook-website">Leave this empty</label>
									<input id="guestbook-website" name="website" tabIndex={-1} autoComplete="off" />
								</div>
								<div>
									<Button type="submit" color="brand">
										Sign the guestbook
									</Button>
								</div>
							</form>
						</section>
						<section
							aria-labelledby="guestbook-signatures"
							mix={[
								raw({
									padding: "clamp(1.5rem, 4vw, 3rem)",
									borderBlockStart: "1px solid var(--ui-neutral-border)",
									"@media (min-width: 56rem)": { borderBlockStart: 0 },
								}),
							]}
						>
							<h2 id="guestbook-signatures" mix={[raw({ margin: 0, fontSize: "1.6rem" })]}>
								Who came by
							</h2>
							<ol
								mix={[
									raw({
										listStyle: "none",
										margin: "1.25rem 0 0",
										padding: 0,
										display: "grid",
										gap: "1.5rem",
									}),
								]}
							>
								{GUESTBOOK.map((entry) => (
									<li
										mix={[
											raw({
												paddingBlockEnd: "1.25rem",
												borderBlockEnd: "1px dashed var(--room-line)",
											}),
										]}
									>
										<p
											mix={[
												raw({
													margin: 0,
													fontFamily: "var(--fl-serif)",
													fontSize: "1.08rem",
													lineHeight: 1.55,
													textWrap: "pretty",
												}),
											]}
										>
											{entry.message}
										</p>
										<p
											mix={[
												raw({
													margin: "0.5rem 0 0",
													display: "flex",
													flexWrap: "wrap",
													alignItems: "baseline",
													gap: "0.25rem 0.75rem",
												}),
											]}
										>
											<span
												mix={[
													raw({
														fontFamily: "var(--fl-hand)",
														fontSize: "1.25rem",
														color: "var(--room-ink)",
													}),
												]}
											>
												{entry.name}
											</span>
											<span
												mix={[raw({ fontSize: "0.85rem", color: "var(--ui-neutral-fg-muted)" })]}
											>
												from {entry.from}, <time datetime={entry.date}>{longDate(entry.date)}</time>
											</span>
										</p>
									</li>
								))}
							</ol>
						</section>
					</div>
				</Band>
			</>
		);
	};
}

/**
 * Reads a guestbook signature and says where to send the visitor: back to the book with a
 * thank-you, or with a request for the lines left blank. A filled honeypot is thanked and
 * ignored, the same as a real signature, so a bot learns nothing.
 *
 * @returns The address to redirect to.
 */
export function signGuestbook(form: FormData, href: (page?: string) => string): string {
	let book = href("porch/guestbook");
	let field = (name: string) => {
		let value = form.get(name);
		return typeof value === "string" ? value.trim() : "";
	};
	if (field("website") !== "") return `${book}?signed=1`;
	if (field("name") === "" || field("message") === "") return `${book}?missing=1#guestbook-sign`;
	return `${book}?signed=1#guestbook-sign`;
}
