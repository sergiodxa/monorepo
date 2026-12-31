/**
 * The send control at rest, and turning into Stop while the reply above it streams in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { Keyboard } from "../components/keyboard.js";
import { Typeset } from "../components/typeset.js";

import { ComposerSubmit } from "./composer-submit.js";
import { Composer } from "./composer.js";
import { streamTarget } from "./mixins/stream-target.js";

/** The control's accessible names. */
const LABELS = { send: "Send message", stop: "Stop response" };

export default {
	readyToSend: () => (
		<Composer method="post" action="/chat" mix={[maxIs("34rem")]}>
			<Composer.Input name="prompt" aria-label="Message" placeholder="Ask anything" />
			<Composer.Toolbar>
				<Composer.Hint>
					<Keyboard>Enter</Keyboard> to send
				</Composer.Hint>
				<ComposerSubmit labels={LABELS} />
			</Composer.Toolbar>
		</Composer>
	),
	streamingReply: () => (
		<div mix={[vstack({ gap: 6, align: "stretch" }), maxIs("34rem")]}>
			<div
				id="streaming-reply"
				data-stream-pending=""
				mix={[css({ minBlockSize: "20rem" }), streamTarget()]}
			>
				<Typeset preset="chat">
					<h3>Plan</h3>
					<p>
						Start with the slow query, then cache what it returns. The join between orders and
						customers reads every row, because the customer column has no index of its own.
					</p>
					<ol>
						<li>
							Add an index on <code>orders.customer_id</code>.
						</li>
						<li>Read the totals from one grouped query, in place of one query per customer.</li>
						<li>
							Keep the result for a minute, since the page is opened far more than it changes.
						</li>
					</ol>
					<p>Measure after each step: the first one alone should bring the page under 100 ms.</p>
				</Typeset>
			</div>
			<Composer method="post" action="/chat">
				<Composer.Input name="prompt" aria-label="Message" placeholder="Ask a follow-up" />
				<Composer.Toolbar>
					<Composer.Hint>
						<Keyboard>Enter</Keyboard> to send
					</Composer.Hint>
					<ComposerSubmit labels={LABELS} stream="streaming-reply" />
				</Composer.Toolbar>
			</Composer>
		</div>
	),
} satisfies Stories;
