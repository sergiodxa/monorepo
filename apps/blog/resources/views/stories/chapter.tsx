/**
 * View for a chapter: its heading, every block set as its kind asks, links to the chapters
 * either side, and a bar along the bottom with the chapter list, a segment per scene and the
 * reading settings.
 * Each speaker's color is written once for the page, so blocks carry only a class.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { unsafeHTML } from "remix/component";

import type { ChapterBlock } from "~/app/models/chapter-blocks";
import type { StoryCharacter } from "~/app/models/story-characters";
import type { SharedQuote } from "~/app/services/stories/quote";
import type { ChapterPage } from "~/app/services/stories/reading";
import type { DocumentLayout } from "~/resources/layouts/document";

import { SOCIAL_CARD_SIZE, socialCardVersion } from "~/app/services/social-card";
import { storyImageSrc } from "~/app/services/stories/media";
import { PROFILE } from "~/config/profile";
import {
	CommentSection,
	PARAGRAPH_COMMENTS_ID,
	ParagraphComments,
} from "~/resources/components/stories/comment-section";
import { KudosSection } from "~/resources/components/stories/kudos-section";
import { ReaderSettings } from "~/resources/components/stories/reader-settings";
import {
	CharacterCard,
	hasProfile,
	paragraphsOf,
	Pieces,
	StoryBlock,
} from "~/resources/components/stories/story-block";
import { readingTime, StoryShell } from "~/resources/views/stories/parts";
import { chapterHref } from "~/resources/views/stories/story";
import routes from "~/routes/web";

/**
 * The author's note before or after a chapter, folded under its summary so the story comes
 * first; an empty note renders nothing.
 */
function AuthorNote(handle: Handle<{ note: string; after?: boolean }>) {
	return () => {
		let note = handle.props.note.trim();
		if (note === "") return null;
		return (
			<details class={handle.props.after ? "author-note after" : "author-note"}>
				<summary>From the author</summary>
				{paragraphsOf(note).map((pieces) => (
					<p>
						<Pieces pieces={pieces} />
					</p>
				))}
			</details>
		);
	};
}

/**
 * Closes a chapter with an ornament and its number, and a part's last chapter with the part's
 * end too; a reader at the newest chapter of an ongoing story learns they are caught up.
 */
function ChapterEnd(handle: Handle<{ model: ChapterView.Model }>) {
	return () => {
		let { story, chapter, part, next } = handle.props.model;
		let endsPart =
			part !== null && (next === null ? story.status === "complete" : next.part_id !== part.id);
		return (
			<footer class="chapter-end">
				<span class="ornament" aria-hidden="true">
					✦ ✦ ✦
				</span>
				<p>End of Chapter {chapter.number}</p>
				{endsPart && part ? <p class="part-end">End of {part.title}</p> : null}
				{next === null && story.status !== "complete" ? (
					<p class="caught-up">You are caught up. The next chapter appears here when it is out.</p>
				) : null}
			</footer>
		);
	};
}

/**
 * The story's chapters from the bar: a popover listing every readable chapter by part, the
 * reader's part open and their chapter marked; each part folds on its own. Each link carries its
 * number and release date, from which `/js/story-reading.js` marks what was read and what is new.
 */
function ChapterList(handle: Handle<{ model: ChapterPage }>) {
	return () => {
		let { story, chapter, contents } = handle.props.model;
		return (
			<div class="chapter-list">
				<button
					type="button"
					class="bar-button"
					popovertarget="chapter-list"
					aria-label="All chapters"
					title="All chapters"
				>
					<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
						<path
							d="M7 5h10M7 10h10M7 15h10M3 5h.01M3 10h.01M3 15h.01"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
						/>
					</svg>
				</button>
				<nav
					id="chapter-list"
					popover="auto"
					class="chapter-list-panel"
					aria-label="Chapters"
					data-story={story.slug}
				>
					<a class="story-link" href={routes.story.href({ story: story.slug })}>
						{story.title}
					</a>
					{contents.map((group) => (
						<details open={group.chapters.some((entry) => entry.id === chapter.id)}>
							<summary>
								<span>{group.part?.title ?? "Chapters"}</span>
								<span class="count">{group.chapters.length}</span>
							</summary>
							<ol>
								{group.chapters.map((entry) => (
									<li>
										<a
											href={chapterHref(story.slug, entry)}
											aria-current={entry.id === chapter.id ? "page" : undefined}
											data-chapter={entry.number}
											data-published={entry.published_at ?? undefined}
										>
											<span class="number">{entry.number}</span>
											<span>{entry.title}</span>
										</a>
									</li>
								))}
							</ol>
						</details>
					))}
				</nav>
			</div>
		);
	};
}

/** A color as the CMS stores it: a hex value or a CSS color function of plain numbers. */
const SAFE_COLOR = /^(#[0-9a-f]{3,8}|(?:oklch|rgb|hsl)\([0-9.%\s,/]+\))$/i;

/**
 * The stylesheet giving each speaker in the chapter their `--v`, and `--w` for a line they say
 * with someone else, one pair of rules per character;
 * a color in any other form is left out, so a stored value can never escape its rule.
 *
 * @param voices The characters who speak or write in the chapter.
 */
export function voiceStyles(voices: ReadonlyArray<StoryCharacter>): string {
	return voices
		.filter((voice) => SAFE_COLOR.test(voice.color_light) && SAFE_COLOR.test(voice.color_dark))
		.map((voice) => {
			let color = `light-dark(${voice.color_light},${voice.color_dark})`;
			return `.v-${voice.slug}{--v:${color}}.w-${voice.slug}{--w:${color}}`;
		})
		.join("\n");
}

/** A run of blocks between scene breaks, with the break that opens it and its length. */
export interface Scene {
	opening: ChapterBlock | null;
	blocks: Array<ChapterBlock>;
	words: number;
}

/**
 * A chapter's blocks split at its scene breaks. Each scene's word count sizes its segment in
 * the reading bar, so a long scene takes as much of the bar as it takes of the chapter.
 *
 * @param blocks The chapter's blocks in order.
 */
export function scenesOf(blocks: ReadonlyArray<ChapterBlock>): Array<Scene> {
	let scenes: Array<Scene> = [{ opening: null, blocks: [], words: 0 }];
	for (let block of blocks) {
		if (block.kind === "break") {
			scenes.push({ opening: block, blocks: [], words: 0 });
			continue;
		}
		let scene = scenes.at(-1)!;
		scene.blocks.push(block);
		scene.words += block.markdown.split(/\s+/).filter(Boolean).length;
	}
	return scenes.filter((scene, index) => index === 0 || scene.blocks.length > 0);
}

/** Type contracts for the chapter page. */
export namespace ChapterView {
	/** Everything the page renders, with the quote its link shares when the chapter has it. */
	export interface Model extends ChapterPage {
		quote: SharedQuote | null;
	}
}

/**
 * The page's link-preview tags: the chapter's card, or the shared quote's card with the quote
 * itself published for the card to print. The card's address carries the quote's query.
 */
function previewMeta(model: ChapterView.Model): Array<DocumentLayout.MetaTag> {
	let { story, chapter, quote } = model;
	let path = chapterHref(story.slug, chapter);
	let heading = `Chapter ${chapter.number} · ${chapter.title}`;
	let search = new URLSearchParams();
	if (quote) {
		search.set("quote", quote.anchor);
		search.set("text", quote.text);
	}
	search.set("v", socialCardVersion(story.title, heading, quote?.text));
	let image = new URL(`${path}.png?${search}`, PROFILE.canonical.origin).href;
	let description = quote
		? `\u201C${quote.text}\u201D`
		: `Chapter ${chapter.number} of ${story.title}.`;
	let tags: Array<DocumentLayout.MetaTag> = [
		{ property: "og:type", content: "article" },
		{ property: "og:title", content: `${chapter.title} · ${story.title}` },
		{ property: "og:description", content: description },
		{ property: "og:url", content: new URL(path, PROFILE.canonical.origin).href },
		{ property: "og:image", content: image },
		{ property: "og:image:width", content: String(SOCIAL_CARD_SIZE.width) },
		{ property: "og:image:height", content: String(SOCIAL_CARD_SIZE.height) },
		{ name: "twitter:card", content: "summary_large_image" },
	];
	if (quote) {
		tags.push(
			{ name: "story:quote", content: quote.text },
			{ name: "story:source", content: story.title },
			{ name: "story:chapter", content: heading },
		);
	}
	return tags;
}

/**
 * Creates the chapter page renderer.
 *
 * @returns A view function that renders from the chapter page model.
 */
export function ChapterView() {
	return ({ model, assets }: { model: ChapterView.Model; assets: DocumentAssets }) => {
		let { story, chapter, part, blocks, previous, next, image } = model;
		let voices = new Map(model.voices.map((voice) => [voice.id, voice]));
		let speaking = model.voices.filter((voice) =>
			blocks.some(
				(block) => block.character_id === voice.id || block.together_character_id === voice.id,
			),
		);
		let scenes = scenesOf(blocks);
		let timelines = scenes.map((_, index) => `--scene-${index + 1}`).join(", ");

		return (
			<StoryShell
				assets={assets}
				title={`${chapter.title} · ${story.title}`}
				description={`Chapter ${chapter.number} of ${story.title}.`}
				meta={previewMeta(model)}
			>
				<style innerHTML={unsafeHTML(voiceStyles(speaking))} />
				{speaking.filter(hasProfile).map((character) => (
					<CharacterCard
						character={character}
						portrait={model.portraits.get(character.id) ?? null}
					/>
				))}
				<svg class="story-filters" width="0" height="0" aria-hidden="true" focusable="false">
					<filter
						id="deckle"
						x="0"
						y="0"
						width="100%"
						height="100%"
						color-interpolation-filters="sRGB"
					>
						<feTurbulence
							type="fractalNoise"
							baseFrequency="0.035"
							numOctaves="4"
							seed="4"
							result="noise"
						/>
						<feDisplacementMap
							in="SourceGraphic"
							in2="noise"
							scale="9"
							xChannelSelector="R"
							yChannelSelector="G"
							result="sheet"
						/>
						<feColorMatrix
							in="sheet"
							values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.28 0"
							result="shade"
						/>
						<feGaussianBlur in="shade" stdDeviation="7" result="blurred" />
						<feOffset in="blurred" dy="9" result="drop" />
						<feGaussianBlur in="shade" stdDeviation="0.8" result="rim" />
						<feOffset in="rim" dy="1" result="contact" />
						<feMerge>
							<feMergeNode in="drop" />
							<feMergeNode in="contact" />
							<feMergeNode in="sheet" />
						</feMerge>
					</filter>
				</svg>
				<div class="chapter-page" style={`timeline-scope: ${timelines}`}>
					<main class="chapter">
						<header class="chapter-head">
							<a class="story-link" href={routes.story.href({ story: story.slug })}>
								{story.title}
							</a>
							<p class="eyebrow">
								Chapter {chapter.number}
								{part ? ` · ${part.title}` : ""}
							</p>
							<h1>{chapter.title}</h1>
							{image ? (
								<img
									class="chapter-image"
									src={storyImageSrc(image)}
									width={image.width}
									height={image.height}
									alt={image.alt}
								/>
							) : null}
						</header>
						<AuthorNote note={chapter.note_before} />
						<div
							class="chapter-body"
							data-comment-counts={routes.chapterCommentCounts.href({
								story: story.slug,
								chapter: `${chapter.number}-${chapter.slug}`,
							})}
							data-comment-dialog={PARAGRAPH_COMMENTS_ID}
						>
							{scenes.map((scene, index) => (
								<>
									{scene.opening ? <StoryBlock block={scene.opening} voice={null} /> : null}
									<section
										class="scene"
										id={`scene-${index + 1}`}
										style={`view-timeline-name: --scene-${index + 1}`}
									>
										{scene.blocks.map((block) => (
											<StoryBlock
												key={block.id}
												block={block}
												voice={block.character_id ? (voices.get(block.character_id) ?? null) : null}
												together={
													block.together_character_id
														? (voices.get(block.together_character_id) ?? null)
														: null
												}
											/>
										))}
									</section>
								</>
							))}
						</div>
						<AuthorNote note={chapter.note_after} after />
						<ChapterEnd model={model} />
						<KudosSection
							href={routes.chapterKudos.index.href({
								story: story.slug,
								chapter: `${chapter.number}-${chapter.slug}`,
							})}
						/>
						<nav
							class="chapter-nav"
							aria-label="Chapters"
							data-story={story.slug}
							data-read={chapter.number}
						>
							{previous ? (
								<a href={chapterHref(story.slug, previous)} rel="prev">
									← {previous.number}. {previous.title}
								</a>
							) : null}
							{next ? (
								<a
									class="next"
									href={chapterHref(story.slug, next)}
									rel="next"
									data-number={next.number}
									data-title={next.title}
								>
									{next.number}. {next.title} →
								</a>
							) : (
								<a class="next" href={routes.story.href({ story: story.slug })}>
									Back to the story
								</a>
							)}
						</nav>
						<CommentSection
							href={routes.chapterComments.index.href({
								story: story.slug,
								chapter: `${chapter.number}-${chapter.slug}`,
							})}
						/>
					</main>
					<ParagraphComments
						href={routes.chapterComments.index.href({
							story: story.slug,
							chapter: `${chapter.number}-${chapter.slug}`,
						})}
					/>
					<button type="button" class="share-quote" hidden>
						Share quote
					</button>
					<a class="resume" href="#top" hidden>
						Continue where you left off
					</a>
					<div class="chapter-bar">
						<div>
							<nav class="scenes" aria-label="Scenes">
								{scenes.map((scene, index) => (
									<a
										href={`#scene-${index + 1}`}
										aria-label={`Scene ${index + 1}`}
										style={`flex-grow: ${Math.max(scene.words, 1)}; --scene: --scene-${index + 1}`}
									>
										<span class="fill"></span>
									</a>
								))}
							</nav>
							<ChapterList model={model} />
							<span class="where" data-words={chapter.word_count}>
								Chapter {chapter.number}
								<span class="left"> · {readingTime(chapter.word_count)}</span>
							</span>
							<ReaderSettings />
						</div>
					</div>
				</div>
			</StoryShell>
		);
	};
}
