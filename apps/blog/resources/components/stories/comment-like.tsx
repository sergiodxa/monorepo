/**
 * The heart on a comment's heading line: a form that likes the comment or takes the like back.
 * It fills on the tap and sends in place, so an open reply or edit in the thread stays as it is,
 * and works as a plain `POST` where no script runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { HeartIcon } from "@sdxc/icons";
import { wrap } from "@sdxc/result";
import { clientEntry, on } from "remix/component";

/** The device's note of the comments liked on it, which the thread every reader shares can't tell. */
const LIKED_KEY = "story-comments:liked";

/** How many likes the note holds, the oldest giving way, so it never fills the site's storage. */
const LIKED_MAX = 1000;

/** Props of {@link CommentLike}, serialized into the thread for hydration. */
export type CommentLikeProps = {
	/** The comment's id. */
	comment: string;
	/** Where the form posts. */
	action: string;
	count: number;
	liked: boolean;
	/** Whether the thread was rendered for this reader, so `liked` is theirs. */
	personal: boolean;
};

/** A comment's likes as the heart shows them. */
interface Likes {
	count: number;
	liked: boolean;
}

/** The comments liked on this device; a browser refusing storage remembers none. */
function remembered(): Array<string> {
	try {
		let ids: unknown = JSON.parse(localStorage.getItem(LIKED_KEY) ?? "[]");
		return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
	} catch {
		return [];
	}
}

/** Notes on this device whether the reader likes `comment`. */
function remember(comment: string, liked: boolean): void {
	let ids = remembered().filter((id) => id !== comment);
	if (liked) ids.push(comment);
	void wrap(() => localStorage.setItem(LIKED_KEY, JSON.stringify(ids.slice(-LIKED_MAX))));
}

/** Sends one like, or takes it back, and answers the comment's likes as the server counts them. */
async function send(action: string, liked: boolean): Promise<Likes> {
	let body = new FormData();
	body.set("like", liked ? "give" : "remove");
	let response = await fetch(action, {
		method: "POST",
		body,
		headers: { accept: "application/json" },
	});
	if (!response.ok) throw new Error(`Like not saved: ${response.status}`);
	return (await response.json()) as Likes;
}

/** `likes` after the reader's own is added or removed. */
function toggled(likes: Likes, liked: boolean): Likes {
	if (likes.liked === liked) return likes;
	return { liked, count: Math.max(0, likes.count + (liked ? 1 : -1)) };
}

/**
 * The heart and its count. Taps while one is on its way settle on the last, and a failed send
 * puts the heart back as the server last had it.
 */
export const CommentLike = clientEntry(
	import.meta.url,
	function CommentLike(handle: Handle<CommentLikeProps>) {
		/** The likes this heart knows better than the thread it was rendered in, and which thread. */
		let known: (Likes & { over: string }) | null = null;
		let shown: Likes | null = null;
		let burst = false;
		let saving = false;

		/** Names the rendered state, so a thread that arrives with a newer one wins. */
		function rendered(): string {
			let { count, liked, personal } = handle.props;
			return `${personal}:${liked}:${count}`;
		}

		/** The likes as last settled with the server. */
		function settled(): Likes {
			if (known?.over === rendered()) return known;
			return { count: handle.props.count, liked: handle.props.liked };
		}

		/** Sends the heart as shown until the server has what the reader last tapped. */
		async function save(): Promise<void> {
			if (saving) return;
			saving = true;
			let { action, comment } = handle.props;
			try {
				let sent: boolean;
				let answer: Likes;
				do {
					sent = shown?.liked ?? settled().liked;
					answer = await send(action, sent);
					known = { ...answer, over: rendered() };
				} while (shown !== null && shown.liked !== sent);
				remember(comment, answer.liked);
			} catch {
				burst = false;
			}
			shown = null;
			saving = false;
			void handle.update();
		}

		/** Turns the heart over at once and sends it. */
		function tap(event: Event): void {
			event.preventDefault();
			let now = shown ?? settled();
			burst = !now.liked;
			shown = toggled(now, !now.liked);
			void handle.update();
			void save();
		}

		handle.queueTask(() => {
			let { comment, liked, count, personal } = handle.props;
			if (personal || liked || !remembered().includes(comment)) return;
			known = { liked: true, count: Math.max(1, count), over: rendered() };
			void handle.update();
		});

		return () => {
			let { count, liked } = shown ?? settled();
			let total = count === 1 ? "1 like" : `${count.toLocaleString("en")} likes`;
			return (
				<form
					method="post"
					action={handle.props.action}
					class="comment-like"
					mix={on<HTMLFormElement, "submit">("submit", tap)}
				>
					<input type="hidden" name="like" value={liked ? "remove" : "give"} />
					<button
						type="submit"
						aria-pressed={liked ? "true" : "false"}
						aria-label={count > 0 ? `Like, ${total}` : "Like"}
						data-burst={burst && liked ? "" : undefined}
					>
						<span class="comment-like-count">{count > 0 ? count.toLocaleString("en") : ""}</span>
						<span class="comment-like-heart">
							<HeartIcon size={18} />
						</span>
					</button>
				</form>
			);
		};
	},
);
