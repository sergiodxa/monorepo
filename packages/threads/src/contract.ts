/**
 * The task contract: `task()` declares one task's signature and `tasks()` gathers them, in
 * groups, under the names a runner maps and a caller offloads. The contract holds types and
 * names only, so importing it loads no task code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The signature a task declares: what a caller passes and what it gets back. */
export type TaskSignature = (...args: never[]) => unknown;

/** Marks the leaves of a contract, so `tasks()` tells a task from a group. */
const DECLARATION = Symbol("@sdxc/threads/task");

/**
 * One task in a contract. `name` is its path in the contract (`markdown.render`), set by
 * `tasks()`; the signature and progress type exist only for TypeScript.
 *
 * @template F - The task's signature, without the `Thread` its handler receives
 * @template P - What the handler reports through `thread.progress()`
 */
export interface TaskDeclaration<F extends TaskSignature = TaskSignature, P = unknown> {
	readonly name: string;
	/** Carries the signature for type inference; always `undefined` at run time. */
	readonly signature?: F;
	/** Carries the progress type for type inference; always `undefined` at run time. */
	readonly progressType?: P;
}

/** A contract level: tasks and nested groups by name. */
export interface TaskGroup {
	readonly [name: string]: TaskDeclaration<TaskSignature, unknown> | TaskGroup;
}

/** The types derived from a {@link TaskDeclaration}. */
export namespace TaskDeclaration {
	/** What a caller passes in `args`. */
	export type Args<D> = D extends TaskDeclaration<infer F, unknown> ? Parameters<F> : never;
	/** The value a caller gets back. */
	export type Value<D> =
		D extends TaskDeclaration<infer F, unknown> ? Awaited<ReturnType<F>> : never;
	/** What the handler reports through `thread.progress()`. */
	export type ProgressOf<D> = D extends TaskDeclaration<TaskSignature, infer P> ? P : never;
}

/**
 * Declares a task by its signature; give it a name by placing it in {@link tasks}.
 *
 * @template F - What a caller passes and gets back, e.g. `(markdown: string) => string`
 * @template P - What the handler reports through `thread.progress()`, if anything
 * @example let render = task<(markdown: string) => string>();
 */
export function task<F extends TaskSignature, P = never>(): TaskDeclaration<F, P> {
	return { name: "", [DECLARATION]: true } as TaskDeclaration<F, P>;
}

/** Whether `value` came from {@link task}. */
function isDeclaration(value: object): boolean {
	return DECLARATION in value;
}

/** Names every task under `group` by its path from the contract's root. */
function name(group: TaskGroup, prefix: string): void {
	for (let [key, value] of Object.entries(group)) {
		let path = prefix ? `${prefix}.${key}` : key;
		if (isDeclaration(value)) Object.assign(value, { name: path });
		else name(value as TaskGroup, path);
	}
}

/**
 * The contract: every task an application offloads, in nested groups. Each task's `name`
 * becomes its dotted path, which runners map and threads look handlers up by.
 *
 * @param definition - Tasks from {@link task}, and groups of them
 * @returns The same object, its tasks named
 * @template T - The contract's shape
 * @example export default tasks({ markdown: { render: task<(markdown: string) => string>() } });
 */
export function tasks<T extends TaskGroup>(definition: T): T {
	name(definition, "");
	return definition;
}
