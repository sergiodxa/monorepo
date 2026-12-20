/**
 * Draws readers' comments into a cached chapter page around the threads the page frames: each
 * paragraph's button and count in the margin, the paragraph a touch reader chose, and what every
 * comment form does across the frames' reloads: Cancel, Clear, Cmd/Ctrl+Enter and its counter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Gives up on an edit or a reply: the form's text goes back to how it started and the edit or
 * reply folds away, its toggle keeping the focus.
 */
function cancelForm(cancel) {
	let action = cancel.closest("details");
	if (action === null) return;
	action.open = false;
	action.querySelector("summary")?.focus();
}

/** Answers every Cancel and Clear, in whichever thread or frame they sit. */
function formButtons() {
	document.addEventListener("click", (event) => {
		let target = event.target instanceof Element ? event.target : null;
		let cancel = target?.closest("[data-cancel]");
		let clear = target?.closest("[data-clear]");
		if (cancel) cancelForm(cancel);
		if (clear) setTimeout(() => clear.closest("form")?.querySelector("textarea")?.focus());
	});
}

/** How close to the limit the counter appears, so it shows only when it can change what someone writes. */
const COUNTER_FROM = 200;

/** Shows how many characters the box beside `counter` has left, once few remain. */
function count(textarea) {
	let counter = textarea.closest("form")?.querySelector(".comment-counter");
	if (!counter) return;
	let left = Number(counter.dataset.max) - textarea.value.length;
	counter.hidden = left > COUNTER_FROM;
	counter.textContent = left === 1 ? "1 character left" : `${left} characters left`;
	counter.classList.toggle("low", left <= 20);
}

/**
 * Sends a comment with Cmd+Enter or Ctrl+Enter from its box, through the same submit a click
 * makes; Esc gives up an edit or reply; and each box's counter stays current as the reader types
 * and when the form resets.
 */
function keyboard() {
	document.addEventListener("keydown", (event) => {
		let target = event.target;
		if (!(target instanceof HTMLTextAreaElement) || target.name !== "body") return;
		if (event.key === "Escape" && target.closest(".comment-action, .comment-reply")) {
			event.preventDefault();
			target.form?.reset();
			cancelForm(target);
			return;
		}
		if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
		event.preventDefault();
		target.form?.requestSubmit();
	});
	document.addEventListener("reset", (event) => {
		let form = event.target instanceof HTMLFormElement ? event.target : null;
		let box = form?.querySelector('textarea[name="body"]');
		if (box) setTimeout(() => count(box));
	});
	document.addEventListener("input", (event) => {
		if (event.target instanceof HTMLTextAreaElement && event.target.name === "body")
			count(event.target);
	});
}

/** The paragraphs a reader can comment on: every anchored block but the scene breaks. */
function commentableBlocks(body) {
	return [...body.querySelectorAll("[id^='p-']")].filter(
		(block) =>
			!block.classList.contains("scene-break") &&
			block.parentElement?.closest("[id^='p-']") == null,
	);
}

/** The label a paragraph's button reads out, by how many comments it has. */
function buttonLabel(count) {
	if (count === 0) return "Comment on this paragraph";
	return count === 1 ? "1 comment on this paragraph" : `${count} comments on this paragraph`;
}

/**
 * Gives every paragraph a "Comment" button in its margin that opens the paragraph's thread in
 * the dialog through its Command Invoker attributes, and draws each paragraph's count from the
 * cached counts, which also tells the dialog whether to open straight on the form.
 */
function paragraphButtons() {
	let body = document.querySelector(".chapter-body[data-comment-counts]");
	let dialog = body && document.getElementById(body.dataset.commentDialog ?? "");
	if (!body || !(dialog instanceof HTMLDialogElement)) return;

	let buttons = new Map();
	for (let block of commentableBlocks(body)) {
		let button = document.createElement("button");
		button.type = "button";
		button.className = "block-comments";
		button.dataset.block = block.id;
		button.setAttribute("commandfor", dialog.id);
		button.setAttribute("command", "show-modal");
		button.setAttribute("aria-label", buttonLabel(0));
		block.dataset.commentable = "";
		block.append(button);
		buttons.set(block.id, button);
	}

	fetch(body.dataset.commentCounts, { headers: { accept: "application/json" } })
		.then((response) => (response.ok ? response.json() : { counts: {} }))
		.then(({ counts }) => {
			for (let [anchor, count] of Object.entries(counts ?? {})) {
				let button = buttons.get(anchor);
				if (!button || typeof count !== "number" || count < 1) continue;
				button.dataset.count = String(count);
				button.setAttribute("aria-label", buttonLabel(count));
			}
		})
		.catch(() => {});
}

/**
 * Marks one paragraph at a time as chosen, which shows its comment button where hover is
 * unavailable, as on a phone: the paragraph a reader selects text in, or the one they tap. On a
 * touch screen the mark stays until another paragraph is tapped, since a tap also empties the
 * selection; a tap on a link or button leaves it as it was.
 */
function markSelectedBlock() {
	let marked = null;
	let timer = 0;
	let touch = matchMedia("(hover: none)").matches;
	let mark = (block) => {
		if (block === marked) return;
		marked?.removeAttribute("data-selected");
		block?.setAttribute("data-selected", "");
		marked = block;
	};
	document.addEventListener("selectionchange", () => {
		clearTimeout(timer);
		timer = setTimeout(() => {
			let selection = document.getSelection();
			let node = selection && !selection.isCollapsed ? selection.anchorNode : null;
			let element = node?.nodeType === Node.TEXT_NODE ? node.parentElement : node;
			let block = element?.closest?.("[data-commentable]") ?? null;
			if (block !== null || !touch) mark(block);
		}, 150);
	});
	if (!touch) return;
	document.addEventListener("click", (event) => {
		let target = event.target instanceof Element ? event.target : null;
		if (target === null || target.closest("a, button, summary, input, textarea")) return;
		let block = target.closest("[data-commentable]");
		if (block) mark(block);
	});
}

formButtons();
keyboard();
paragraphButtons();
markSelectedBlock();
