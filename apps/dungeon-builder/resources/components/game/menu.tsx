/**
 * The menu over the game, which waits while it is open: going on, saving, going to another dungeon and
 * starting one. Whatever would lose something asks first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { isFailure } from "@sdxc/result";
import { attrs, css, on, ref } from "remix/component";

import type { Listing } from "~/app/models/saved-dungeons";
import type { Opened, Session } from "~/app/services/play/session";

import { SaveList } from "./save-list";
import { Tally } from "./tally";

namespace Menu {
	export interface Props {
		session: Session;
	}
}

/** What the menu shows. */
type View = "main" | "load" | "new";

/** Something that waits for the player to agree. */
interface Question {
	text: string;
	yes: string;
	agree: () => void;
}

/** What the last thing the player did came to. */
interface Answer {
	text: string;
	isBad: boolean;
}

/** Renders the menu, open while the session says so. */
export function Menu(handle: Handle<Menu.Props>) {
	let dialog: HTMLDialogElement | null = null;
	let view: View = "main";
	let question: Question | null = null;
	let answer: Answer | null = null;

	/** Shows another part of the menu, with the focus on the first thing to do there. */
	async function show(next: View, asked: Question | null = null): Promise<void> {
		view = next;
		question = asked;
		await handle.update();
		dialog?.querySelector<HTMLElement>("[data-first]")?.focus();
	}

	/** Says something and stays where it is. */
	function tell(text: string, isBad: boolean): void {
		answer = { text, isBad };
		void handle.update();
	}

	/** Goes back one part, and answers whether there was one. */
	function back(): boolean {
		if (question === null && view === "main") return false;
		void show(question === null ? "main" : view);
		return true;
	}

	/** Saves the dungeon being played by itself and leaves it, or asks when it cannot be saved. */
	function leave(go: () => void): void {
		let { session } = handle.props;
		let { menu } = session.words;
		let enter = () => {
			go();
			session.closeMenu();
		};
		let kept = session.keep();
		if (!isFailure(kept)) return enter();
		let text = `${menu.errors[kept.error.reason]} ${menu.leaveAnyway}`;
		void show(view, { text, yes: menu.leave, agree: enter });
	}

	/** Goes to a save. One that writes over something further on asks first. */
	function open(listing: Listing): void {
		let { session } = handle.props;
		let { menu } = session.words;
		let opened = session.read(listing);
		if (isFailure(opened)) return tell(menu.unreadable, true);
		let save: Opened = opened.data;
		let go = () => {
			let isItself = save.kind === "auto" && session.isPlaying(save.id);
			if (!isItself) return leave(() => session.resume(save));
			session.resume(save);
			session.closeMenu();
		};
		if (!session.goesBack(save)) return go();
		let text = menu.goesBack(menu.played(save.saved.played));
		void show("load", { text, yes: menu.goBack, agree: go });
	}

	/** Deletes a save once the player agrees. */
	function remove({ id, kind, name }: Listing): void {
		let { session } = handle.props;
		let { menu } = session.words;
		let agree = () => {
			let deleted = session.saves.delete(id, kind);
			answer = isFailure(deleted)
				? { text: menu.errors[deleted.error.reason], isBad: true }
				: { text: menu.deleted, isBad: false };
			void show("load");
		};
		void show("load", { text: menu.askDelete(name, menu.kinds[kind]), yes: menu.delete, agree });
	}

	/** Opens or closes the dialog as the session says. */
	function follow(): void {
		if (dialog === null || dialog.open === handle.props.session.isMenuOpen) return;
		if (dialog.open) return dialog.close();
		view = "main";
		question = null;
		answer = null;
		void handle.update();
		dialog.showModal();
	}

	return () => {
		let { session } = handle.props;
		let { play, words } = session;
		let { menu } = words;
		handle.queueTask(follow);
		return (
			<dialog
				aria-labelledby="menu-title"
				mix={[
					css({
						inlineSize: "min(560px, calc(100vw - 32px))",
						maxBlockSize: "min(680px, calc(100dvh - 32px))",
						boxSizing: "border-box",
						padding: "22px 24px",
						border: "1px solid var(--line)",
						borderRadius: "14px",
						background: "#15111f",
						color: "var(--ink)",
						overflowY: "auto",
						overscrollBehavior: "contain",
						touchAction: "pan-y",
						"&::backdrop": { background: "rgb(4 3 9 / 0.65)" },
						"& h2": { margin: "0", fontSize: "20px" },
						"& p": { margin: "0" },
						"& button": {
							minBlockSize: "44px",
							padding: "8px 16px",
							border: "1px solid var(--line)",
							borderRadius: "9px",
							background: "rgb(255 255 255 / 0.05)",
							"&:hover": { background: "rgb(255 255 255 / 0.12)" },
						},
						"& button[data-main]": {
							background: "var(--ether)",
							color: "#08201f",
							fontWeight: "600",
						},
						"& input": {
							minBlockSize: "44px",
							boxSizing: "border-box",
							inlineSize: "100%",
							padding: "8px 12px",
							border: "1px solid var(--line)",
							borderRadius: "9px",
							background: "#0c0a14",
							fontSize: "16px",
							"&::placeholder": { color: "var(--faint)" },
						},
					}),
					ref((node: HTMLDialogElement) => {
						dialog = node;
						follow();
					}),
					on("keydown", (event) => {
						if (event.key === "Escape" && back()) event.preventDefault();
					}),
					on("close", () => {
						if (session.isMenuOpen) session.closeMenu();
					}),
				]}
			>
				{question === null ? null : (
					<Part key="question" title={menu.sure}>
						<p>{question.text}</p>
						<Row>
							<button data-first type="button" mix={on("click", () => void show(view))}>
								{words.cancel}
							</button>
							<button type="button" mix={on("click", () => question?.agree())}>
								{question.yes}
							</button>
						</Row>
					</Part>
				)}
				{question !== null || view !== "main" ? null : (
					<Part key="main" title={menu.title}>
						{session.hasBroken ? <Said isBad>{menu.broken}</Said> : null}
						<label mix={css({ display: "grid", gap: "5px" })}>
							{menu.name}
							<input
								key={session.games}
								autoComplete="off"
								spellcheck={false}
								maxLength={60}
								defaultValue={session.name}
								mix={[
									on("change", (event) => {
										let renamed = session.rename(event.currentTarget.value);
										event.currentTarget.value = session.name;
										if (isFailure(renamed)) tell(menu.errors[renamed.error.reason], true);
									}),
									on("keydown", (event) => {
										if (event.key === "Enter") event.currentTarget.blur();
									}),
								]}
							/>
						</label>
						{play === null ? null : (
							<Tally
								art={play.art}
								words={words}
								ether={play.world.ether}
								played={play.clock.played}
								tally={play.world.tally}
							/>
						)}
						<button
							data-first
							data-main
							autoFocus
							type="button"
							mix={on("click", () => session.closeMenu())}
						>
							{menu.continue}
						</button>
						<button
							type="button"
							mix={on("click", () => {
								let saved = session.save("hand");
								if (isFailure(saved)) tell(menu.errors[saved.error.reason], true);
								else tell(menu.savedAt(session.dateOf(Date.now())), false);
							})}
						>
							{menu.save}
						</button>
						{answer === null ? null : <Said isBad={answer.isBad}>{answer.text}</Said>}
						<button
							type="button"
							mix={on("click", () => {
								answer = null;
								void show("load");
							})}
						>
							{menu.load}
						</button>
						<button type="button" mix={on("click", () => void show("new"))}>
							{words.newGame}
						</button>
					</Part>
				)}
				{question !== null || view !== "load" ? null : (
					<Part key="load" title={menu.load}>
						{answer === null ? null : <Said isBad={answer.isBad}>{answer.text}</Said>}
						<SaveList session={session} open={open} remove={remove} />
						<Row>
							<button
								type="button"
								mix={on("click", () => {
									answer = null;
									back();
								})}
							>
								{menu.back}
							</button>
						</Row>
					</Part>
				)}
				{question !== null || view !== "new" ? null : (
					<form
						key="new"
						mix={on("submit", (event) => {
							event.preventDefault();
							let typed = new FormData(event.currentTarget).get("seed");
							leave(() => session.start(typeof typed === "string" ? typed : ""));
						})}
					>
						<Part title={words.newGame}>
							<label mix={css({ display: "grid", gap: "5px" })}>
								{words.seed}
								<input
									name="seed"
									autoComplete="off"
									placeholder={play?.simulation.seed}
									aria-describedby="seed-about"
								/>
							</label>
							<p id="seed-about" mix={css({ color: "var(--faint)" })}>
								{words.newGameAbout}
							</p>
							<Row>
								<button type="button" mix={on("click", () => void back())}>
									{menu.back}
								</button>
								<button data-first data-main type="submit">
									{words.start}
								</button>
							</Row>
						</Part>
					</form>
				)}
			</dialog>
		);
	};
}

namespace Part {
	export interface Props {
		title: string;
		children: RemixNode;
	}
}

/** Renders one part of the menu under its title. */
function Part(handle: Handle<Part.Props>) {
	return () => (
		<div mix={css({ display: "grid", gap: "12px" })}>
			<h2 id="menu-title">{handle.props.title}</h2>
			{handle.props.children}
		</div>
	);
}

namespace Row {
	export interface Props {
		children: RemixNode;
	}
}

/** Renders buttons that end a part side by side. */
function Row(handle: Handle<Row.Props>) {
	return () => (
		<div
			mix={css({ display: "flex", justifyContent: "end", gap: "10px", marginBlockStart: "4px" })}
		>
			{handle.props.children}
		</div>
	);
}

namespace Said {
	export interface Props {
		isBad: boolean;
		children: RemixNode;
	}
}

/** Renders what came of the last thing the player did. */
function Said(handle: Handle<Said.Props>) {
	return () => (
		<p
			mix={[
				attrs({ role: handle.props.isBad ? "alert" : "status" }),
				css({ paddingInlineStart: "10px", borderInlineStart: "3px solid currentColor" }),
			]}
			style={{ color: handle.props.isBad ? "var(--warn)" : "var(--ether)" }}
		>
			{handle.props.children}
		</p>
	);
}
