/**
 * Task handlers: `createTask` binds a contract task to the function that runs it and to the
 * URL of the file holding it, which is what a thread imports; `lazy` defers loading a handler
 * file until its task is first offloaded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { TaskDeclaration } from "./contract.js";
import type { Thread } from "./thread.js";

/**
 * The function a handler runs: the task's arguments, then the {@link Thread} it runs for,
 * returning the task's value or a promise of it.
 *
 * @template D - The task's declaration
 */
export type TaskFunction<D> = (
	...args: [...TaskDeclaration.Args<D>, Thread<TaskDeclaration.ProgressOf<D>>]
) => TaskDeclaration.Value<D> | Promise<TaskDeclaration.Value<D>>;

/**
 * A task's handler. `url` is the module that holds it; under a bundler that module is the chunk
 * a `lazy()` import split off, so a thread loads only this handler and what it imports.
 *
 * @template D - The task's declaration
 */
export interface TaskHandler<D extends TaskDeclaration = TaskDeclaration> {
	readonly url: string;
	readonly name: string;
	readonly run: TaskFunction<D>;
}

/** A handler module loaded on first use. */
export interface Lazy<Target> {
	readonly load: () => Promise<{ default: Target }>;
}

/**
 * Binds `declaration` to the function that runs it. Export the result as the default of a file
 * of its own, and pass that file's `import.meta.url`: a thread imports it to find the handler.
 *
 * @param url - This file's `import.meta.url`
 * @param declaration - The task from the contract
 * @param run - Runs the task; its parameters and return value are typed from the contract
 * @template D - The task's declaration
 * @example export default createTask(import.meta.url, taskset.markdown.render, (markdown) => toHTML(markdown));
 */
export function createTask<D extends TaskDeclaration>(
	url: string | URL,
	declaration: D,
	run: TaskFunction<D>,
): TaskHandler<D> {
	return { url: String(url), name: declaration.name, run };
}

/**
 * Defers a handler file until its task is first offloaded; a static `import()` here is what
 * lets a bundler split the file into a chunk of its own.
 *
 * @param load - Imports the handler file, e.g. `() => import("./tasks/render.js")`
 * @template Target - What the file default-exports
 * @example threads.map(taskset.markdown.render, lazy(() => import("./tasks/markdown/render.js")));
 */
export function lazy<Target>(load: () => Promise<{ default: Target }>): Lazy<Target> {
	return { load };
}
