/**
 * One codec job on a thread, from the caller's side: open the job's port, offload the task,
 * start feeding it once its handler runs, hand its output to the codec's job, and turn every
 * way it can end (its outcome, a crash, an abort, a closed pool) into one `Result`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";
import type { TaskDeclaration, ThreadError, Threads } from "@sdxc/threads";

import { failure, isFailure, success } from "@sdxc/result";

import { abortError } from "../abort.js";
import { ImageError } from "../image.js";

import type { FromThread, SerializedError, ToThread } from "./protocol.js";

import { deserializeError, serializeError } from "./protocol.js";

/** The job never reached its handler, so nothing was consumed and it can run inline instead. */
export const UNAVAILABLE = Symbol("unavailable");

/** What a session needs from its codec. */
export interface Session<D extends TaskDeclaration> {
	format: string;
	/** `"decoder"` or `"encoder"`, for the message of a job that threw. */
	role: string;
	runner: Threads;
	declaration: D;
	/** The job's request, after the port it talks over. */
	request: unknown;
	/** Buffers in `request` to move rather than copy. */
	transfer: Transferable[];
	/** The codec job's signal: aborting it terminates the thread. */
	signal: AbortSignal;
	/** Starts feeding the job, once its handler runs. */
	feed(send: Sender): void;
	/** Takes the job's rows, chunks or requests for input; `send` answers the job. */
	output(message: FromThread, send: Sender): void;
	/** Takes the fields the job's outcome carries. */
	done(fields: Record<string, unknown>): void;
	/** Sends the codec's later jobs inline, after a thread could not load the handler. */
	disable(): void;
}

/** Posts to the job, moving `transfer`; a closed port drops the message. */
export type Sender = (message: ToThread, transfer?: Transferable[]) => void;

/**
 * Runs the session to its outcome, once the thread is free for the next job. Resolves to
 * `UNAVAILABLE` when the thread failed before its handler ran (a handler file it could not
 * import), so the caller can run the job inline.
 */
export async function runSession<D extends TaskDeclaration>(
	session: Session<D>,
): Promise<Result<void, ImageError> | typeof UNAVAILABLE> {
	let { port1, port2 } = new MessageChannel();
	let ready = false;
	let closed = false;
	let send: Sender = (message, transfer = []) => {
		if (!closed) port1.postMessage(message, transfer);
	};
	let outcome = new Promise<Result<void, ImageError>>((resolve) => {
		port1.onmessage = (event: MessageEvent<FromThread>) => {
			let message = event.data;
			if (message.type === "ready") {
				ready = true;
				return session.feed(send);
			}
			if (message.type === "done") {
				session.done(message.fields);
				return resolve(success(undefined));
			}
			if (message.type === "error") return resolve(failure(asImageError(message.error)));
			session.output(message, send);
		};
	});
	let offloaded = (
		session.runner.offload as (
			declaration: D,
			options: Threads.OffloadOptions<D>,
		) => Promise<Result<unknown, ThreadError>>
	)(session.declaration, {
		args: [port2, session.request],
		transfer: [port2, ...session.transfer],
		signal: session.signal,
	} as unknown as Threads.OffloadOptions<D>);
	try {
		let result = await offloaded;
		if (!isFailure(result)) return await outcome;
		if (!ready && result.error.code === "failed") {
			if (!isCloneError(result.error.cause)) session.disable();
			return UNAVAILABLE;
		}
		return failure(fromThreadError(session, result.error));
	} finally {
		closed = true;
		port1.onmessage = null;
		port1.close();
	}
}

/** Whether `cause` is a value that could not cross to the thread, rather than a missing handler. */
function isCloneError(cause: unknown): boolean {
	return cause instanceof Error && cause.name === "DataCloneError";
}

/** The `ImageError` a failed job sent, rebuilt with its format and code. */
function asImageError(serialized: SerializedError): ImageError {
	let error = deserializeError(serialized);
	if (error instanceof ImageError) return error;
	return new ImageError("unknown", "corrupt", error.message, { cause: error });
}

/** The `ImageError` for a job the thread ended: aborted, closed, crashed or thrown. */
function fromThreadError(session: Session<TaskDeclaration>, error: ThreadError): ImageError {
	let { format, role, signal } = session;
	if (error.code === "aborted") return abortError(format, signal);
	if (error.code === "closed") {
		return new ImageError(format, "aborted", `The pool closed before the ${format} work finished`, {
			cause: error,
		});
	}
	if (error.code === "crashed") {
		return new ImageError(format, "corrupt", `The thread running the ${role} crashed`, {
			cause: error,
		});
	}
	return new ImageError(format, "corrupt", `The ${role} threw`, { cause: error.cause ?? error });
}

/** Sends why the caller's side stopped feeding, so the job ends the way an inline one would. */
export function sendFailure(send: Sender, error: unknown): void {
	send({ type: "fail", error: serializeError(error) });
}
