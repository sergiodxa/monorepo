/**
 * Checker for the command line a package ships: one `sdxc-<directory>` bin at `./src/cli.ts`,
 * started with a Node shebang, declared in `src/cli-contract.ts`, tested in `src/cli.test.ts`
 * and built on `@sdxc/cli` and every other peer only it imports as optional peers, so a
 * library-only install leaves the command-line stack out and every command line behaves alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** What the checker reads about one package that declares a `bin`. */
export interface PackageBinFacts {
	dir: string;
	bin: string | Record<string, string>;
	/** The first line of `src/cli.ts`, or `null` when the file is missing. */
	cliFirstLine: string | null;
	hasContract: boolean;
	hasCliTest: boolean;
	/**
	 * Whether `@sdxc/cli` is an optional peer with the same pin as a dev dependency, and absent
	 * from `dependencies`.
	 */
	cliIsOptionalPeer: boolean;
	/** Required peers that only the command line's files import, which a library install skips. */
	requiredCliOnlyPeers: string[];
}

/**
 * Bins published before the convention, keyed by package directory; their names and entry
 * points are part of their released interface and stay as they are.
 */
export const PUBLISHED_BINS: Record<string, Record<string, string>> = {
	kit: { sdxc: "./src/bin.ts" },
	spec: { spec: "./src/cli.ts" },
	mcp: { "mcp-bridge": "./src/bridge/index.ts" },
};

/**
 * Every way `facts` departs from the convention, one readable line each; an empty list means
 * the package's command line conforms. Packages in `PUBLISHED_BINS` are held to their entry only.
 */
export function packageBinProblems(facts: PackageBinFacts): string[] {
	let published = PUBLISHED_BINS[facts.dir];
	if (published) {
		return JSON.stringify(facts.bin) === JSON.stringify(published)
			? []
			: [`${facts.dir}: bin must stay ${JSON.stringify(published)}`];
	}

	let problems: string[] = [];
	let expected = { [`sdxc-${facts.dir}`]: "./src/cli.ts" };
	if (JSON.stringify(facts.bin) !== JSON.stringify(expected)) {
		problems.push(`${facts.dir}: bin must be ${JSON.stringify(expected)}`);
	}
	if (facts.cliFirstLine === null) problems.push(`${facts.dir}: src/cli.ts is missing`);
	else if (facts.cliFirstLine !== "#!/usr/bin/env node") {
		problems.push(`${facts.dir}: src/cli.ts must start with #!/usr/bin/env node`);
	}
	if (!facts.hasContract) problems.push(`${facts.dir}: src/cli-contract.ts is missing`);
	if (!facts.hasCliTest) problems.push(`${facts.dir}: src/cli.test.ts is missing`);
	if (!facts.cliIsOptionalPeer) {
		problems.push(
			`${facts.dir}: @sdxc/cli must be an optional peer and a dev dependency with one pin, never a dependency`,
		);
	}
	for (let peer of facts.requiredCliOnlyPeers) {
		problems.push(
			`${facts.dir}: ${peer} is imported only by the command line and must be an optional peer`,
		);
	}
	return problems;
}
