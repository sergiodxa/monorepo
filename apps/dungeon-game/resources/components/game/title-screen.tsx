/**
 * The screen the game opens with: its name over the night, and the ways into it. It is a modal dialog
 * as large as the page, so the game behind it waits and the focus stays on its choices.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { iife } from "@sdxc/iife";
import { isFailure, unwrap, wrap } from "@sdxc/result";
import { css, on, ref } from "remix/component";

import type { Picture } from "~/resources/art/sprite";
import type { Margins, Pixels } from "~/resources/art/title";

import { SCREEN } from "~/app/services/game/floor";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { SAFE } from "~/app/services/play/page";
import { heroFrames, heroPalette } from "~/resources/art/hero";
import { CAMPFIRE_1, CAMPFIRE_2, CAMPFIRE_3 } from "~/resources/art/item";
import { DETAIL, drawGrid, enlarge, place, sizeOf, toPicture } from "~/resources/art/sprite";
import { drawLogo, drawNight, findSparkles, TITLE_SPOTS } from "~/resources/art/title";

import { Choice, Menu } from "./menu";
import { Muted } from "./muted";
import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The spark beside what is new. */
const SPARK = ["...g...", "...g...", "..gwg..", "ggwwwgg", "..gwg..", "...g...", "...g..."];

/** Everything the screen is drawn with. */
interface TitlePictures {
	logo: Picture;
	/** Whoever has not begun to play yet, from behind. */
	newcomer: Picture;
	fires: Picture[];
}

/** Stars that shine now and then, over the ones painted in the sky. */
const SPARKLES = [
	[74, 18],
	[104, 82],
	[228, 24],
	[262, 52],
	[300, 20],
	[290, 78],
	[14, 72],
] as const;

/** Renders the screen's drawings, with a new character for whoever has no saved game. */
async function createTitlePictures(): Promise<TitlePictures> {
	let outfit = { head: null, body: "leather", feet: null } as const;
	let back = heroFrames(DEFAULT_LOOK, outfit).walk.up[0]!;
	let fires = [CAMPFIRE_1, CAMPFIRE_2, CAMPFIRE_3];
	let [logo, newcomer, ...flames] = await Promise.all([
		toPicture(drawLogo()),
		drawGrid(enlarge(back), heroPalette(DEFAULT_LOOK, outfit)),
		...fires.map(({ grid, palette }) => drawGrid(grid, palette)),
	]);
	return {
		logo: unwrap(logo),
		newcomer: unwrap(newcomer),
		fires: flames.map((flame) => unwrap(flame)),
	};
}

/** The night as far as a window has needed it, and the stars that shine past the screen. */
interface Country {
	margins: Margins;
	night: Picture;
	sparkles: ReadonlyArray<{ x: number; y: number; luck: number }>;
}

/** Puts drawn pixels on an element the canvas can copy from. */
function hang({ data, height, width }: Pixels): Picture {
	let picture = document.createElement("canvas");
	picture.width = width;
	picture.height = height;
	picture.getContext("2d")!.putImageData(new ImageData(data, width, height), 0, 0);
	return picture;
}

/** How much further than asked the night is drawn, so a window being resized seldom needs more. */
const SPARE = 48;

/** The country a window needs: the one already drawn while it is enough, or a wider one. */
function explore(needed: Margins, known: Country | null): Country {
	let sides = ["left", "top", "right", "bottom"] as const;
	if (known !== null && sides.every((side) => known.margins[side] >= needed[side])) return known;
	let grow = (side: keyof Margins) => {
		let drawn = known?.margins[side] ?? 0;
		return drawn >= needed[side] ? drawn : needed[side] + SPARE;
	};
	let margins = {
		left: grow("left"),
		top: grow("top"),
		right: grow("right"),
		bottom: grow("bottom"),
	};
	return { margins, night: hang(drawNight(margins)), sparkles: findSparkles(margins) };
}

/** Draws one moment of the screen: the fires burn, the entrance breathes and a few stars shine. */
function paint(
	context: CanvasRenderingContext2D,
	pictures: TitlePictures,
	{ margins, night, sparkles }: Country,
	figure: Picture | null,
	time: number,
): void {
	let { entrance, fires, hero } = TITLE_SPOTS;
	context.imageSmoothingEnabled = false;
	context.drawImage(night, -margins.left, -margins.top);
	let stars = [
		...SPARKLES.map(([x, y], index) => ({ x, y, turn: index * 1.9 })),
		...sparkles.map(({ luck, x, y }) => ({ x, y, turn: luck * Math.PI * 2 })),
	];
	for (let { turn, x, y } of stars) {
		let shine = Math.sin(time * 1.3 + turn);
		if (shine < 0.6) continue;
		context.fillStyle = "#ffffff";
		context.fillRect(x, y, 1, 1);
		context.fillStyle = "#8c98d0";
		if (shine < 0.85) continue;
		context.fillRect(x - 1, y, 1, 1);
		context.fillRect(x + 1, y, 1, 1);
		context.fillRect(x, y - 1, 1, 1);
		context.fillRect(x, y + 1, 1, 1);
	}
	for (let mote = 0; mote < 7; mote++) {
		let rise = (time * 0.16 + mote / 7) % 1;
		let sway = Math.sin(time * 1.1 + mote * 2.4) * 9;
		context.globalAlpha = Math.sin(rise * Math.PI) * 0.9;
		context.fillStyle = mote % 2 === 0 ? "#8fe8ff" : "#d8fbff";
		context.fillRect(Math.round(entrance.x + sway), Math.round(entrance.y + 16 - rise * 34), 1, 1);
	}
	context.globalAlpha = 1;
	for (let [index, { x, y }] of fires.entries()) {
		let flame = pictures.fires[Math.floor(time * 7 + index * 1.5) % pictures.fires.length]!;
		context.globalAlpha = 0.09 + 0.03 * Math.sin(time * 9 + index * 2);
		context.fillStyle = "#ffa040";
		for (let radius = 32; radius > 8; radius -= 8) {
			for (let row = -radius; row <= radius; row++) {
				let half = Math.round(Math.sqrt(radius * radius - row * row));
				context.fillRect(x - half, y - 8 + row, half * 2, 1);
			}
		}
		context.globalAlpha = 1;
		let { height, width } = sizeOf(flame);
		place(context, flame, x - width / 2, y - height);
	}
	if (figure !== null) {
		context.fillStyle = "#0a121c80";
		context.fillRect(hero.x - 6, hero.y - 2, 12, 3);
		place(context, figure, hero.x - 8, hero.y - 24);
	}
	context.drawImage(pictures.logo, 0, 0);
}

namespace Frame {
	export interface Props {
		children: RemixNode;
	}
}

/** The window of the title's menu, thinner than the ones of the game so the night stays in sight. */
function Frame(handle: Handle<Frame.Props>) {
	return () => (
		<div
			mix={css({
				boxSizing: "border-box",
				paddingBlock: px(1),
				border: `${px(1)} solid #e8c870`,
				outline: `${px(1)} solid #1a1030`,
				background: INK.window,
				textTransform: "uppercase",
			})}
		>
			{handle.props.children}
		</div>
	);
}

namespace Quiet {
	export interface Props {
		/** Whether it goes over the menu and as wide as it, when there is little room under it. */
		isAbove?: boolean;
		children: RemixNode;
	}
}

/** The line that says how to turn the sound on, beside the menu so it never moves it. */
function Quiet(handle: Handle<Quiet.Props>) {
	return () => (
		<p
			role="status"
			style={
				handle.props.isAbove === true
					? { insetBlockEnd: `calc(100% + ${px(3)})`, inlineSize: "100%" }
					: { insetBlockStart: `calc(100% + ${px(3)})`, inlineSize: "max-content" }
			}
			mix={css({
				position: "absolute",
				insetInlineStart: "0",
				boxSizing: "border-box",
				margin: "0",
				paddingInline: px(4),
				background: INK.window,
				color: INK.gold,
				"&:empty": { visibility: "hidden" },
			})}
		>
			{handle.props.children}
		</p>
	);
}

namespace News {
	export interface Props {
		/** The page that tells more, which opens in a tab of its own so the game stays where it is. */
		href?: string;
		children: RemixNode;
	}
}

/** What is new in the game, in a window of its own in the sky, where it covers neither the logo nor the menu. */
function News(handle: Handle<News.Props>) {
	return () => {
		let { children, href } = handle.props;
		let line = (
			<span
				mix={css({
					display: "flex",
					alignItems: "center",
					gap: px(5),
					paddingBlock: px(3),
					paddingInline: px(6),
					whiteSpace: "nowrap",
				})}
			>
				<PixelIcon grid={SPARK} palette={{ g: INK.gold, w: "#ffffff" }} />
				{children}
			</span>
		);
		return (
			<div
				role="status"
				mix={css({
					position: "absolute",
					insetInlineEnd: `calc(${SAFE.right} + ${px(6)})`,
					insetBlockStart: `calc(${SAFE.top} + ${px(6)})`,
				})}
			>
				<Frame>
					{href === undefined ? (
						<p mix={css({ margin: "0", color: INK.gold })}>{line}</p>
					) : (
						<a
							href={href}
							target="_blank"
							mix={css({
								display: "block",
								color: INK.gold,
								textDecoration: "none",
								"&:hover, &:focus": { outline: "none", color: "#ffffff", background: INK.row },
							})}
						>
							{line}
						</a>
					)}
				</Frame>
			</div>
		);
	};
}

namespace TitleScreen {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The saved game's character from behind, with what it wears, or null until it is drawn. */
		figure: Picture | null;
		/** Whether there is a game to continue. */
		hasSave: boolean;
		/** The id of the options, which open over this screen. */
		optionsId: string;
		/** The id of the question asked before a new game when there is already one. */
		eraseId: string;
		/** How to turn the sound on while the browser keeps it off, or null once it is on. */
		silent: string | null;
		/** The name of the build, or null when there is none to show. */
		version: string | null;
		/** Whether the game changed since the player last played. */
		isUpdated: boolean;
		/** Whether the server has a later build, which the menu then offers to load. */
		isBehind: boolean;
		/** The page with what changed in each version. */
		updatesHref: string;
		/** Whether a finger plays, which needs a taller menu in a place of its own. */
		isTouch: boolean;
		/** Whether the player has the volume at zero. */
		muted?: boolean;
	}
}

/** Shows the screen. The page opens it and listens to its bubbling `click` events. */
export function TitleScreen(handle: Handle<TitleScreen.Props>) {
	let pictures: TitlePictures | null = null;
	let country: Country | null = null;
	let figure: Picture | null = null;
	let still: HTMLCanvasElement | null = null;

	/** Draws the screen as it is now, once its pictures are ready and its size is known. */
	function draw(canvas: HTMLCanvasElement, time: number): void {
		let context = canvas.getContext("2d");
		if (context !== null && pictures !== null && country !== null) {
			let { figure: saved, hasSave } = handle.props;
			paint(context, pictures, country, saved ?? (hasSave ? null : pictures.newcomer), time);
		}
	}

	/** Whether the player asks for less motion, who sees the screen still. */
	function isCalm(): boolean {
		return matchMedia("(prefers-reduced-motion: reduce)").matches;
	}

	/** Keeps the drawing moving while the screen is open. */
	async function animate(canvas: HTMLCanvasElement): Promise<void> {
		let { signal } = handle;
		let created = await wrap(() => createTitlePictures());
		if (isFailure(created) || signal.aborted) return;
		pictures = created.data;
		let screen = canvas.closest("dialog");
		let loop = (now: number) => {
			if (signal.aborted) return;
			if (screen?.open === true) draw(canvas, now / 1000);
			if (!isCalm()) requestAnimationFrame(loop);
		};
		still = canvas;
		if (isCalm()) draw(canvas, 0);
		else requestAnimationFrame(loop);
	}

	/**
	 * Sizes the screen by whole device pixels, so every drawn pixel is as large as the next, and gives
	 * the canvas the country around it up to the window's edges. It draws at once, since a canvas that
	 * changes its size is left empty.
	 */
	function fit(box: HTMLElement, stage: HTMLElement, canvas: HTMLCanvasElement): void {
		if (box.clientWidth === 0 || box.clientHeight === 0) return;
		let density = window.devicePixelRatio;
		let width = Math.round(box.clientWidth * density);
		let height = Math.round(box.clientHeight * density);
		let pixel = Math.max(1, Math.floor(Math.min(width / SCREEN.width, height / SCREEN.height)));
		let start = Math.floor((width - SCREEN.width * pixel) / 2);
		let above = Math.floor((height - SCREEN.height * pixel) / 2);
		let reach = (room: number) => Math.max(0, Math.ceil(room / pixel) + 1);
		let margins = {
			left: reach(start),
			top: reach(above),
			right: reach(width - SCREEN.width * pixel - start),
			bottom: reach(height - SCREEN.height * pixel - above),
		};
		box.style.setProperty("--start", `${(start + 28 * pixel) / density}px`);
		box.style.setProperty("--foot", `${(above + SCREEN.height * pixel) / density}px`);
		stage.style.setProperty("--pixel", `${pixel / density}px`);
		stage.style.left = `${start / density}px`;
		stage.style.top = `${above / density}px`;
		let columns = margins.left + SCREEN.width + margins.right;
		let rows = margins.top + SCREEN.height + margins.bottom;
		canvas.width = columns * DETAIL;
		canvas.height = rows * DETAIL;
		canvas.style.left = `calc(var(--pixel) * ${-margins.left})`;
		canvas.style.top = `calc(var(--pixel) * ${-margins.top})`;
		canvas.style.width = `calc(var(--pixel) * ${columns})`;
		canvas.style.height = `calc(var(--pixel) * ${rows})`;
		canvas
			.getContext("2d")
			?.setTransform(DETAIL, 0, 0, DETAIL, margins.left * DETAIL, margins.top * DETAIL);
		country = explore(margins, country);
		draw(canvas, isCalm() ? 0 : performance.now() / 1000);
	}

	/** Draws a still screen again when its character changes. */
	function refresh(): void {
		if (still !== null && isCalm()) draw(still, 0);
	}

	return () => {
		if (figure !== handle.props.figure) handle.queueTask(refresh);
		figure = handle.props.figure;
		let {
			eraseId,
			hasSave,
			id,
			isBehind,
			isTouch,
			isUpdated,
			muted,
			optionsId,
			silent,
			t,
			updatesHref,
			version,
		} = handle.props;
		let news = iife(() => {
			if (isBehind) return t("title.behind");
			return isUpdated ? t("title.updated") : null;
		});
		let choices = (
			<Menu>
				{hasSave ? (
					<Choice intent="continue" autofocus>
						{t("title.continue")}
					</Choice>
				) : null}
				{hasSave ? (
					<Choice opens={eraseId}>{t("title.new")}</Choice>
				) : (
					<Choice intent="new" autofocus>
						{t("title.new")}
					</Choice>
				)}
				<Choice opens={optionsId}>
					{t("title.options")}
					{muted === true ? <Muted label={t("options.muted")} /> : null}
				</Choice>
				{isBehind ? <Choice intent="update">{t("title.update")}</Choice> : null}
			</Menu>
		);
		return (
			<dialog
				id={id}
				aria-label={t("title.label")}
				closedby="none"
				mix={[
					css({
						inlineSize: "100%",
						blockSize: "100%",
						maxInlineSize: "none",
						maxBlockSize: "none",
						boxSizing: "border-box",
						margin: "0",
						padding: "0",
						border: "0",
						overflow: "hidden",
						background: "#0b0a26",
						touchAction: "none",
						color: "#f0ecff",
						"&::backdrop": { background: "#0b0a26" },
					}),
					on("cancel", (event) => event.preventDefault()),
					ref((node: HTMLDialogElement, signal) => {
						let stage = node.querySelector<HTMLElement>("[data-title]");
						let canvas = node.querySelector("canvas");
						if (stage === null || canvas === null) return;
						let observer = new ResizeObserver(() => fit(node, stage, canvas));
						observer.observe(node);
						signal.addEventListener("abort", () => observer.disconnect());
					}),
				]}
			>
				<div
					data-title
					mix={css({
						position: "absolute",
						inlineSize: `calc(var(--pixel) * ${SCREEN.width})`,
						blockSize: `calc(var(--pixel) * ${SCREEN.height})`,
					})}
				>
					<canvas
						aria-hidden="true"
						mix={[
							css({
								position: "absolute",
								maxInlineSize: "none",
								maxBlockSize: "none",
								imageRendering: "pixelated",
							}),
							ref((node: HTMLCanvasElement) => void animate(node)),
						]}
					/>
					{isTouch ? null : (
						<div
							mix={css({
								position: "absolute",
								insetInlineStart: px(28),
								insetBlockStart: px(133),
								inlineSize: px(116),
							})}
						>
							<Frame>{choices}</Frame>
							<Quiet isAbove={isBehind}>{silent}</Quiet>
						</div>
					)}
				</div>
				{isTouch ? (
					<div
						mix={css({
							position: "absolute",
							insetInlineStart: "var(--start)",
							insetBlockEnd: `calc(${SAFE.bottom} + 12px)`,
							inlineSize: px(130),
							"@media (orientation: portrait)": {
								insetInline: "0",
								insetBlockEnd: "auto",
								insetBlockStart: "calc(var(--foot) + 24px)",
								marginInline: "auto",
							},
						})}
					>
						<Frame>{choices}</Frame>
						<Quiet isAbove>{silent}</Quiet>
					</div>
				) : null}
				{news === null ? null : <News href={isBehind ? undefined : updatesHref}>{news}</News>}
				{version === null ? null : (
					<p
						mix={css({
							position: "absolute",
							insetInlineEnd: `calc(${SAFE.right} + ${px(4)})`,
							insetBlockEnd: `calc(${SAFE.bottom} + ${px(2)})`,
							margin: "0",
							color: INK.quiet,
						})}
					>
						{t("title.version", { name: version })}
					</p>
				)}
			</dialog>
		);
	};
}
