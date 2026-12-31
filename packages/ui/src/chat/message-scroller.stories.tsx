/**
 * A chat window that follows its newest message: before anything is said, and in the middle of a
 * conversation, where scrolling up shows the control that returns to the end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { ArrowDownIcon, ArrowUpIcon, MessageSquareDashedIcon, RotateCwIcon } from "@sdxc/icons";
import { bg, border, borderEdge } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { center, grow, hidden, hstack, vstack } from "@sdxc/u/layout";
import { clip } from "@sdxc/u/overflow";
import { bs, is, m, maxIs, minBs, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text, textAlign, weight } from "@sdxc/u/typography";

import { scrollFade } from "../animations/index.js";
import { Button } from "../components/button.js";
import { HeadingScope } from "../components/heading-scope.js";
import { Heading } from "../components/heading.js";
import { Input } from "../components/input.js";
import { Text } from "../components/text.js";

import { ScrollFollowModel } from "./behaviors/scroll-follow-model.js";
import { Bubble } from "./bubble.js";
import { MessageScroller } from "./message-scroller.js";
import { messageFollow } from "./mixins/message-follow.js";

/** One question and its answer. */
interface Exchange {
	ask: string;
	answer: string;
}

/** One message in the window. */
interface Turn {
	id: string;
	from: "reader" | "assistant";
	body: string;
}

/** The conversation the send button walks through, one exchange per press. */
const SCRIPT: Exchange[] = [
	{
		ask: "I'm building a chat and the scroll keeps jumping every time a reply streams in.",
		answer:
			"Wrap the log in MessageScroller and pair its viewport with messageFollow. The viewport pins to the live edge as words arrive, so the newest text lands in place rather than shoving the thread around it.",
	},
	{
		ask: "What happens when someone scrolls up to read something earlier?",
		answer:
			"Following backs off the moment the reader leaves the live edge, and the jump control appears in its place. Pressing it returns to the newest turn and hands following back to the model.",
	},
	{
		ask: "And while a reply is still arriving?",
		answer:
			"The log keeps writing and the viewport keeps still, so the reader chooses when to catch up.",
	},
];

/** How often a streamed answer gains its next word, in milliseconds. */
const WORD_INTERVAL_MS = 45;

/** The first `count` exchanges as finished turns. */
function turnsOf(count: number): Turn[] {
	return SCRIPT.slice(0, count).flatMap((exchange, index): Turn[] => [
		{ id: `ask-${index + 1}`, from: "reader", body: exchange.ask },
		{ id: `answer-${index + 1}`, from: "assistant", body: exchange.answer },
	]);
}

/** A chat window opening after `asked` exchanges; each press on Send streams the next one. */
export const ChatWindow = clientEntry(
	import.meta.url,
	function ChatWindow(handle: Handle<{ asked: number }>) {
		let model = new ScrollFollowModel({ pinned: true });
		let sent = handle.props.asked;
		let turns = turnsOf(sent);
		let streaming = false;
		let timer: ReturnType<typeof setInterval> | undefined;

		handle.signal.addEventListener("abort", () => clearInterval(timer));

		/** Plays the next exchange: the question lands at once, the answer a word at a time. */
		function send() {
			let exchange = SCRIPT[sent];
			if (!exchange || streaming) return;

			sent += 1;
			let answerId = `answer-${sent}`;
			turns = [
				...turns,
				{ id: `ask-${sent}`, from: "reader", body: exchange.ask },
				{ id: answerId, from: "assistant", body: "" },
			];
			streaming = true;
			void handle.update();
			model.scrollToEnd();

			let words = exchange.answer.split(" ");
			let written = 0;
			timer = setInterval(() => {
				written += 1;
				turns = [
					...turns.slice(0, -1),
					{ id: answerId, from: "assistant", body: words.slice(0, written).join(" ") },
				];
				if (written >= words.length) {
					clearInterval(timer);
					streaming = false;
				}
				void handle.update();
			}, WORD_INTERVAL_MS);
		}

		/** Empties the window, so the conversation can be played from its start. */
		function reset() {
			clearInterval(timer);
			turns = [];
			sent = 0;
			streaming = false;
			void handle.update();
		}

		return () => {
			let next = SCRIPT[sent];

			return (
				<div
					mix={[
						vstack({ gap: 0, align: "stretch" }),
						maxIs("26rem"),
						rounded("lg"),
						border({ color: "neutral", width: 1 }),
						bg(),
						clip(),
					]}
				>
					<header
						mix={[
							hstack({ gap: 3, align: "start", justify: "between" }),
							p(4),
							borderEdge("block-end", { width: 1, style: "solid", color: "neutral" }),
						]}
					>
						<div mix={[vstack({ gap: 1, align: "start" })]}>
							<HeadingScope>
								<Heading mix={[m(0), text("base"), weight("semibold")]}>New chat</Heading>
							</HeadingScope>
							<Text mix={[text("sm")]}>How can I help you today?</Text>
						</div>
						<Button
							variant="ghost"
							size="sm"
							aria-label="Start over"
							mix={[on<HTMLButtonElement, "click">("click", reset)]}
						>
							<RotateCwIcon />
						</Button>
					</header>

					<MessageScroller
						style={{ border: "none", borderRadius: "0" }}
						mix={[bs("18rem"), grow()]}
					>
						<MessageScroller.Viewport mix={[messageFollow(model), scrollFade({ axis: "block" })]}>
							<MessageScroller.Content
								aria-busy={streaming || undefined}
								mix={[vstack({ gap: 0, align: "stretch" }), minBs("100%")]}
							>
								{turns.length === 0 ? (
									<div mix={[vstack({ gap: 2, align: "center", justify: "center" }), grow(), p(6)]}>
										<div mix={[center(), is(10), bs(10), rounded("full"), bg("neutral.tint")]}>
											<MessageSquareDashedIcon />
										</div>
										<p mix={[m(0), text("sm"), weight("semibold")]}>Nothing here yet</p>
										<Text mix={[text("sm"), textAlign("center")]}>
											Press send to start the conversation and watch the reply arrive.
										</Text>
									</div>
								) : (
									turns.map((turn) => (
										<MessageScroller.Item
											key={turn.id}
											messageId={turn.id}
											scrollAnchor
											mix={[p(3)]}
										>
											<Bubble
												variant={turn.from === "reader" ? "muted" : "ghost"}
												align={turn.from === "reader" ? "end" : "start"}
											>
												<Bubble.Content mix={[text("sm")]}>{turn.body}</Bubble.Content>
											</Bubble>
										</MessageScroller.Item>
									))
								)}
							</MessageScroller.Content>
						</MessageScroller.Viewport>

						<MessageScroller.Button
							aria-label="Jump to latest"
							hidden={false}
							data-scroll-jump
							mix={[when("&:not([data-visible])", hidden())]}
						>
							<ArrowDownIcon />
						</MessageScroller.Button>
					</MessageScroller>

					<div
						mix={[
							hstack({ gap: 2, align: "center" }),
							p(3),
							borderEdge("block-start", { width: 1, style: "solid", color: "neutral" }),
						]}
					>
						<Input
							aria-label="Message"
							value={next?.ask ?? "That is everything, thanks."}
							readOnly
							mix={[grow(), rounded("full"), text("sm")]}
						/>
						<Button
							type="button"
							aria-label="Send"
							size="sm"
							disabled={next === undefined || streaming}
							mix={[on<HTMLButtonElement, "click">("click", send)]}
						>
							<ArrowUpIcon />
						</Button>
					</div>
				</div>
			);
		};
	},
);

export default {
	conversation: () => <ChatWindow asked={2} />,
	nothingSaid: () => <ChatWindow asked={0} />,
} satisfies Stories;
