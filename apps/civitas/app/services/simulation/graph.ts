/**
 * The network kernel every infrastructure graph shares: roads, rail and utility lines keep
 * their nodes and edges here and get components, shortest paths and single points of failure
 * kept up to date edit by edit, so a change costs the part of the network it touches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** An undirected link between two nodes; parallel edges between the same pair are allowed. */
export interface GraphEdge {
	id: string;
	from: string;
	to: string;
}

/** One step out of a node: the edge taken and the node it leads to. */
export interface GraphStep {
	edge: string;
	node: string;
}

/** Costs from one source: how far each reached node is and the edge it was reached through. */
export interface ShortestPaths {
	distance: Map<string, number>;
	via: Map<string, string>;
}

/**
 * Orders ids made by `world.nextId`, which share a prefix and count up: a shorter id is a
 * smaller number, so "rn-9" comes before "rn-10", and every walk visits nodes in creation order.
 */
export function compareIds(a: string, b: string): number {
	if (a.length !== b.length) return a.length - b.length;
	if (a === b) return 0;
	return a < b ? -1 : 1;
}

/**
 * An undirected multigraph with connected components maintained incrementally. A component is
 * named by its smallest node id, so the same network always yields the same names. Adding an
 * edge merges two components at once; removing one marks its component stale, and the next
 * read relabels that component alone.
 *
 * @template E The edge record a network stores, with whatever attributes it needs.
 */
export class Graph<E extends GraphEdge> {
	/** Rises on every change to nodes or edges; derived caches compare it to know they are stale. */
	version = 0;
	#edges = new Map<string, E>();
	#adjacency = new Map<string, GraphStep[]>();
	/** Each node's component key: an internal handle that stays put while its set only grows. */
	#label = new Map<string, string>();
	#members = new Map<string, Set<string>>();
	/** Each component key's public name, the smallest id among its members. */
	#name = new Map<string, string>();
	#stale = new Set<string>();

	/**
	 * A graph holding `nodes` and `edges`, labelled in one pass.
	 *
	 * @param nodes Node ids, in any order.
	 * @param edges Edges whose ends are among `nodes`.
	 */
	static from<E extends GraphEdge>(nodes: Iterable<string>, edges: Iterable<E>): Graph<E> {
		let graph = new Graph<E>();
		let list = [...edges];
		if (new Set(list.map((edge) => edge.id)).size !== list.length) {
			for (let node of nodes) graph.addNode(node);
			for (let edge of list) graph.addEdge(edge);
			return graph;
		}
		graph.#fill(nodes, list);
		return graph;
	}

	/**
	 * Loads an empty graph with nodes and edges of distinct ids in one pass: the same steps,
	 * components, names and version that adding them one by one gives, joined by union-find.
	 */
	#fill(nodes: Iterable<string>, edges: ReadonlyArray<E>): void {
		let index = new Map<string, number>();
		let parent: number[] = [];
		let ids: string[] = [];
		let add = (id: string) => {
			if (index.has(id)) return;
			index.set(id, ids.length);
			parent.push(ids.length);
			ids.push(id);
			this.#adjacency.set(id, []);
			this.version++;
		};
		let root = (at: number): number => {
			let node = at;
			while (parent[node] !== node) {
				let up = parent[node] ?? node;
				parent[node] = parent[up] ?? up;
				node = up;
			}
			return node;
		};
		for (let node of nodes) add(node);
		for (let edge of edges) {
			add(edge.from);
			add(edge.to);
			this.#edges.set(edge.id, edge);
			this.#adjacency.get(edge.from)?.push({ edge: edge.id, node: edge.to });
			if (edge.to !== edge.from)
				this.#adjacency.get(edge.to)?.push({ edge: edge.id, node: edge.from });
			let a = root(index.get(edge.from) ?? 0);
			let b = root(index.get(edge.to) ?? 0);
			if (a !== b) parent[Math.max(a, b)] = Math.min(a, b);
			this.version++;
		}
		for (let steps of this.#adjacency.values()) {
			if (steps.length > 1) steps.sort((x, y) => compareIds(x.edge, y.edge));
		}
		let keys = new Map<number, string>();
		ids.forEach((id, at) => {
			let top = root(at);
			let key = keys.get(top);
			if (key === undefined) {
				key = id;
				keys.set(top, key);
				this.#members.set(key, new Set());
				this.#name.set(key, id);
			}
			this.#members.get(key)?.add(id);
			this.#label.set(id, key);
			if (compareIds(id, this.#name.get(key) ?? id) < 0) this.#name.set(key, id);
		});
	}

	/** Node ids in creation order. */
	nodes(): string[] {
		return [...this.#adjacency.keys()].sort(compareIds);
	}

	/** Edges in creation order. */
	edges(): E[] {
		return [...this.#edges.values()].sort((a, b) => compareIds(a.id, b.id));
	}

	hasNode(id: string): boolean {
		return this.#adjacency.has(id);
	}

	edge(id: string): E | undefined {
		return this.#edges.get(id);
	}

	/** The steps out of `node`, ordered by edge id; empty for an unknown node. */
	neighbors(node: string): ReadonlyArray<GraphStep> {
		return this.#adjacency.get(node) ?? [];
	}

	/** Adds an isolated node, its own component; adding a known node changes nothing. */
	addNode(id: string): void {
		if (this.#adjacency.has(id)) return;
		this.#adjacency.set(id, []);
		let key = this.#members.has(id) ? `${id}#${this.version}` : id;
		this.#label.set(id, key);
		this.#members.set(key, new Set([id]));
		this.#name.set(key, id);
		this.version++;
	}

	/**
	 * Removes a node with no edges left. A node with edges stays, so a caller never strands an
	 * edge without an end.
	 *
	 * @returns Whether the node was removed.
	 */
	removeNode(id: string): boolean {
		let steps = this.#adjacency.get(id);
		if (steps === undefined || steps.length > 0) return false;
		this.#adjacency.delete(id);
		let label = this.#label.get(id);
		this.#label.delete(id);
		if (label !== undefined) {
			let members = this.#members.get(label);
			members?.delete(id);
			if (members !== undefined) this.#rename(label, members);
		}
		this.version++;
		return true;
	}

	/**
	 * Adds an edge, creating missing end nodes, and merges their components: the smaller
	 * component is relabelled into the larger, so a sequence of merges stays near linear.
	 */
	addEdge(edge: E): void {
		if (this.#edges.has(edge.id)) this.removeEdge(edge.id);
		this.addNode(edge.from);
		this.addNode(edge.to);
		this.#edges.set(edge.id, edge);
		insertStep(this.#adjacency.get(edge.from), { edge: edge.id, node: edge.to });
		if (edge.to !== edge.from) {
			insertStep(this.#adjacency.get(edge.to), { edge: edge.id, node: edge.from });
		}
		this.#merge(edge.from, edge.to);
		this.version++;
	}

	/**
	 * Removes an edge and marks its component stale; the component is split, if at all, the
	 * next time a component is read.
	 *
	 * @returns The removed edge, or undefined when there was none.
	 */
	removeEdge(id: string): E | undefined {
		let edge = this.#edges.get(id);
		if (edge === undefined) return undefined;
		this.#edges.delete(id);
		removeStep(this.#adjacency.get(edge.from), id);
		removeStep(this.#adjacency.get(edge.to), id);
		let label = this.#label.get(edge.from);
		if (label !== undefined) this.#stale.add(label);
		this.version++;
		return edge;
	}

	/** The component of `node`, named by its smallest node id, or null for an unknown node. */
	componentOf(node: string): string | null {
		this.#refresh();
		let label = this.#label.get(node);
		return label === undefined ? null : (this.#name.get(label) ?? label);
	}

	/** Every component's name and its nodes in creation order, ordered by name. */
	components(): Array<{ id: string; nodes: string[] }> {
		this.#refresh();
		return [...this.#members.entries()]
			.map(([key, members]) => ({
				id: this.#name.get(key) ?? key,
				nodes: [...members].sort(compareIds),
			}))
			.sort((a, b) => compareIds(a.id, b.id));
	}

	/**
	 * Least-cost distances from `source` by Dijkstra's algorithm. Equal costs resolve by node id
	 * and then edge id, so the same network and costs always give the same tree.
	 *
	 * @param cost The cost of crossing `edge` out of `from`, at least 0; Infinity closes it.
	 * @param targets Stops once every one of these is settled, when given.
	 */
	shortestPaths(
		source: string,
		cost: (edge: E, from: string) => number,
		targets?: ReadonlySet<string>,
	): ShortestPaths {
		let distance = new Map<string, number>();
		let via = new Map<string, string>();
		if (!this.#adjacency.has(source)) return { distance, via };
		let settled = new Set<string>();
		let heap = new MinHeap();
		distance.set(source, 0);
		heap.push(0, source);
		let remaining = targets === undefined ? Infinity : targets.size;
		for (let top = heap.pop(); top !== undefined; top = heap.pop()) {
			let [current, node] = top;
			if (settled.has(node) || current > (distance.get(node) ?? Infinity)) continue;
			settled.add(node);
			if (targets?.has(node) === true && --remaining === 0) break;
			for (let step of this.neighbors(node)) {
				let edge = this.#edges.get(step.edge);
				if (edge === undefined || settled.has(step.node)) continue;
				let next = current + cost(edge, node);
				let known = distance.get(step.node);
				if (next === Infinity || (known !== undefined && next >= known)) continue;
				distance.set(step.node, next);
				via.set(step.node, step.edge);
				heap.push(next, step.node);
			}
		}
		return { distance, via };
	}

	/**
	 * The edges whose loss would split their component: a network's single points of failure,
	 * found by Tarjan's low-link walk. Parallel edges between one pair protect each other.
	 */
	bridges(): string[] {
		let order = new Map<string, number>();
		let low = new Map<string, number>();
		let found: string[] = [];
		let counter = 0;
		for (let root of this.nodes()) {
			if (order.has(root)) continue;
			let stack: Array<{ node: string; via: string | null; next: number }> = [
				{ node: root, via: null, next: 0 },
			];
			order.set(root, counter);
			low.set(root, counter++);
			while (stack.length > 0) {
				let frame = stack.at(-1);
				if (frame === undefined) break;
				let steps = this.neighbors(frame.node);
				let step = steps[frame.next++];
				if (step !== undefined) {
					if (step.edge === frame.via) continue;
					let seen = order.get(step.node);
					if (seen === undefined) {
						order.set(step.node, counter);
						low.set(step.node, counter++);
						stack.push({ node: step.node, via: step.edge, next: 0 });
					} else {
						low.set(frame.node, Math.min(low.get(frame.node) ?? seen, seen));
					}
					continue;
				}
				stack.pop();
				let parent = stack.at(-1);
				if (parent === undefined || frame.via === null) continue;
				let childLow = low.get(frame.node) ?? 0;
				low.set(parent.node, Math.min(low.get(parent.node) ?? childLow, childLow));
				if (childLow > (order.get(parent.node) ?? 0)) found.push(frame.via);
			}
		}
		return found.sort(compareIds);
	}

	/** Joins the components of two nodes, keeping the larger component's member set. */
	#merge(a: string, b: string): void {
		let left = this.#label.get(a);
		let right = this.#label.get(b);
		if (left === undefined || right === undefined || left === right) return;
		let leftMembers = this.#members.get(left) ?? new Set<string>();
		let rightMembers = this.#members.get(right) ?? new Set<string>();
		let [keep, keepMembers, drop, dropMembers] =
			leftMembers.size >= rightMembers.size
				? [left, leftMembers, right, rightMembers]
				: [right, rightMembers, left, leftMembers];
		for (let node of dropMembers) {
			keepMembers.add(node);
			this.#label.set(node, keep);
		}
		let keepName = this.#name.get(keep) ?? keep;
		let dropName = this.#name.get(drop) ?? drop;
		this.#members.delete(drop);
		this.#name.delete(drop);
		this.#name.set(keep, compareIds(dropName, keepName) < 0 ? dropName : keepName);
		if (this.#stale.delete(drop)) this.#stale.add(keep);
	}

	/** Names a component after a member left it: its smallest remaining id, or drops it if empty. */
	#rename(label: string, members: Set<string>): void {
		if (members.size === 0) {
			this.#members.delete(label);
			this.#name.delete(label);
			this.#stale.delete(label);
			return;
		}
		let name: string | undefined;
		for (let member of members)
			if (name === undefined || compareIds(member, name) < 0) name = member;
		this.#name.set(label, name ?? label);
	}

	/** Splits every stale component by walking it, leaving untouched components as they were. */
	#refresh(): void {
		if (this.#stale.size === 0) return;
		let stale = [...this.#stale];
		this.#stale.clear();
		for (let label of stale) {
			let members = this.#members.get(label);
			if (members === undefined) continue;
			this.#members.delete(label);
			this.#name.delete(label);
			let unvisited = [...members].sort(compareIds);
			let visited = new Set<string>();
			for (let start of unvisited) {
				if (visited.has(start)) continue;
				let part = new Set<string>([start]);
				visited.add(start);
				let queue = [start];
				for (let head = 0; head < queue.length; head++) {
					let node = queue[head];
					if (node === undefined) break;
					for (let step of this.neighbors(node)) {
						if (visited.has(step.node)) continue;
						visited.add(step.node);
						part.add(step.node);
						queue.push(step.node);
					}
				}
				for (let node of part) this.#label.set(node, start);
				this.#members.set(start, part);
				this.#name.set(start, start);
			}
		}
	}
}

/** Inserts a step keeping the list ordered by edge id, so neighbour walks are deterministic. */
function insertStep(steps: GraphStep[] | undefined, step: GraphStep): void {
	if (steps === undefined) return;
	let index = steps.findIndex((other) => compareIds(other.edge, step.edge) > 0);
	if (index === -1) steps.push(step);
	else steps.splice(index, 0, step);
}

/** Drops every step through `edge`; a loop edge appears once and goes once. */
function removeStep(steps: GraphStep[] | undefined, edge: string): void {
	if (steps === undefined) return;
	for (let index = steps.length - 1; index >= 0; index--) {
		if (steps[index]?.edge === edge) steps.splice(index, 1);
	}
}

/**
 * A binary min-heap of `[cost, node]` pairs. Equal costs pop in node id order, which is what
 * makes shortest-path trees identical across runs.
 */
export class MinHeap {
	#items: Array<[number, string]> = [];

	get size(): number {
		return this.#items.length;
	}

	push(cost: number, node: string): void {
		let items = this.#items;
		items.push([cost, node]);
		let index = items.length - 1;
		while (index > 0) {
			let parent = (index - 1) >> 1;
			if (!before(items[index], items[parent])) break;
			swap(items, index, parent);
			index = parent;
		}
	}

	pop(): [number, string] | undefined {
		let items = this.#items;
		let top = items[0];
		let last = items.pop();
		if (top === undefined || last === undefined || items.length === 0) return top;
		items[0] = last;
		let index = 0;
		for (;;) {
			let left = index * 2 + 1;
			let right = left + 1;
			let smallest = index;
			if (left < items.length && before(items[left], items[smallest])) smallest = left;
			if (right < items.length && before(items[right], items[smallest])) smallest = right;
			if (smallest === index) return top;
			swap(items, index, smallest);
			index = smallest;
		}
	}
}

/** Whether heap entry `a` pops before `b`: lower cost first, then lower node id. */
function before(a: [number, string] | undefined, b: [number, string] | undefined): boolean {
	if (a === undefined || b === undefined) return false;
	if (a[0] !== b[0]) return a[0] < b[0];
	return compareIds(a[1], b[1]) < 0;
}

/** Swaps two heap slots in place. */
function swap(items: Array<[number, string]>, a: number, b: number): void {
	let first = items[a];
	let second = items[b];
	if (first === undefined || second === undefined) return;
	items[a] = second;
	items[b] = first;
}
