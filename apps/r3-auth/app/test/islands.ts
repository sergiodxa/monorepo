/**
 * Reads the props a rendered page hands one of its islands, from the hydration data the
 * renderer embeds. A test drives an island's server side with exactly what the browser
 * would receive, such as the passkey options a page issued with its challenge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The hydration data's script element, whose body is one JSON document. */
const HYDRATION_DATA = /<script type="application\/json" id="rmx-data">([\s\S]*?)<\/script>/;

/** One island as the hydration data records it. */
interface IslandEntry {
	exportName: string;
	props: Record<string, unknown>;
}

/**
 * The props of the first island exported as `exportName`, failing the test when the page
 * renders none.
 */
export function islandProps(html: string, exportName: string): Record<string, unknown> {
	let match = HYDRATION_DATA.exec(html);
	if (!match?.[1]) throw new Error("The page embeds no hydration data");

	let data = JSON.parse(match[1]) as { h?: Record<string, IslandEntry> };
	let island = Object.values(data.h ?? {}).find((entry) => entry.exportName === exportName);
	if (!island) throw new Error(`The page renders no ${exportName} island`);
	return island.props;
}
