/**
 * Written content styled from its tags alone: an article in each rhythm, a chat reply, and a widget
 * that keeps its own look inside the text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { Button } from "./button.js";
import { Card } from "./card.js";
import { Typeset } from "./typeset.js";

/** An excerpt with every kind of block a renderer produces. */
function Article() {
	return () => (
		<>
			<h2>Every fallible call answers with a Result</h2>
			<p>
				A function that can fail returns a <code>Result</code> instead of throwing, so the failure
				is part of the signature and the caller decides what to do with it. See the{" "}
				<a href="/docs/result">result package</a> for the full surface.
			</p>
			<ul>
				<li>No exception escapes a package boundary.</li>
				<li>Every error case is named in the type.</li>
				<li>A caller that ignores the failure does not typecheck.</li>
			</ul>
			<blockquote>
				<p>The compiler is the only reviewer that reads every line.</p>
			</blockquote>
			<h3>Reading one</h3>
			<pre>
				<code>{"let user = await findUser(id);\nif (user.isErr) return notFound();"}</code>
			</pre>
			<table>
				<thead>
					<tr>
						<th>Method</th>
						<th>Returns</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td>
							<code>unwrap()</code>
						</td>
						<td>The value, or throws</td>
					</tr>
					<tr>
						<td>
							<code>unwrapOr(fallback)</code>
						</td>
						<td>The value, or the fallback</td>
					</tr>
				</tbody>
			</table>
		</>
	);
}

export default {
	reading: () => (
		<Typeset preset="reading" mix={[is("full"), maxIs("38rem")]}>
			<Article />
		</Typeset>
	),
	docs: () => (
		<Typeset preset="docs" mix={[is("full"), maxIs("38rem")]}>
			<Article />
		</Typeset>
	),
	chat: () => (
		<Typeset preset="chat" mix={[is("full"), maxIs("28rem")]}>
			<p>
				Your status page went down at 14:02 because the <code>api.acme.dev</code> check timed out
				three times in a row. Two things will stop it from paging you again:
			</p>
			<ul>
				<li>Raise the timeout to 10 seconds.</li>
				<li>Require two failed regions before an incident opens.</li>
			</ul>
			<p>Want me to apply both?</p>
		</Typeset>
	),
	optedOutWidget: () => (
		<Typeset mix={[is("full"), maxIs("28rem")]}>
			<p>
				Every check runs from three regions. Add your first one below and Acme starts watching it
				within a minute.
			</p>
			<div data-not-typeset>
				<Card>
					<Card.Header>
						<Card.Title>New check</Card.Title>
						<Card.Description>https://api.acme.dev/health, every 60 seconds</Card.Description>
					</Card.Header>
					<Card.Footer>
						<Button size="sm">Create check</Button>
					</Card.Footer>
				</Card>
			</div>
		</Typeset>
	),
} satisfies Stories;
