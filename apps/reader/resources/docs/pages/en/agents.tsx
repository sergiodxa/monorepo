/**
 * Connecting an assistant over the Model Context Protocol: signing in from it,
 * what each permission allows, disconnecting it, and the token a client without a sign-in takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TableOfContents } from "@sdxc/ui";
import type { Handle } from "remix/component";

import { Callout } from "@sdxc/ui";
import { Steps, UiLabel, UiPath } from "@sdxc/ui/docs";

import type { DocBody } from "~/resources/docs/blocks";

import { AgentsScene } from "~/resources/components/marketing/scenes";
import { FactTable, Faq, H2, Scene } from "~/resources/docs/blocks";

/** The rail's headings, in page order. */
export const TOC: TableOfContents.Item[] = [
	{ id: "what", text: "What an assistant can do", level: 2 },
	{ id: "connect", text: "Connect one", level: 2 },
	{ id: "permissions", text: "What you can allow", level: 2 },
	{ id: "disconnect", text: "Disconnect it", level: 2 },
	{ id: "token", text: "Use a token instead", level: 2 },
	{ id: "questions", text: "Questions", level: 2 },
];

/** The agents guide's body. */
export default function Agents(handle: Handle<DocBody.Props>) {
	return () => {
		let { figures, t } = handle.props;
		return (
			<>
				<H2 id="what">What an assistant can do</H2>
				<p>
					Reader answers the Model Context Protocol (MCP), so an assistant can read your feeds
					without you opening Reader. With {figures.toolCount} tools it can list what you follow,
					read your queue and search it, and, if you allow it, mark posts read, save them, and
					follow or unfollow a feed.
				</p>
				<Scene caption="An assistant asked what is new, answering from your queue.">
					<AgentsScene t={t} />
				</Scene>

				<H2 id="connect">Connect one</H2>
				<Steps>
					<Steps.Item>
						<Steps.Title>Add Reader to your assistant</Steps.Title>
						<p>
							In Claude, ChatGPT or another assistant, add a connector or remote MCP server with the
							address <UiLabel>Settings</UiLabel> shows under <UiLabel>Agents</UiLabel>, ending in{" "}
							<code>/mcp</code>.
						</p>
					</Steps.Item>
					<Steps.Item>
						<Steps.Title>Sign in</Steps.Title>
						<p>The assistant opens a sign-in page. Use the account you read with.</p>
					</Steps.Item>
					<Steps.Item>
						<Steps.Title>Choose what it may do</Steps.Title>
						<p>
							Review what it asks for, take away anything you do not want it to do, and approve.
						</p>
					</Steps.Item>
					<Steps.Item>
						<Steps.Title>Ask</Steps.Title>
						<p>Ask your assistant what is new. It reads your queue rather than a browser.</p>
					</Steps.Item>
				</Steps>

				<H2 id="permissions">What you can allow</H2>
				<FactTable
					caption="Changing something includes reading it."
					head={["Permission", "What the assistant can do"]}
					rows={[
						[<code>posts:read</code>, "Read your queue, search it, and read the posts you saved"],
						[<code>posts:write</code>, "Mark posts read or unread, and save them"],
						[<code>feeds:read</code>, "List the feeds you follow and how many posts wait in each"],
						[<code>feeds:write</code>, "Follow new feeds"],
						[<code>feeds:delete</code>, "Unfollow feeds, which takes their unsaved posts away"],
					]}
				/>

				<H2 id="disconnect">Disconnect it</H2>
				<p>
					Open your account at <a href="https://auth.sergiodxa.com">auth.sergiodxa.com</a>, then{" "}
					<UiLabel>Authorized apps</UiLabel>, and revoke the assistant. It loses access within 15
					minutes.
				</p>

				<H2 id="token">Use a token instead</H2>
				<p>
					A script, or a client that cannot open a sign-in page, takes a token. In{" "}
					<UiPath>
						<UiLabel>Settings</UiLabel>
						<UiLabel>Agents</UiLabel>
					</UiPath>
					, fill in <UiLabel>What is this for?</UiLabel>, choose <UiLabel>Read only</UiLabel> or{" "}
					<UiLabel>Read and write</UiLabel>, and press <UiLabel>Mint a token</UiLabel>. Copy it
					before leaving the page, since it is shown once, and give it to the client as a bearer
					token.
				</p>
				<p>
					Settings lists every token with when it was last used and when it expires. Press{" "}
					<UiLabel>Revoke</UiLabel> and it stops answering from the next call.
				</p>
				<Callout kind="tip">
					<Callout.Title>Tip</Callout.Title>
					<p>
						Choose Read only unless the client needs to act. A read token can never mark, save,
						follow or unfollow anything.
					</p>
				</Callout>

				<H2 id="questions">Questions</H2>
				<Faq
					items={[
						{
							question: "Which clients work?",
							answer: (
								<p>
									Any client that speaks the Model Context Protocol over HTTP, whether it signs you
									in or lets you set a bearer token.
								</p>
							),
						},
						{
							question: "Is there a limit?",
							answer: (
								<p>
									Each assistant you connect and each token has {figures.agentCalls} calls a day,
									and says so when they are spent. You can hold {figures.tokenLimit} tokens, and
									each lasts {figures.tokenDays} days.
								</p>
							),
						},
					]}
				/>

				<H2 id="disconnect">Disconnect it</H2>
				<p>
					Open your account at <a href="https://auth.sergiodxa.com">auth.sergiodxa.com</a>, then{" "}
					<UiLabel>Authorized apps</UiLabel>, and revoke the assistant. It loses access within 15
					minutes.
				</p>

				<H2 id="token">Use a token instead</H2>
				<p>
					A script, or a client that cannot open a sign-in page, takes a token. In{" "}
					<UiPath>
						<UiLabel>Settings</UiLabel>
						<UiLabel>Agents</UiLabel>
					</UiPath>
					, fill in <UiLabel>What is this for?</UiLabel>, choose <UiLabel>Read only</UiLabel> or{" "}
					<UiLabel>Read and write</UiLabel>, and press <UiLabel>Mint a token</UiLabel>. Copy it
					before leaving the page, since it is shown once, and give it to the client as a bearer
					token.
				</p>
				<p>
					Settings lists every token with when it was last used and when it expires. Press{" "}
					<UiLabel>Revoke</UiLabel> and it stops answering from the next call.
				</p>
				<Callout kind="tip">
					<Callout.Title>Tip</Callout.Title>
					<p>
						Choose Read only unless the client needs to act. A read token can never mark, save,
						follow or unfollow anything.
					</p>
				</Callout>

				<H2 id="questions">Questions</H2>
				<Faq
					items={[
						{
							question: "Which clients work?",
							answer: (
								<p>
									Any client that lets you set a bearer token in its configuration. A client that
									can only sign in through an authorization flow has nothing to sign in against
									here.
								</p>
							),
						},
						{
							question: "Is there a limit?",
							answer: (
								<p>
									You can hold {figures.tokenLimit} tokens. Each lasts {figures.tokenDays} days and
									has {figures.agentCalls} calls a day, and says so when they are spent.
								</p>
							),
						},
					]}
				/>
			</>
		);
	};
}
