/**
 * The bytes a command reads and writes, from a file or the process's own streams, so `render` and
 * `import` name a file they cannot use with the same words and exit code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile, writeFile } from "node:fs/promises";
import { resolve as resolvePath } from "node:path";
import process from "node:process";

import type { AnyCommandContext, ExitError, UsageError } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { exit, usage } from "@sdxc/cli";
import { isFailure, success, wrap } from "@sdxc/result";

/**
 * The bytes of an image, which stdin has to give unread as text.
 *
 * @param ctx - The running command, for its directory
 * @param file - The path as typed, or `-` for stdin
 */
export async function readBytes(
	ctx: Pick<AnyCommandContext, "cwd">,
	file: string,
): Promise<Result<Uint8Array, ExitError | UsageError>> {
	if (file === "-") {
		if (process.stdin.isTTY) return usage("Pass an image, or pipe one to stdin");
		let chunks: Uint8Array[] = [];
		for await (let chunk of process.stdin as AsyncIterable<Uint8Array>) chunks.push(chunk);
		return success(new Uint8Array(Buffer.concat(chunks)));
	}
	let read = await wrap(() => readFile(resolvePath(ctx.cwd, file)));
	if (isFailure(read)) return exit(2, `Cannot read ${file}: ${read.error.message}`);
	return success(new Uint8Array(read.data));
}

/**
 * Writes the result of a command to a file, or to stdout without one, where it waits until the bytes
 * are out so that the exit after it never cuts a pipe short.
 */
export async function writeOutput(
	ctx: Pick<AnyCommandContext, "cwd">,
	output: string | undefined,
	content: Uint8Array | string,
): Promise<Result<undefined, ExitError>> {
	let written = await wrap(async () => {
		if (output !== undefined) return await writeFile(resolvePath(ctx.cwd, output), content);
		await new Promise<void>((resolve, reject) => {
			process.stdout.write(content, (error) => (error ? reject(error) : resolve()));
		});
	});
	if (isFailure(written))
		return exit(2, `Cannot write ${output ?? "to stdout"}: ${written.error.message}`);
	return success(undefined);
}
