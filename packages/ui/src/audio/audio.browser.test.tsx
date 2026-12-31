/**
 * Renders the music kit in a real browser: a track table whose playing row shows its mark and
 * whose play button covers the row, narrowing to number, title and length; a tile whose play
 * button sits outside its link; the player bar's ranges and toggles; the queue; and a record's
 * sides with their totals and margin notes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { raw } from "@sdxc/u/general";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { rightToLeft } from "../test/direction.js";

import { Equalizer } from "./equalizer.js";
import { MediaTile } from "./media-tile.js";
import { PlayerBar } from "./player-bar.js";
import { QueueList } from "./queue-list.js";
import { SleeveStack } from "./sleeve-stack.js";
import { TrackList } from "./track-list.js";

import "../reset.css";
import "../theme.css";

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(width: number, node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/** A small table of three tracks, the second playing. */
function Tracks() {
	return () => (
		<TrackList columns={{ album: true, added: true }} playingLabel="Now playing">
			<TrackList.Header>
				<TrackList.Heading cell="index">#</TrackList.Heading>
				<TrackList.Heading cell="title">Title</TrackList.Heading>
				<TrackList.Heading cell="album">Album</TrackList.Heading>
				<TrackList.Heading cell="added">Date added</TrackList.Heading>
				<TrackList.Heading cell="duration">Duration</TrackList.Heading>
				<TrackList.Heading cell="trailing">Actions</TrackList.Heading>
			</TrackList.Header>
			<TrackList.Body>
				{["Salt Glass", "Harbor Bells", "The Long Pier"].map((title, index) => (
					<TrackList.Row current={index === 1}>
						<TrackList.Index index={index + 1}>
							<TrackList.PlayButton type="button" aria-label={`Play ${title}`} />
						</TrackList.Index>
						<TrackList.Main>
							<TrackList.Title>{title}</TrackList.Title>
							<TrackList.Artists>
								<a href="#artist">Lumen Harbor</a>
							</TrackList.Artists>
						</TrackList.Main>
						<TrackList.Album>
							<a href="#album">Tidelight</a>
						</TrackList.Album>
						<TrackList.Added>3 days ago</TrackList.Added>
						<TrackList.Duration seconds={178 + index} />
						<TrackList.Trailing />
					</TrackList.Row>
				))}
			</TrackList.Body>
		</TrackList>
	);
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("TrackList", () => {
	test("marks the playing row with its equalizer in place of the number", () => {
		let host = mount(900, <Tracks />);
		let rows = [...host.querySelectorAll("tbody tr")];
		let playing = rows[1]!;
		expect(playing.getAttribute("aria-current")).toBe("true");
		expect(getComputedStyle(playing.querySelector("[data-slot=track-list-index]")!).display).toBe(
			"none",
		);
		expect(
			getComputedStyle(playing.querySelector("[data-slot=track-list-playing]")!).display,
		).not.toBe("none");
		expect(
			getComputedStyle(rows[0]!.querySelector("[data-slot=track-list-playing]")!).display,
		).toBe("none");
		expect(rows[0]!.querySelector("[data-cell=duration]")?.textContent).toBe("2:58");
	});

	test("stacks the play button over the number, and its hit area covers the whole row", () => {
		let host = mount(900, <Tracks />);
		let row = host.querySelector("tbody tr")!;
		let button = row.querySelector("[data-slot=track-list-play]")!;
		let index = row.querySelector("[data-slot=track-list-index]")!;
		let rowBox = row.getBoundingClientRect();
		let hitBox = document.elementFromPoint(
			Math.min(rowBox.left + 200, innerWidth - 4),
			rowBox.top + rowBox.height / 2,
		);
		expect(
			Math.abs(button.getBoundingClientRect().top - index.getBoundingClientRect().top),
		).toBeLessThan(8);
		expect(hitBox === button || button.contains(hitBox)).toBe(true);
		let link = row.querySelector<HTMLElement>("[data-cell=album] a")!;
		let linkBox = link.getBoundingClientRect();
		expect(document.elementFromPoint(linkBox.left + 2, linkBox.top + linkBox.height / 2)).toBe(
			link,
		);
	});

	test("drops the album and date columns and the heading row in a narrow box", () => {
		let host = mount(360, <Tracks />);
		expect(getComputedStyle(host.querySelector("thead")!).display).toBe("none");
		expect(getComputedStyle(host.querySelector("td[data-cell=album]")!).display).toBe("none");
		expect(getComputedStyle(host.querySelector("td[data-cell=added]")!).display).toBe("none");
		expect(host.scrollWidth).toBeLessThanOrEqual(360);
	});

	test("names the playing mark, hides the trailing heading's words and centres a lone title", () => {
		let host = mount(900, <Tracks />);
		expect(
			host.querySelector("tbody tr[aria-current=true] [data-slot=equalizer]")?.textContent,
		).toBe("Now playing");
		let trailing = host.querySelector<HTMLElement>("th[data-cell=trailing] span")!;
		expect(trailing.getBoundingClientRect().width).toBeLessThanOrEqual(1);
		let lone = mount(
			900,
			<TrackList>
				<TrackList.Body>
					<TrackList.Row>
						<TrackList.Index index={1} />
						<TrackList.Main>
							<TrackList.Art>
								<span />
							</TrackList.Art>
							<TrackList.Title>Salt Glass</TrackList.Title>
						</TrackList.Main>
						<TrackList.Duration seconds={60} />
						<TrackList.Trailing />
					</TrackList.Row>
				</TrackList.Body>
			</TrackList>,
		);
		expect(lone.querySelector("thead")).toBeNull();
		let art = lone.querySelector("[data-slot=track-list-art]")!.getBoundingClientRect();
		let title = lone.querySelector("[data-slot=track-list-title]")!.getBoundingClientRect();
		expect(Math.abs(art.top + art.height / 2 - (title.top + title.height / 2))).toBeLessThan(2);
	});
});

/** A record's two sides, with a margin note on two tracks and no player. */
function Sides() {
	return () => (
		<TrackList columns={{ note: true }}>
			{[
				{
					side: "A",
					tracks: [
						["Bell on the Downbeat", 214, "The tram bell, a clean high G."],
						["Harbour Fog", 260],
					],
				},
				{
					side: "B",
					tracks: [
						["Seven Hills", 301],
						["Last Shop", 188, "Bought before this one ended."],
					],
				},
			].map(({ side, tracks }) => (
				<TrackList.Side side={side}>
					<TrackList.SideHeader seconds={tracks.reduce((sum, track) => sum + Number(track[1]), 0)}>
						Side {side}
					</TrackList.SideHeader>
					{tracks.map(([title, seconds, note], index) => (
						<TrackList.Row>
							<TrackList.Index index={index + 1} />
							<TrackList.Main>
								<TrackList.Title>{title}</TrackList.Title>
							</TrackList.Main>
							<TrackList.Duration seconds={Number(seconds)} />
							<TrackList.Trailing />
							{note === undefined ? null : <TrackList.Note>{note}</TrackList.Note>}
						</TrackList.Row>
					))}
				</TrackList.Side>
			))}
		</TrackList>
	);
}

describe("TrackList sides and notes", () => {
	test("groups each side under its heading and total, numbering rows with the side's name", () => {
		let host = mount(900, <Sides />);
		let sides = [...host.querySelectorAll("tbody[data-slot=track-list-side]")];
		expect(sides).toHaveLength(2);
		let heading = sides[1]!.querySelector("th[scope=rowgroup]")!;
		expect(heading.textContent).toBe("Side B");
		expect(
			sides[1]!.querySelector("[data-slot=track-list-side-header] [data-cell=duration]")
				?.textContent,
		).toBe("8:09");
		expect(sides[1]!.querySelector("[data-slot=track-list-index]")?.textContent).toBe("B1");
		let total = sides[0]!.querySelector("[data-slot=track-list-side-header] [data-cell=duration]")!;
		let length = sides[0]!.querySelector("tr[data-track-list-part=row] [data-cell=duration]")!;
		expect(
			Math.abs(total.getBoundingClientRect().right - length.getBoundingClientRect().right),
		).toBeLessThan(1);
	});

	test("sets a note in a margin column beside its track on a wide table", () => {
		let host = mount(900, <Sides />);
		let row = host.querySelector("tr[data-track-list-part=row]")!;
		let note = row.querySelector("[data-slot=track-list-note]")!.getBoundingClientRect();
		let duration = row.querySelector("[data-cell=duration]")!.getBoundingClientRect();
		expect(note.left).toBeGreaterThan(duration.right);
		expect(Math.abs(note.top - row.getBoundingClientRect().top)).toBeLessThan(1);
		expect(getComputedStyle(row.querySelector("[data-track-list-part=note]")!).fontStyle).toBe(
			"italic",
		);
	});

	test("moves a note under its track, from the title's edge, on a narrow table", () => {
		let host = mount(360, <Sides />);
		let row = host.querySelector("tr[data-track-list-part=row]")!;
		let note = row.querySelector("[data-slot=track-list-note]")!.getBoundingClientRect();
		let title = row.querySelector("[data-cell=title]")!.getBoundingClientRect();
		expect(note.top).toBeGreaterThanOrEqual(title.bottom - 1);
		expect(Math.abs(note.left - title.left)).toBeLessThan(1);
		expect(host.scrollWidth).toBeLessThanOrEqual(360);
		let plain = host.querySelectorAll("tr[data-track-list-part=row]")[1]!;
		expect(plain.getBoundingClientRect().height).toBeLessThan(row.getBoundingClientRect().height);
	});

	test("keeps a row's number visible under the pointer when it has no play button", async () => {
		let host = mount(900, <Sides />);
		let row = host.querySelector<HTMLElement>("tr[data-track-list-part=row]")!;
		await userEvent.hover(row);
		expect(getComputedStyle(row.querySelector("[data-slot=track-list-index]")!).visibility).toBe(
			"visible",
		);
	});
});

describe("Equalizer", () => {
	test("bounces while playing and holds still inside a paused ancestor", () => {
		let host = mount(
			200,
			<div>
				<Equalizer label="Now playing" />
				<div data-audio-paused="">
					<Equalizer label="Paused" />
				</div>
			</div>,
		);
		let [playing, paused] = [...host.querySelectorAll("[data-slot=equalizer] > [data-bar]")].filter(
			(_, index) => index === 0 || index === 4,
		);
		expect(getComputedStyle(playing!).animationPlayState).toBe("running");
		expect(getComputedStyle(paused!).animationPlayState).toBe("paused");
		expect(host.textContent).toContain("Now playing");
	});
});

describe("MediaTile", () => {
	test("is a link named by its title, with the play button outside it", () => {
		let host = mount(
			200,
			<MediaTile>
				<MediaTile.Link href="/album/tidelight">
					<MediaTile.Art>
						<span />
					</MediaTile.Art>
					<MediaTile.Title>Tidelight</MediaTile.Title>
					<MediaTile.Subtitle>2025 · Lumen Harbor</MediaTile.Subtitle>
				</MediaTile.Link>
				<MediaTile.Play>
					<button type="button">Play Tidelight</button>
				</MediaTile.Play>
			</MediaTile>,
		);
		let link = host.querySelector("a")!;
		expect(link.getAttribute("href")).toBe("/album/tidelight");
		expect(link.querySelector("button")).toBeNull();
		let art = host.querySelector("[data-slot=media-tile-art]")!.getBoundingClientRect();
		expect(Math.round(art.width)).toBe(Math.round(art.height));
		let play = host.querySelector("[data-slot=media-tile-play]")!.getBoundingClientRect();
		expect(play.bottom).toBeLessThanOrEqual(art.bottom + 1);
		let title = host.querySelector("[data-slot=media-tile-title]")!.getBoundingClientRect();
		expect(Math.round(title.top - art.bottom)).toBe(8);
	});

	test("centres a round tile's lines, and draws its parts alone with the square defaults", () => {
		let host = mount(
			200,
			<div>
				<MediaTile shape="round">
					<MediaTile.Link href="/artist/night-ferry">
						<MediaTile.Art>
							<span />
						</MediaTile.Art>
						<MediaTile.Title>Night Ferry</MediaTile.Title>
					</MediaTile.Link>
				</MediaTile>
				<MediaTile.Art data-testid="alone">
					<span />
				</MediaTile.Art>
			</div>,
		);
		let link = host.querySelector<HTMLElement>("[data-slot=media-tile-link]")!;
		expect(getComputedStyle(link).textAlign).toBe("center");
		expect(getComputedStyle(host.querySelector("[data-slot=media-tile-art]")!).borderRadius).toBe(
			"50%",
		);
		expect(getComputedStyle(host.querySelector("[data-testid=alone]")!).borderRadius).not.toBe(
			"50%",
		);
		expect(host.querySelector("[data-slot=media-tile-play]")).toBeNull();
	});
});

describe("PlayerBar", () => {
	test("fills a range to its value, and reads a toggle's state", () => {
		let host = mount(
			1000,
			<PlayerBar label="Player">
				<PlayerBar.Extras>
					<PlayerBar.Range aria-label="Volume" value={70} />
				</PlayerBar.Extras>
				<PlayerBar.Track>
					<PlayerBar.Title>Salt Glass</PlayerBar.Title>
					<PlayerBar.Subtitle>Lumen Harbor</PlayerBar.Subtitle>
				</PlayerBar.Track>
				<PlayerBar.Controls>
					<PlayerBar.Button label="Disable shuffle" pressed>
						S
					</PlayerBar.Button>
					<PlayerBar.Seek aria-label="Seek" current={45} duration={180} />
				</PlayerBar.Controls>
			</PlayerBar>,
		);
		expect(host.querySelector("section")?.getAttribute("aria-label")).toBe("Player");
		let seek = host.querySelector<HTMLInputElement>('input[aria-label="Seek"]')!;
		expect(seek.style.getPropertyValue("--ui-range-fill")).toBe("25.00%");
		expect(seek.getAttribute("aria-valuetext")).toBe("0:45 / 3:00");
		expect(host.querySelector('[aria-label="Disable shuffle"]')?.getAttribute("aria-pressed")).toBe(
			"true",
		);
		expect(host.querySelector("[data-slot=player-bar-duration]")?.textContent).toBe("3:00");
		let track = host.querySelector("[data-slot=player-bar-track]")!.getBoundingClientRect();
		let extras = host.querySelector("[data-slot=player-bar-extras]")!.getBoundingClientRect();
		expect(track.left).toBeLessThan(extras.left);
	});

	test("puts the cover beside the lines, centring a title with no subtitle", () => {
		let host = mount(
			400,
			<PlayerBar.Track>
				<PlayerBar.Art>
					<span />
				</PlayerBar.Art>
				<PlayerBar.Title>Salt Glass</PlayerBar.Title>
				<button type="button">Like</button>
			</PlayerBar.Track>,
		);
		let art = host.querySelector("[data-slot=player-bar-art]")!.getBoundingClientRect();
		let title = host.querySelector("[data-slot=player-bar-title]")!.getBoundingClientRect();
		let like = host.querySelector("button")!.getBoundingClientRect();
		expect(Math.round(art.width)).toBe(56);
		expect(Math.round(title.left - art.right)).toBe(12);
		expect(Math.abs(art.top + art.height / 2 - (title.top + title.height / 2))).toBeLessThan(2);
		expect(like.left).toBeGreaterThan(title.left);
	});

	test.each([342, 480, 641, 760, 1000])(
		"keeps the track, the controls and the extras apart in a bar %ipx wide",
		(width) => {
			let host = mount(
				width,
				<PlayerBar label="Player">
					<PlayerBar.Track>
						<PlayerBar.Art />
						<PlayerBar.Title>The Shop the Size of a Wardrobe</PlayerBar.Title>
						<PlayerBar.Subtitle>Achterberg Trio</PlayerBar.Subtitle>
					</PlayerBar.Track>
					<PlayerBar.Controls>
						<div style="display: flex; gap: 0.5rem">
							{["Shuffle", "Previous", "Play", "Next", "Repeat"].map((label) => (
								<PlayerBar.Button label={label} primary={label === "Play"}>
									<span />
								</PlayerBar.Button>
							))}
						</div>
						<PlayerBar.Seek aria-label="Seek" current={45} duration={180} />
					</PlayerBar.Controls>
					<PlayerBar.Extras>
						<PlayerBar.Button label="Queue">
							<span />
						</PlayerBar.Button>
						<PlayerBar.Button label="Mute">
							<span />
						</PlayerBar.Button>
						<PlayerBar.Range
							aria-label="Volume"
							value={70}
							mix={[raw({ inlineSize: "6rem", flex: "none" })]}
						/>
					</PlayerBar.Extras>
				</PlayerBar>,
			);
			let bar = host.querySelector("section")!.getBoundingClientRect();
			let pieces = ["player-bar-track", "player-bar-controls", "player-bar-extras"].map((slot) => {
				let boxes = [...host.querySelectorAll(`[data-slot=${slot}] *`)]
					.map((piece) => piece.getBoundingClientRect())
					.filter((box) => box.width > 0);
				return {
					left: Math.min(...boxes.map((box) => box.left)),
					right: Math.max(...boxes.map((box) => box.right)),
					top: Math.min(...boxes.map((box) => box.top)),
					bottom: Math.max(...boxes.map((box) => box.bottom)),
				};
			});
			for (let [index, piece] of pieces.entries()) {
				expect(piece.left).toBeGreaterThanOrEqual(bar.left);
				expect(piece.right).toBeLessThanOrEqual(bar.right + 0.5);
				for (let other of pieces.slice(index + 1)) {
					let apart =
						piece.right <= other.left + 0.5 ||
						other.right <= piece.left + 0.5 ||
						piece.bottom <= other.top + 0.5 ||
						other.bottom <= piece.top + 0.5;
					expect(apart).toBe(true);
				}
			}
		},
	);

	test("lets the mini player's play button take presses over its expand button", () => {
		let host = mount(
			360,
			<PlayerBar.Mini progress={0.5}>
				<PlayerBar.Expand aria-label="Open now playing" />
				<PlayerBar.Title>Salt Glass</PlayerBar.Title>
				<PlayerBar.Subtitle>Lumen Harbor</PlayerBar.Subtitle>
				<PlayerBar.Actions>
					<button type="button">Pause</button>
				</PlayerBar.Actions>
			</PlayerBar.Mini>,
		);
		let pause = [...host.querySelectorAll("button")].find(
			(button) => button.textContent === "Pause",
		)!;
		let box = pause.getBoundingClientRect();
		expect(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)).toBe(
			pause,
		);
		let card = host.querySelector("[data-slot=player-bar-mini]")!.getBoundingClientRect();
		let expand = document.elementFromPoint(card.left + card.width / 2, card.top + card.height / 2);
		expect(expand?.getAttribute("aria-label")).toBe("Open now playing");
	});
});

describe("QueueList", () => {
	test("lists queued tracks in order, and names an empty section", () => {
		let host = mount(
			360,
			<div>
				<QueueList>
					<QueueList.Heading>Now playing</QueueList.Heading>
					<QueueList.Items>
						<QueueList.Item current>
							<QueueList.Title>Salt Glass</QueueList.Title>
							<QueueList.Duration seconds={178} />
						</QueueList.Item>
					</QueueList.Items>
				</QueueList>
				<QueueList>
					<QueueList.Heading level={2}>Next up</QueueList.Heading>
					<QueueList.Empty>Nothing else queued</QueueList.Empty>
				</QueueList>
			</div>,
		);
		let current = host.querySelector('li[aria-current="true"]')!;
		expect(current.textContent).toContain("2:58");
		expect(current.querySelector("[data-slot=equalizer]")).not.toBeNull();
		expect(host.querySelector("h2")?.textContent).toBe("Next up");
		expect(host.textContent).toContain("Nothing else queued");
	});

	test("lines a length up at the row's end whether or not the row has an action", () => {
		let host = mount(
			360,
			<QueueList.Items>
				<QueueList.Item>
					<QueueList.Title>Salt Glass</QueueList.Title>
					<QueueList.Duration seconds={178} />
				</QueueList.Item>
				<QueueList.Item>
					<QueueList.Title>Harbor Bells</QueueList.Title>
					<QueueList.Duration seconds={178} />
					<QueueList.Action>
						<button type="button" aria-label="Play Harbor Bells" />
					</QueueList.Action>
				</QueueList.Item>
			</QueueList.Items>,
		);
		let [plain, pressable] = [...host.querySelectorAll("[data-slot=queue-list-duration]")].map(
			(length) => length.getBoundingClientRect().right,
		);
		expect(pressable).toBeCloseTo(plain!, 1);
		let row = host.querySelectorAll("li")[1]!.getBoundingClientRect();
		let button = host.querySelector("button")!.getBoundingClientRect();
		expect([button.width, button.height]).toEqual([row.width, row.height]);
	});

	test("draws a title alone, with no playing mark outside a current row", () => {
		let host = mount(360, <QueueList.Title>Salt Glass</QueueList.Title>);
		expect(host.querySelector("[data-slot=equalizer]")).toBeNull();
		expect(host.textContent).toBe("Salt Glass");
	});
});

describe("PlayerBar right to left", () => {
	test("fills a range from the right edge, where its thumb starts", () => {
		rightToLeft();
		let host = mount(600, <PlayerBar.Range aria-label="Volume" value={70} />);
		let range = host.querySelector("input")!;

		expect(getComputedStyle(range).getPropertyValue("--player-bar-range-end")).toBe("left");
	});
});

describe("SleeveStack right to left", () => {
	test("slides the disc out of the sleeve's left side", () => {
		rightToLeft();
		let host = mount(
			200,
			<SleeveStack style="--ui-sleeve-stack-offset: 40%">
				<SleeveStack.Disc>
					<svg viewBox="0 0 100 100" aria-hidden="true" />
				</SleeveStack.Disc>
				<SleeveStack.Sleeve>
					<svg viewBox="0 0 100 100" aria-hidden="true" />
				</SleeveStack.Sleeve>
			</SleeveStack>,
		);
		let centre = (selector: string) => {
			let box = host.querySelector(selector)!.getBoundingClientRect();
			return box.left + box.width / 2;
		};

		expect(centre("[data-slot=sleeve-stack-disc]")).toBeLessThan(
			centre("[data-slot=sleeve-stack-sleeve]"),
		);
	});
});
