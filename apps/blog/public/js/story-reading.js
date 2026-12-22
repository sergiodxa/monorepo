/**
 * Writes the reader's stored story settings onto `<html>` before the page paints, so a chapter
 * opens already set as they chose it. It also keeps the reader's place and progress, fills the
 * reading bar where CSS cannot and places character cards. It loads as a blocking script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Every setting with the values it accepts; anything else stored is ignored. */
const SETTINGS = {
	size: ["s", "m", "l", "xl"],
	spacing: ["tight", "normal", "loose"],
	face: ["book", "legible"],
	speakers: ["off", "colors", "names", "both"],
	letters: ["hand", "plain"],
	papers: ["print", "plain"],
};

/**
 * The version of the stored settings. In version 2 "names" meant names with colors, which is now
 * "both"; versions before it saved the old speaker default with every visit, so their speaker
 * choice reads as unset.
 */
const SETTINGS_VERSION = 3;

/**
 * Copies each valid stored choice onto `<html>`, starting from speakers named and
 * colored, the default;
 * unreadable storage leaves the defaults.
 */
function applyStoredSettings() {
	document.documentElement.dataset.speakers = "both";
	let stored = {};
	try {
		stored = JSON.parse(localStorage.getItem("stories:reading") ?? "{}") ?? {};
	} catch {
		return;
	}
	if (stored.version === 2 && stored.speakers === "names") stored.speakers = "both";
	else if (stored.version !== 2 && stored.version !== SETTINGS_VERSION) delete stored.speakers;
	for (let [setting, values] of Object.entries(SETTINGS)) {
		if (values.includes(stored[setting]))
			document.documentElement.dataset[setting] = stored[setting];
	}
}

/** Where on the window a scene counts as being read: 40% down, as the stylesheet measures it. */
const READING_LINE = 0.4;

/**
 * Fills each scene's segment of the reading bar from the scroll position, for browsers the
 * stylesheet's scroll-driven animations cannot reach; each segment is the share of its scene
 * that has passed the reading line.
 */
function fillReadingBar() {
	let scenes = [...document.querySelectorAll(".chapter .scene")];
	let fills = [...document.querySelectorAll(".chapter-bar .scenes .fill")];
	if (scenes.length === 0 || scenes.length !== fills.length) return;
	let queued = false;
	let paint = () => {
		queued = false;
		let line = innerHeight * READING_LINE;
		for (let [index, scene] of scenes.entries()) {
			let box = scene.getBoundingClientRect();
			let read = Math.min(1, Math.max(0, (line - box.top) / Math.max(box.height, 1)));
			fills[index].style.transform = `scaleX(${read})`;
		}
	};
	let schedule = () => {
		if (queued) return;
		queued = true;
		requestAnimationFrame(paint);
	};
	addEventListener("scroll", schedule, { passive: true });
	addEventListener("resize", schedule);
	paint();
}

/**
 * Brings the reader's chapter into view each time the chapter list opens, since a long part
 * would otherwise open scrolled to its first chapter.
 */
function centerCurrentChapter() {
	let panel = document.getElementById("chapter-list");
	if (panel === null) return;
	panel.addEventListener("toggle", (event) => {
		if (event.newState !== "open") return;
		panel.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "center" });
	});
}

/** The `localStorage` key the chapters each story's reader finished are kept under. */
const PROGRESS_KEY = "stories:progress";

/** The chapter numbers finished in each story, by slug; unreadable storage reads as none. */
function readProgress() {
	try {
		let parsed = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? "{}");
		return parsed !== null && typeof parsed === "object" ? parsed : {};
	} catch {
		return {};
	}
}

/**
 * Tells the blog a chapter was read to its end, once per browser, for the anonymous read count;
 * the beacon outlives a reader moving straight on to the next chapter.
 */
function countRead(story, number) {
	navigator.sendBeacon?.(`/stories/${encodeURIComponent(story)}/${number}/read`);
}

/**
 * Marks every chapter link inside a `[data-story]` list: `read` when the reader finished it
 * here, `new` when unread and released after the newest chapter they finished, so a backlog
 * released at once is never new. Marking runs in the browser, so cached pages stay personal.
 */
function markChapters() {
	let progress = readProgress();
	for (let list of document.querySelectorAll("[data-story]")) {
		let read = new Set(progress[list.dataset.story] ?? []);
		let links = [...list.querySelectorAll("a[data-chapter]")];
		let released = (link) => Date.parse(link.dataset.published ?? "") || 0;
		let caughtUp = Math.max(
			0,
			...links.filter((link) => read.has(Number(link.dataset.chapter))).map(released),
		);
		for (let link of links) {
			if (read.has(Number(link.dataset.chapter))) link.dataset.state = "read";
			else if (caughtUp > 0 && released(link) > caughtUp) link.dataset.state = "new";
			else delete link.dataset.state;
		}
	}
}

/** Counts a chapter as read once the reader reaches the links at its end. */
function trackReading() {
	let end = document.querySelector("[data-read]");
	if (end === null || !("IntersectionObserver" in window)) return;
	let observer = new IntersectionObserver((entries) => {
		if (!entries.some((entry) => entry.isIntersecting)) return;
		observer.disconnect();
		let progress = readProgress();
		let story = end.dataset.story;
		let read = new Set(progress[story] ?? []);
		let number = Number(end.dataset.read);
		if (!read.has(number)) countRead(story, number);
		read.add(number);
		progress[story] = [...read].sort((a, b) => a - b);
		try {
			localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
		} catch {
			return;
		}
		markChapters();
	});
	observer.observe(end);
}

/** The reading speed the story pages quote times at, in words a minute. */
const WORDS_PER_MINUTE = 190;

/**
 * Counts down the minutes left in the chapter in the reading bar, from how much of the text has
 * passed the reading line; the page renders the whole chapter's time for readers without it.
 */
function showTimeLeft() {
	let where = document.querySelector(".chapter-bar .where[data-words]");
	let left = where?.querySelector(".left");
	let body = document.querySelector(".chapter-body");
	if (!where || !left || !body) return;
	let words = Number(where.dataset.words);
	let queued = false;
	let paint = () => {
		queued = false;
		let box = body.getBoundingClientRect();
		let read = Math.min(1, Math.max(0, (innerHeight * READING_LINE - box.top) / box.height));
		let minutes = Math.round((words * (1 - read)) / WORDS_PER_MINUTE);
		let hours = Math.floor(minutes / 60);
		let time = hours > 0 ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
		let label = ` · ${time} left`;
		if (minutes < 1) label = " · under a minute left";
		if (read >= 0.99) label = "";
		left.textContent = label;
	};
	addEventListener(
		"scroll",
		() => {
			if (queued) return;
			queued = true;
			requestAnimationFrame(paint);
		},
		{ passive: true },
	);
	paint();
}

/** Where each story was left: the chapter's path, the paragraph at the top and its title. */
const PLACE_KEY = "stories:place";

/** The stored places by story slug; unreadable storage reads as none. */
function readPlaces() {
	try {
		return JSON.parse(localStorage.getItem(PLACE_KEY) ?? "{}") ?? {};
	} catch {
		return {};
	}
}

/**
 * Saves a story's place; storage refused, as in private browsing, keeps it for this page only.
 *
 * @returns Whether the place was stored.
 */
function storePlace(story, place) {
	let places = readPlaces();
	places[story] = place;
	try {
		localStorage.setItem(PLACE_KEY, JSON.stringify(places));
		return true;
	} catch {
		return false;
	}
}

/**
 * Remembers the paragraph at the top of the window as the reader scrolls, and the next chapter
 * once they reach the end, so the story page can send them back to it. Opening the chapter they
 * left mid-way offers a link back to that paragraph.
 */
function keepPlace() {
	let end = document.querySelector(".chapter-nav[data-read]");
	if (end === null) return;
	let story = end.dataset.story;
	let here = {
		path: location.pathname,
		number: Number(end.dataset.read),
		title: document.querySelector(".chapter-head h1")?.textContent ?? "",
	};
	let next = end.querySelector("a[rel=next]");
	let blocks = [...document.querySelectorAll(".chapter-body [id^='p-']")];
	offerResume(readPlaces()[story], here.path);

	let save = () => {
		let place = { ...here, block: null };
		if (end.getBoundingClientRect().top < innerHeight) {
			if (next === null) return;
			place = {
				path: new URL(next.href).pathname,
				number: Number(next.dataset.number),
				title: next.dataset.title ?? "",
				block: null,
			};
		} else {
			place.block = blocks.find((block) => block.getBoundingClientRect().bottom > 0)?.id ?? null;
		}
		storePlace(story, place);
	};
	let timer = 0;
	addEventListener(
		"scroll",
		() => {
			clearTimeout(timer);
			timer = setTimeout(save, 400);
		},
		{ passive: true },
	);
}

/**
 * Shows the link back to the paragraph a reader left this chapter at, when they open it at the
 * top and that paragraph is further down; it goes away once they follow it or start scrolling.
 */
function offerResume(place, path) {
	let link = document.querySelector("a.resume");
	if (!link || !place?.block || place.path !== path || location.hash !== "") return;
	let target = document.getElementById(place.block);
	if (target === null || target.getBoundingClientRect().top < innerHeight) return;
	link.href = `#${place.block}`;
	link.hidden = false;
	let hide = () => {
		link.hidden = true;
		removeEventListener("scroll", onScroll);
	};
	let onScroll = () => {
		if (scrollY > innerHeight) hide();
	};
	link.addEventListener("click", () => setTimeout(hide, 0), { once: true });
	addEventListener("scroll", onScroll, { passive: true });
}

/** Turns the story page's "Start reading" into "Continue reading" at the reader's place. */
function offerContinue() {
	let go = document.querySelector(".story-go");
	let story = document.querySelector("[data-story]")?.dataset.story;
	let place = story ? readPlaces()[story] : undefined;
	if (!go || !place?.path) return;
	go.href = place.block ? `${place.path}#${place.block}` : place.path;
	let label = [...go.childNodes].find((node) => node.nodeType === 3 && node.textContent.trim());
	if (label) label.textContent = "Continue reading";
	let small = go.querySelector("small");
	if (small) small.textContent = `Chapter ${place.number}: ${place.title}`;
}

/**
 * Opens the part of the story page's chapter list that holds the reader's place, and closes the
 * others, so a returning reader sees where they are; a new reader keeps the first part open.
 */
function openReadersPart() {
	let list = document.querySelector(".story-toc[data-story]");
	let place = list ? readPlaces()[list.dataset.story] : undefined;
	if (!list || !place?.number) return;
	let current = list.querySelector(`a[data-chapter="${Number(place.number)}"]`)?.closest("details");
	if (!current) return;
	for (let part of list.querySelectorAll("details")) part.open = part === current;
}

/** The words a text fragment keeps from each end of a long quote, which keeps links short. */
const FRAGMENT_WORDS = 4;

/** Text in a text fragment's encoding, which reserves `-`, `,` and `&` as well. */
function fragmentText(text) {
	return encodeURIComponent(text).replace(/-/g, "%2D").replace(/,/g, "%2C");
}

/**
 * The text fragment that scrolls a reader to the quote and highlights it: the whole quote when
 * short, or its first and last words, which browsers expand to the run between them.
 */
function textFragment(text) {
	let words = text.split(" ");
	if (words.length <= FRAGMENT_WORDS * 2) return `:~:text=${fragmentText(text)}`;
	let start = words.slice(0, FRAGMENT_WORDS).join(" ");
	let end = words.slice(-FRAGMENT_WORDS).join(" ");
	return `:~:text=${fragmentText(start)},${fragmentText(end)}`;
}

/**
 * The anchor of the block a selected node sits in: the paragraph, letter or notice with an id,
 * or for a block's later paragraphs, the first one before them that has it.
 */
function blockOf(node) {
	let element = node instanceof Element ? node : node.parentElement;
	let block = element?.closest(".chapter-body .scene > *, .chapter-body > *");
	while (block && !block.id) block = block.previousElementSibling;
	return block?.id.startsWith("p-") ? block : null;
}

/**
 * Offers a "Share quote" button while the reader has words of one paragraph selected. The link
 * names the paragraph and the words, which the server finds there before it draws a card.
 */
function shareQuotes() {
	let button = document.querySelector("button.share-quote");
	if (!button) return;
	let quote = null;
	let refresh = () => {
		let selection = getSelection();
		let text = selection?.toString().replace(/\s+/g, " ").trim() ?? "";
		let block = selection && selection.rangeCount > 0 ? blockOf(selection.anchorNode) : null;
		let sameBlock = block && blockOf(selection.focusNode) === block;
		quote = sameBlock && text.length >= 12 && text.length <= 280 ? { id: block.id, text } : null;
		button.hidden = quote === null;
		button.textContent = "Share quote";
	};
	let timer = 0;
	document.addEventListener("selectionchange", () => {
		clearTimeout(timer);
		timer = setTimeout(refresh, 250);
	});
	button.addEventListener("click", async () => {
		if (quote === null) return;
		let search = new URLSearchParams({ quote: quote.id, text: quote.text });
		let url = `${location.origin}${location.pathname}?${search}#${quote.id}${textFragment(quote.text)}`;
		if (navigator.share) {
			await navigator
				.share({ title: document.title, text: `\u201C${quote.text}\u201D`, url })
				.catch(() => {});
			return;
		}
		await navigator.clipboard?.writeText(url);
		button.textContent = "Link copied";
	});
}

/**
 * Scrolls to the paragraph a quote link names in browsers that leave the text fragment in the
 * address, which they then read as part of the id.
 */
function followQuoteLink() {
	let [id, directive] = location.hash.slice(1).split(":~:");
	if (directive === undefined || !id) return;
	document.getElementById(id)?.scrollIntoView({ block: "center" });
}

/** The gap between a speaker's name and their card, and the card's margin from the window. */
const CARD_GAP = 8;

/** Puts an open card just under what opened it, or above when the window has no room below. */
function placeCard(card, anchor) {
	let box = card.getBoundingClientRect();
	let below = anchor.bottom + CARD_GAP;
	let top =
		below + box.height <= innerHeight - CARD_GAP
			? below
			: Math.max(CARD_GAP, anchor.top - CARD_GAP - box.height);
	let left = Math.min(Math.max(CARD_GAP * 2, anchor.left), innerWidth - box.width - CARD_GAP * 2);
	card.style.inset = `${top}px auto auto ${left}px`;
	card.style.margin = "0";
}

/** How far the page scrolls under an open card before the card closes. */
const CARD_SCROLL_CLOSE = 24;

/**
 * Closes an open character card once the page scrolls past a small threshold, since the card
 * stays fixed in the window and would otherwise cover the text the reader scrolls to.
 */
function closeCardsOnScroll() {
	let openedAt = null;
	document.addEventListener(
		"toggle",
		(event) => {
			if (!(event.target instanceof Element) || !event.target.matches(".who-card")) return;
			openedAt = event.newState === "open" ? scrollY : null;
		},
		true,
	);
	addEventListener(
		"scroll",
		() => {
			if (openedAt === null || Math.abs(scrollY - openedAt) < CARD_SCROLL_CLOSE) return;
			openedAt = null;
			document.querySelector(".who-card:popover-open")?.hidePopover();
		},
		{ passive: true },
	);
}

/**
 * Opens a character's card from their name, or from a tap on their colored words unless speech
 * colors are off or the reader is selecting text, and places it beside what was tapped. Without
 * this script a name still opens its card, centered.
 */
function placeCharacterCards() {
	document.addEventListener("click", (event) => {
		let target = event.target instanceof Element ? event.target : null;
		let name = target?.closest("button.who");
		if (name) {
			let card = document.getElementById(name.getAttribute("popovertarget") ?? "");
			if (card)
				requestAnimationFrame(
					() => card.matches(":popover-open") && placeCard(card, name.getBoundingClientRect()),
				);
			return;
		}
		let words = target?.closest(".chapter .say .q");
		if (!words || ["off", "names"].includes(document.documentElement.dataset.speakers)) return;
		if (getSelection()?.isCollapsed === false) return;
		let owner = words.closest(".say")?.querySelector("button.who");
		let card = owner && document.getElementById(owner.getAttribute("popovertarget") ?? "");
		if (!card || card.matches(":popover-open")) return;
		card.showPopover();
		placeCard(card, words.getBoundingClientRect());
	});
}

applyStoredSettings();
placeCharacterCards();
closeCardsOnScroll();
document.addEventListener(
	"DOMContentLoaded",
	() => {
		markChapters();
		trackReading();
		showTimeLeft();
		keepPlace();
		offerContinue();
		openReadersPart();
		shareQuotes();
		followQuoteLink();
	},
	{ once: true },
);
document.addEventListener("DOMContentLoaded", centerCurrentChapter, { once: true });

if (!(CSS.supports("animation-timeline: view()") && CSS.supports("timeline-scope: none"))) {
	document.addEventListener("DOMContentLoaded", fillReadingBar, { once: true });
}
