/**
 * A small console for the echo socket: it opens `new WebSocket(src)` once hydrated, lists
 * what the server says, and sends what is typed. Before hydration, or when the socket
 * cannot open, it says so and the field stays disabled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent } from "remix/component";

import { hstack, vstack } from "@sdxc/u/layout";
import { m, pis } from "@sdxc/u/size";
import { Button } from "@sdxc/ui/button";
import { Input } from "@sdxc/ui/input";
import { Text } from "@sdxc/ui/text";
import { clientEntry, on } from "remix/component";

/**
 * Props the server serializes for hydration, which is why they are a `type`:
 * `SerializableProps` rejects an interface.
 */
export type EchoConsoleProps = {
	/** The socket's path, such as `/socket/echo`. */
	src: string;
};

/** Where the socket stands, which the line above the log says. */
type EchoState = "connecting" | "open" | "closed";

/** What the line above the log says for each state. */
const STATE_LABELS: Record<EchoState, string> = {
	connecting: "Connecting…",
	open: "Connected",
	closed: "Not connected",
};

/** Renders the state, the messages so far and the field that sends one. */
export const EchoConsole: EntryComponent<EchoConsoleProps> = clientEntry(
	"~/resources/components/echo-console#EchoConsole",
	function EchoConsole(handle) {
		let state: EchoState = "connecting";
		let log: string[] = [];
		let socket: WebSocket | undefined;

		handle.queueTask(() => {
			if (handle.signal.aborted) return;
			let opened = new WebSocket(handle.props.src);
			socket = opened;
			opened.addEventListener("open", () => {
				state = "open";
				void handle.update();
			});
			opened.addEventListener("message", (event) => {
				log = [...log, `← ${String(event.data)}`];
				void handle.update();
			});
			opened.addEventListener("close", () => {
				state = "closed";
				void handle.update();
			});
			handle.signal.addEventListener("abort", () => opened.close());
		});

		return () => (
			<div mix={vstack({ gap: 2, align: "stretch" })}>
				<Text>
					<span data-slot="echo-state" data-state={state}>
						{STATE_LABELS[state]}
					</span>
				</Text>
				<ul data-slot="echo-log" mix={[vstack({ gap: 1, align: "stretch" }), m(0), pis(5)]}>
					{log.map((line) => (
						<li>{line}</li>
					))}
				</ul>
				<form
					mix={[
						hstack({ gap: 2, align: "center" }),
						on("submit", (event) => {
							event.preventDefault();
							let field = event.currentTarget.elements.namedItem("message");
							if (!(field instanceof HTMLInputElement) || field.value === "") return;
							socket?.send(field.value);
							log = [...log, `→ ${field.value}`];
							field.value = "";
							void handle.update();
						}),
					]}
				>
					<Input
						name="message"
						aria-label="Message"
						autoComplete="off"
						disabled={state !== "open"}
					/>
					<Button type="submit" size="sm" disabled={state !== "open"}>
						Send
					</Button>
				</form>
			</div>
		);
	},
);
