/**
 * Draws one block of a chapter as its kind asks: speech with only the quoted words in its
 * speaker's color, thoughts, letters and notes on paper in their writer's hand, newspaper
 * articles as newsprint, printed signs, decrees as posters and scene breaks. Reader settings restyle them by CSS.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Markdown } from "@sdxc/markdown";
import { isFailure } from "@sdxc/result";

import type { ChapterBlock } from "~/app/models/chapter-blocks";
import type { StoryCharacter } from "~/app/models/story-characters";
import type { StoryImage } from "~/app/models/story-images";

import { storyImageSrc } from "~/app/services/stories/media";

/** A run of inline text, ready to draw; `quoted` text is spoken and takes the speaker's color. */
export type Piece =
	| { kind: "text"; value: string; quoted: boolean }
	| { kind: "em" | "strong" | "del"; children: Array<Piece> }
	| { kind: "link"; href: string; children: Array<Piece> }
	| { kind: "br" };

/** Which side of a quotation the text has reached while a paragraph is read. */
interface QuoteState {
	open: boolean;
}

/**
 * Splits text into runs inside and outside quotation marks, the marks themselves counting as
 * inside. Curly quotes open and close explicitly; a straight quote toggles.
 */
function splitQuotes(value: string, state: QuoteState): Array<Piece> {
	let pieces: Array<Piece> = [];
	let current = "";
	let push = () => {
		if (current !== "") pieces.push({ kind: "text", value: current, quoted: state.open });
		current = "";
	};
	for (let char of value) {
		let opens = char === "“" || (char === '"' && !state.open);
		let closes = char === "”" || (char === '"' && state.open);
		if (opens && !state.open) {
			push();
			state.open = true;
			current = char;
		} else if (closes && state.open) {
			current += char;
			push();
			state.open = false;
		} else current += char;
	}
	push();
	return pieces;
}

/** The pieces of inline Markdown nodes, carrying the quotation state across them. */
function piecesOf(nodes: ReadonlyArray<Markdown.Inline>, state: QuoteState): Array<Piece> {
	return nodes.flatMap((node): Array<Piece> => {
		switch (node.type) {
			case "text":
				return splitQuotes(node.value, state);
			case "emphasis":
				return [{ kind: "em", children: piecesOf(node.children, state) }];
			case "strong":
				return [{ kind: "strong", children: piecesOf(node.children, state) }];
			case "strikethrough":
				return [{ kind: "del", children: piecesOf(node.children, state) }];
			case "link":
				return [{ kind: "link", href: node.href, children: piecesOf(node.children, state) }];
			case "softBreak":
				return splitQuotes(" ", state);
			case "hardBreak":
				return [{ kind: "br" }];
			case "inlineCode":
				return splitQuotes(node.value, state);
			default:
				if ("children" in node && Array.isArray(node.children))
					return piecesOf(node.children as Array<Markdown.Inline>, state);
				if ("value" in node && typeof node.value === "string")
					return splitQuotes(node.value, state);
				return [];
		}
	});
}

/**
 * Every paragraph of a block's Markdown as pieces, one quotation state per paragraph so an
 * unclosed quote never runs into the next one.
 *
 * @param markdown A block's Markdown.
 */
export function paragraphsOf(markdown: string): Array<Array<Piece>> {
	let parsed = Markdown.parse(markdown);
	if (isFailure(parsed)) return [[{ kind: "text", value: markdown, quoted: false }]];
	return parsed.data.document.children.flatMap((block) =>
		"children" in block && Array.isArray(block.children)
			? [piecesOf(block.children as Array<Markdown.Inline>, { open: false })]
			: [],
	);
}

/** The pieces inside a paragraph written wholly in italics, which a letter's paper replaces. */
function unwrapItalic(pieces: Array<Piece>): Array<Piece> {
	let only = pieces.length === 1 ? pieces[0] : undefined;
	return only?.kind === "em" ? only.children : pieces;
}

/** Whether a paragraph is wholly one kind of emphasis. */
function whollyIs(pieces: Array<Piece>, kind: "em" | "strong"): boolean {
	return pieces.length === 1 && pieces[0]!.kind === kind;
}

/** The text of pieces as a reader sees it, for matching a byline or a shared quote. */
export function textOf(pieces: ReadonlyArray<Piece>): string {
	return pieces
		.map((piece) => {
			if (piece.kind === "text") return piece.value;
			return "children" in piece ? textOf(piece.children) : " ";
		})
		.join("");
}

/**
 * A block's short public id, the paragraph's `id` attribute and link target: the end of its
 * UUID in base 36.
 *
 * @param id The block's UUID.
 */
export function blockAnchor(id: string): string {
	return `p-${Number.parseInt(id.replace(/-/g, "").slice(-12), 16).toString(36)}`;
}

/** Inline pieces drawn as text, emphasis and links, with spoken runs marked for coloring. */
export function Pieces(handle: Handle<{ pieces: ReadonlyArray<Piece> }>) {
	return () =>
		handle.props.pieces.map((piece) => {
			switch (piece.kind) {
				case "text":
					return piece.quoted ? <span class="q">{piece.value}</span> : piece.value;
				case "em":
					return (
						<em>
							<Pieces pieces={piece.children} />
						</em>
					);
				case "strong":
					return (
						<strong>
							<Pieces pieces={piece.children} />
						</strong>
					);
				case "del":
					return (
						<del>
							<Pieces pieces={piece.children} />
						</del>
					);
				case "link":
					return (
						<a href={piece.href}>
							<Pieces pieces={piece.children} />
						</a>
					);
				case "br":
					return <br />;
			}
		});
}

/**
 * An educational decree as the notice pinned up in the castle: a framed proclamation with its
 * number printed large over its text. The label names the decree for readers who hear the page.
 */
function Decree(handle: Handle<{ id: string; number: string; body: ReadonlyArray<Array<Piece>> }>) {
	return () => {
		let { id, number, body } = handle.props;
		return (
			<aside id={id} class="decree" aria-label={`Educational Decree Number ${number}`}>
				<p class="decree-by" aria-hidden="true">
					Ministry of Magic
				</p>
				<p class="decree-title" aria-hidden="true">
					Educational Decree
				</p>
				<p class="decree-number" aria-hidden="true">
					<span class="hand">{"\u261e\ufe0e"}</span>
					<span class="no">No.</span>
					<span class="numeral">{number}</span>
				</p>
				{body.map((pieces) => (
					<p class="decree-text">
						<Pieces pieces={pieces} />
					</p>
				))}
			</aside>
		);
	};
}

/** The fewest words a body needs before it is set in columns under a drop cap. */
export const COLUMN_WORDS = 120;

/**
 * The classes an article's body earns: `long` (a ruled header) past two paragraphs, and `cols`
 * (columns and a drop cap) from {@link COLUMN_WORDS} words; a shorter body reads as a clipping.
 */
export function paperClass(paragraphs: ReadonlyArray<Array<Piece>>): string {
	let words = paragraphs.reduce((sum, pieces) => sum + textOf(pieces).split(/\s+/).length, 0);
	let classes = ["paper"];
	if (paragraphs.length > 2) classes.push("long");
	if (words >= COLUMN_WORDS) classes.push("set");
	return classes.join(" ");
}

/**
 * A newspaper article: the paper's name, headline, standfirst and byline over its body. An
 * italic opening counts as a standfirst only under a headline; otherwise it is quoted text.
 */
function Article(handle: Handle<{ id: string; paper: string; markdown: string }>) {
	return () => {
		let paragraphs = paragraphsOf(handle.props.markdown);
		let headline = paragraphs[0] && whollyIs(paragraphs[0], "strong") ? paragraphs.shift() : null;
		let standfirst =
			headline &&
			paragraphs[0] &&
			whollyIs(paragraphs[0], "em") &&
			!/^\s*by\s/i.test(textOf(paragraphs[0]))
				? paragraphs.shift()
				: null;
		let byline =
			paragraphs[0] && /^\s*by\s/i.test(textOf(paragraphs[0])) ? paragraphs.shift() : null;
		return (
			<article id={handle.props.id} class={paperClass(paragraphs)}>
				<header>
					<p class="mast">{handle.props.paper}</p>
					{headline ? (
						<h2>
							<Pieces pieces={unwrapStrong(headline)} />
						</h2>
					) : null}
					{standfirst ? (
						<p class="stand">
							<Pieces pieces={unwrapItalic(standfirst)} />
						</p>
					) : null}
					{byline ? (
						<p class="byline">
							<Pieces pieces={unwrapItalic(byline)} />
						</p>
					) : null}
				</header>
				{paragraphs.length > 0 ? (
					<div class="cols">
						{paragraphs.map((pieces) => (
							<p>
								<Pieces pieces={unwrapItalic(pieces)} />
							</p>
						))}
					</div>
				) : null}
			</article>
		);
	};
}

/** The pieces inside a paragraph written wholly in bold, which a headline's type replaces. */
function unwrapStrong(pieces: Array<Piece>): Array<Piece> {
	let only = pieces.length === 1 ? pieces[0] : undefined;
	return only?.kind === "strong" ? only.children : pieces;
}

/** Props of one block. */
export interface StoryBlockProps {
	block: ChapterBlock;
	/** The block's speaker or writer, when it has one. */
	voice: StoryCharacter | null;
	/** A second speaker saying the paragraph with `voice`, at the same moment. */
	together?: StoryCharacter | null;
	/** The block's scene number, for a scene break, counting from 2. */
	scene?: number;
}

/** Whether a character has a profile to show, which makes their name open a card. */
export function hasProfile(character: StoryCharacter): boolean {
	return character.tagline !== "" || character.bio !== "";
}

/** The popover id of a character's card, one per character on the page. */
export function cardId(character: StoryCharacter): string {
	return `who-${character.slug}`;
}

/**
 * A speaker's name before their words, shown as the reader's settings ask. With a profile it
 * opens the character's card; without one it is a plain label.
 */
function Who(handle: Handle<{ character: StoryCharacter }>) {
	return () => {
		let { character } = handle.props;
		if (!hasProfile(character)) return <span class="who">{character.name}</span>;
		return (
			<button
				type="button"
				class="who"
				popovertarget={cardId(character)}
				aria-label={`About ${character.name}`}
			>
				{character.name}
			</button>
		);
	};
}

/**
 * A character's card: their name in their color, the tagline and the bio the author wrote,
 * opened from their name. The page renders one per speaking character with a profile.
 */
export function CharacterCard(
	handle: Handle<{ character: StoryCharacter; portrait?: StoryImage | null }>,
) {
	return () => {
		let { character, portrait } = handle.props;
		return (
			<div
				id={cardId(character)}
				popover="auto"
				class={`who-card v-${character.slug}`}
				aria-label={character.name}
			>
				<div class="who-head">
					{portrait ? <Portrait image={portrait} /> : null}
					<div>
						<p class="who-name">{character.name}</p>
						{character.tagline ? <p class="who-tagline">{character.tagline}</p> : null}
					</div>
				</div>
				{paragraphsOf(character.bio).map((pieces) => (
					<p class="who-bio">
						<Pieces pieces={pieces} />
					</p>
				))}
			</div>
		);
	};
}

/**
 * A character's profile picture, cropped round beside their name; its description is empty
 * unless the author wrote one, since the name beside it already says who it is.
 */
export function Portrait(handle: Handle<{ image: StoryImage }>) {
	return () => {
		let { image } = handle.props;
		return (
			<img
				class="portrait"
				src={storyImageSrc(image)}
				width={image.width}
				height={image.height}
				alt={image.alt}
				loading="lazy"
			/>
		);
	};
}

/** Joins speakers' names as a reader expects a short list: "Dracaena & Theo". */
const SPEAKER_LIST = new Intl.ListFormat("en", { style: "short", type: "conjunction" });

/**
 * The label of a line two characters say at once, such as "Dracaena & Theo": the list format
 * writes the joiners, and each name stays its own `Who`, in its speaker's color.
 */
function Speakers(handle: Handle<{ first: StoryCharacter; second: StoryCharacter }>) {
	return () => {
		let { first, second } = handle.props;
		let element = 0;
		return (
			<span class="who-pair">
				{SPEAKER_LIST.formatToParts([first.name, second.name]).map((part) => {
					if (part.type === "literal") return <span class="who-and">{part.value.trim()}</span>;
					element++;
					if (element === 1) return <Who character={first} />;
					return (
						<span class="who-with">
							<Who character={second} />
						</span>
					);
				})}
			</span>
		);
	};
}

/** One block of a chapter, drawn as its kind. */
export function StoryBlock(handle: Handle<StoryBlockProps>) {
	return () => {
		let { block, voice, together, scene } = handle.props;
		let id = blockAnchor(block.id);
		let voiceClass = voice ? ` v-${voice.slug}` : "";
		let pair = voice && together ? together : null;
		let sayClass = pair ? `say${voiceClass} w-${pair.slug} together` : `say${voiceClass}`;

		switch (block.kind) {
			case "break":
				return (
					<div class="scene-break" id={scene ? `scene-${scene}` : id} role="separator">
						<span aria-hidden="true">✦</span>
					</div>
				);
			case "letter":
			case "note": {
				let hand = voice?.hand ? ` hand-${voice.hand}` : "";
				return (
					<figure
						id={id}
						class={`${block.kind}${voiceClass}${hand}`}
						aria-label={
							voice
								? `${block.kind === "letter" ? "Letter" : "Note"} from ${voice.name}`
								: undefined
						}
					>
						{paragraphsOf(block.markdown).map((pieces) => (
							<p>
								<Pieces pieces={unwrapItalic(pieces)} />
							</p>
						))}
					</figure>
				);
			}
			case "article":
				return <Article id={id} paper={block.label ?? ""} markdown={block.markdown} />;
			case "decree":
				return <Decree id={id} number={block.label ?? ""} body={paragraphsOf(block.markdown)} />;
			case "sign":
				return (
					<p id={id} class="sign">
						<Pieces pieces={unwrapStrong(paragraphsOf(block.markdown)[0] ?? [])} />
					</p>
				);
			case "thought":
				return (
					<p id={id} class="thought">
						<Pieces pieces={paragraphsOf(block.markdown)[0] ?? []} />
					</p>
				);
			default:
				return (
					<>
						{paragraphsOf(block.markdown).map((pieces, index) => (
							<p id={index === 0 ? id : undefined} class={voice ? sayClass : undefined}>
								{voice && pair ? <Speakers first={voice} second={pair} /> : null}
								{voice && !pair ? <Who character={voice} /> : null}
								<Pieces pieces={pieces} />
							</p>
						))}
					</>
				);
		}
	};
}
