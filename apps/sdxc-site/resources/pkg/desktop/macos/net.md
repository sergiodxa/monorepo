---
title: Open TCP and UDP sockets
description: Speak protocols fetch and WebSockets cannot, such as Redis, SMTP or a printer's raw port, with TCP clients and servers and UDP ports read with for await.
section:
    title: macOS APIs
    order: 4.85
group:
    title: System and devices
    order: 3
order: 36
lastUpdated: 2026-12-07
outcomes:
    - "How to connect to a TCP server, with or without TLS, and read its replies with for await"
    - "How to run a TCP server and a UDP port that other apps or devices reach"
    - "How to stop a connect, a server or a port with an AbortSignal"
---

The `net` module opens TCP connections, TCP servers and UDP ports through Network.framework, for
protocols `fetch` and WebSockets cannot speak. A socket is an object you read with `for await` and
write with `write()`, and a `signal` cancels a pending call and closes what it opened. This guide
sends a note to a networked label printer and talks to a local Redis.

```bash
npm add @sdxc/desktop @sdxc/result
```

A sandboxed build already holds the network client and server entitlements, so `net` needs no
config declaration.

## Connect to a server

`net.connect({ host, port })` answers a socket once the connection is ready. `write()` sends text
or bytes, and iterating yields each chunk as it arrives. Leaving the loop keeps the connection
open, so a request/response protocol writes, reads, and writes again:

```typescript {% title="app/services/redis.ts" %}
import type { Socket } from "@sdxc/desktop/macos/net";

import * as net from "@sdxc/desktop/macos/net";
import { isFailure } from "@sdxc/result";

async function reply(socket: Socket): Promise<string> {
	let answer = "";
	for await (let chunk of socket) {
		answer += chunk;
		if (answer.endsWith("\r\n")) break;
	}
	return answer;
}

export async function counter(
	key: string,
	signal: AbortSignal,
): Promise<number | null> {
	let connected = await net.connect({
		host: "127.0.0.1",
		port: 6379,
		timeout: 2000,
		signal,
	});
	if (isFailure(connected)) return null;
	let redis = connected.data;
	await redis.write(`INCR ${key}\r\n`);
	let answer = await reply(redis);
	await redis.close();
	return answer.startsWith(":") ? Number(answer.slice(1)) : null;
}
```

`timeout` is how long to wait for the connection, 15 seconds by default. Read a socket with one
loop at a time.

## Use TLS and binary data

`tls: true` negotiates TLS with the system's trust store. `encoding: "bytes"` yields each chunk as
a `Uint8Array`, for binary protocols; text is the default. `remote` names the far end, and
`closed` settles once the connection closes, with `null` for a clean close or the `NativeError`
that closed it:

```typescript {% title="app/services/printer.ts" %}
import * as net from "@sdxc/desktop/macos/net";
import { isFailure } from "@sdxc/result";

const ESC = 0x1b;
const GS = 0x1d;

export async function printLabel(host: string, text: string, signal: AbortSignal) {
	let connected = await net.connect({
		host,
		port: 9100,
		encoding: "bytes",
		signal,
	});
	if (isFailure(connected)) return connected;
	let printer = connected.data;
	let body = new TextEncoder().encode(`${text}\n\n\n`);
	let job = new Uint8Array([ESC, 0x40, ...body, GS, 0x56, 0x00]);
	let written = await printer.write(job);
	await printer.end();
	await printer.closed;
	return written;
}
```

`end()` half-closes: the peer reads the end of the stream and this side keeps reading. `close()`
closes both directions and succeeds on a socket that is already closed.

## Run a TCP server

`net.listen({ port })` answers a server once it listens, and iterating yields each client as a
socket. `port: 0` takes any free port, and the server's `port` says which. A server accepts on
`127.0.0.1` unless you pass a wider `host`, such as `"0.0.0.0"` or `"::"`, so nothing reaches the
network by accident:

```typescript {% title="app/services/note-server.ts" %}
import type { Socket } from "@sdxc/desktop/macos/net";

import * as net from "@sdxc/desktop/macos/net";
import { isFailure, success } from "@sdxc/result";

import type { NoteStore } from "~/app/models/notes";

export async function serveNotes(notes: NoteStore, signal: AbortSignal) {
	let server = await net.listen({ port: 0, signal });
	if (isFailure(server)) return server;
	void accept(server.data, notes);
	return success(server.data.port);
}

async function accept(server: AsyncIterable<Socket>, notes: NoteStore) {
	for await (let client of server) void answer(client, notes);
}

async function answer(client: Socket, notes: NoteStore) {
	for await (let line of client) {
		let body = line.trim();
		if (body !== "") await notes.add(body);
		await client.write(`saved ${body.length} characters\n`);
	}
}
```

Leaving the loop or aborting the `signal` stops accepting; clients already yielded stay open.

## Send and receive UDP datagrams

`net.bind({ port })` binds a UDP port that yields each datagram with its `data` and `remote`
sender, and its own `send()` replies from the same port, so the reply reaches the sender where it
listens. `net.send(datagram)` sends one datagram from a fresh port:

```typescript {% title="app/services/discovery.ts" %}
import * as net from "@sdxc/desktop/macos/net";
import { isFailure } from "@sdxc/result";

export async function answerDiscovery(name: string, signal: AbortSignal) {
	let port = await net.bind({ port: 41234, host: "0.0.0.0", signal });
	if (isFailure(port)) return port;
	for await (let { data, remote } of port.data) {
		if (data.trim() === "NOTES?")
			await port.data.send({ ...remote, data: `NOTES ${name}` });
	}
	return port;
}

export async function announce(name: string) {
	return net.send({ host: "255.255.255.255", port: 41234, data: `HELLO ${name}` });
}
```

## Stop with a signal

Every call takes a `signal`. Aborting it fails a pending `connect`, `listen` or `bind` with
`aborted`, and once they answered, closes the socket, server or port they opened. Pass
`ctx.request.signal` for work that serves one request, and an `AbortController` you keep for a
server that runs as long as the app does.

## Failures

| Code        | What it means for you                                                           |
| ----------- | ------------------------------------------------------------------------------- |
| `refused`   | Nothing listens at the host and port. The service is down or the port is wrong. |
| `not-found` | The host does not resolve.                                                      |
| `timeout`   | The connection was not ready within `timeout`.                                  |
| `tls`       | TLS negotiation failed, such as an untrusted or expired certificate.            |
| `in-use`    | Another process holds the port. Pick another, or `0` for any free one.          |
| `closed`    | A `write` went to a socket or port that is already closed.                      |
| `denied`    | macOS refused the socket.                                                       |
| `invalid`   | An argument is wrong, such as an empty host or a port out of range.             |
| `aborted`   | The `signal` aborted before the call answered.                                  |
| `failed`    | Anything else the network reported.                                             |

A connection that fails after it opened settles `closed` with the `NativeError` and ends its loop.

## Pattern: Send mail over SMTP

Read each reply line by line and check its status code before the next command; `tls: true` on
port 465 encrypts the whole session.

```typescript {% title="app/services/mail.ts" %}
import type { Socket } from "@sdxc/desktop/macos/net";

import * as net from "@sdxc/desktop/macos/net";
import { failure, isFailure, success } from "@sdxc/result";

interface Mail {
	from: string;
	to: string;
	subject: string;
	body: string;
}

async function expectReply(smtp: Socket, code: string) {
	let reply = "";
	for await (let chunk of smtp) {
		reply += chunk;
		let last = reply.split("\r\n").filter(Boolean).at(-1) ?? "";
		if (reply.endsWith("\r\n") && last[3] === " ") break;
	}
	if (reply.startsWith(code)) return success(reply);
	return failure(new Error(`Expected ${code}, got ${reply.trim()}`));
}

export async function sendMail(host: string, mail: Mail, signal: AbortSignal) {
	let connected = await net.connect({ host, port: 465, tls: true, signal });
	if (isFailure(connected)) return connected;
	let smtp = connected.data;
	let steps: [string | null, string][] = [
		[null, "220"],
		[`EHLO notes.local\r\n`, "250"],
		[`MAIL FROM:<${mail.from}>\r\n`, "250"],
		[`RCPT TO:<${mail.to}>\r\n`, "250"],
		["DATA\r\n", "354"],
		[
			`Subject: ${mail.subject}\r\nTo: ${mail.to}\r\n\r\n${mail.body}\r\n.\r\n`,
			"250",
		],
		["QUIT\r\n", "221"],
	];
	for (let [command, code] of steps) {
		if (command !== null) await smtp.write(command);
		let reply = await expectReply(smtp, code);
		if (isFailure(reply)) {
			await smtp.close();
			return reply;
		}
	}
	await smtp.close();
	return success(undefined);
}
```

## Pattern: Check which local services are up

Try a short connect to each port in parallel and report the ones that answer, for a status panel
or a setup screen.

```typescript {% title="app/http/controllers/services.ts" %}
import * as net from "@sdxc/desktop/macos/net";
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const SERVICES = [
	{ name: "Redis", port: 6379 },
	{ name: "PostgreSQL", port: 5432 },
	{ name: "Ollama", port: 11434 },
];

export default createAction(routes.services, async (ctx) => {
	let checks = SERVICES.map(async (service) => {
		let connected = await net.connect({
			host: "127.0.0.1",
			port: service.port,
			timeout: 500,
			signal: ctx.request.signal,
		});
		if (isSuccess(connected)) await connected.data.close();
		return { ...service, up: isSuccess(connected) };
	});
	return Response.json(await Promise.all(checks));
});
```

## Where to go next

Run the app's server in Bun for Node's own sockets in [Bun runtime](/pkg/desktop/guides/bun-runtime),
call other Node-style APIs in [Node APIs](/pkg/desktop/guides/node-apis), or store what you
receive with [SQLite](/pkg/desktop/guides/macos/sqlite).
