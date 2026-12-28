/**
 * What a match starts from: the game, the factions, the rivals and the map, and the way to bring in a pack
 * of data from a file or take one home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on } from "remix/component";

import type { Session } from "~/app/services/play/session";

import { MOST_RIVALS, SIZES } from "~/app/services/play/session";

import { Field } from "./field";

namespace StartScreen {
	export interface Props {
		session: Session;
	}
}

/** Renders the start screen. */
export function StartScreen(handle: Handle<StartScreen.Props>) {
	return () => {
		let { session } = handle.props;
		let { pack, say, words } = session;
		let factions = Object.entries(pack.data.factions);
		let chosen = session.faction === "" ? factions[0]![0] : session.faction;
		return (
			<form
				mix={[
					css({
						maxInlineSize: "860px",
						marginInline: "auto",
						padding: "40px 24px",
						display: "grid",
						gap: "24px",
						"& fieldset": { border: "0", padding: "0", margin: "0", minInlineSize: "0" },
						"& legend": { fontWeight: "600", marginBlockEnd: "8px" },
					}),
					on("submit", (event) => {
						event.preventDefault();
						session.read(new FormData(event.currentTarget));
						session.start();
					}),
					on("input", (event) => session.read(new FormData(event.currentTarget)), true),
				]}
			>
				<header>
					<h1 mix={css({ fontSize: "30px", fontWeight: "700", margin: "0" })}>{words.title}</h1>
					<p mix={css({ margin: "4px 0 0", opacity: "0.75" })}>{words.lead}</p>
				</header>
				<fieldset>
					<legend>{words.game}</legend>
					<div mix={css({ display: "grid", gap: "12px", gridTemplateColumns: "1fr 1fr" })}>
						{session.packs.map((one) => (
							<label
								key={one.data.id}
								mix={css({
									position: "relative",
									display: "grid",
									gap: "4px",
									alignContent: "start",
									padding: "14px",
									border: "1px solid color-mix(in srgb, var(--ink) 22%, transparent)",
									borderRadius: "8px",
									background: "var(--panel)",
									cursor: "pointer",
									"& span": { fontSize: "13px", opacity: "0.8" },
									"& input": {
										position: "absolute",
										insetBlockStart: "14px",
										insetInlineEnd: "12px",
									},
									"& strong": { paddingInlineEnd: "24px" },
									"&:has(:checked)": { borderColor: "var(--accent)" },
								})}
							>
								<input type="radio" name="pack" value={one.data.id} checked={one === pack} />
								<strong>{say(one.data.name)}</strong>
								<span>{say(one.data.about)}</span>
							</label>
						))}
					</div>
				</fieldset>
				<fieldset>
					<legend>{words.faction}</legend>
					<div mix={css({ display: "grid", gap: "12px", gridTemplateColumns: "repeat(3, 1fr)" })}>
						{factions.map(([id, { about, name }]) => (
							<label
								key={id}
								mix={css({
									position: "relative",
									display: "grid",
									gap: "4px",
									alignContent: "start",
									padding: "14px",
									border: "1px solid color-mix(in srgb, var(--ink) 22%, transparent)",
									borderRadius: "8px",
									background: "var(--panel)",
									cursor: "pointer",
									"& span": { fontSize: "13px", opacity: "0.8" },
									"& input": {
										position: "absolute",
										insetBlockStart: "14px",
										insetInlineEnd: "12px",
									},
									"& strong": { paddingInlineEnd: "24px" },
									"&:has(:checked)": { borderColor: "var(--accent)" },
								})}
							>
								<input type="radio" name="faction" value={id} checked={id === chosen} />
								<strong>{say(name)}</strong>
								<span>{say(about)}</span>
							</label>
						))}
					</div>
				</fieldset>
				<div mix={css({ display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "end" })}>
					<Field label={words.rivals}>
						<select name="rivals">
							{Array.from({ length: MOST_RIVALS }, (_, index) => (
								<option
									key={index}
									value={index + 1}
									selected={session.rivals.length === index + 1}
								>
									{index + 1}
								</option>
							))}
						</select>
					</Field>
					<Field label={words.size}>
						<select name="size">
							{Object.keys(SIZES).map((size) => (
								<option key={size} value={size} selected={session.size === size}>
									{words.sizes[size as keyof typeof SIZES]}
								</option>
							))}
						</select>
					</Field>
					{Object.keys(pack.data.maps).length === 0 ? null : (
						<Field label={words.terrain}>
							<select name="map">
								{Object.entries(pack.data.maps).map(([id, { name }], index) => (
									<option
										key={id}
										value={id}
										selected={session.map === "" ? index === 0 : session.map === id}
									>
										{say(name)}
									</option>
								))}
							</select>
						</Field>
					)}
					{Object.keys(pack.data.modes).length === 0 ? null : (
						<Field label={words.mode}>
							<select name="mode">
								{Object.entries(pack.data.modes).map(([id, { name }], index) => (
									<option
										key={id}
										value={id}
										selected={session.mode === "" ? index === 0 : session.mode === id}
									>
										{say(name)}
									</option>
								))}
							</select>
						</Field>
					)}
					<Field label={words.seed}>
						<input name="seed" autocomplete="off" placeholder={words.random} value={session.seed} />
					</Field>
				</div>
				<div mix={css({ display: "flex", flexWrap: "wrap", gap: "16px" })}>
					{session.rivals.map((rival, index) => (
						<div key={index} mix={css({ display: "flex", gap: "8px", alignItems: "end" })}>
							<Field label={`${words.rival} ${index + 1}`}>
								<select name={`rival-${index}`}>
									<option value="" selected={rival.faction === ""}>
										{words.random}
									</option>
									{factions.map(([id, { name }]) => (
										<option key={id} value={id} selected={rival.faction === id}>
											{say(name)}
										</option>
									))}
								</select>
							</Field>
							<Field label={words.level}>
								<select name={`level-${index}`}>
									{(["easy", "normal"] as const).map((level) => (
										<option key={level} value={level} selected={rival.level === level}>
											{words.levels[level]}
										</option>
									))}
								</select>
							</Field>
						</div>
					))}
				</div>
				<label mix={css({ display: "flex", gap: "8px", alignItems: "center" })}>
					<input type="checkbox" name="watch" checked={session.isWatching} />
					{words.watch}
				</label>
				<div mix={css({ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" })}>
					<button
						type="submit"
						mix={css({
							padding: "10px 28px",
							border: "0",
							borderRadius: "6px",
							background: "var(--accent)",
							color: "#14110c !important",
							fontWeight: "700",
							cursor: "pointer",
						})}
					>
						{words.start}
					</button>
					<label
						mix={css({
							position: "relative",
							overflow: "hidden",
							padding: "9px 16px",
							border: "1px solid color-mix(in srgb, var(--ink) 30%, transparent)",
							borderRadius: "6px",
							background: "transparent",
							cursor: "pointer",
						})}
					>
						{words.load}
						<input
							type="file"
							accept="application/json,.json"
							mix={[
								css({ position: "absolute", inset: "0", opacity: "0", cursor: "pointer" }),
								on<HTMLInputElement>("change", (event) => {
									let [file] = event.currentTarget.files ?? [];
									event.currentTarget.value = "";
									if (file !== undefined) void session.load(file);
								}),
							]}
						/>
					</label>
					<button
						type="button"
						mix={[
							css({
								position: "relative",
								overflow: "hidden",
								padding: "9px 16px",
								border: "1px solid color-mix(in srgb, var(--ink) 30%, transparent)",
								borderRadius: "6px",
								background: "transparent",
								cursor: "pointer",
							}),
							on("click", () => {
								let file = session.file();
								let link = document.createElement("a");
								link.href = URL.createObjectURL(file);
								link.download = file.name;
								link.click();
								URL.revokeObjectURL(link.href);
							}),
						]}
					>
						{words.download}
					</button>
				</div>
				<div role="status">
					{session.loaded === null ? null : (
						<p>
							{words.loaded}: {session.loaded}
						</p>
					)}
					{session.problems.length === 0 ? null : (
						<>
							<p>{words.broken}</p>
							<ul mix={css({ fontFamily: "ui-monospace, monospace", fontSize: "12px" })}>
								{session.problems.slice(0, 20).map((problem) => (
									<li key={problem}>{problem}</li>
								))}
							</ul>
						</>
					)}
				</div>
				<details>
					<summary>{words.help}</summary>
					<ul>
						{words.helpLines.map((line) => (
							<li key={line}>{line}</li>
						))}
					</ul>
				</details>
			</form>
		);
	};
}
