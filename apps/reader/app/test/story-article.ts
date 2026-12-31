/**
 * The articles the stories read: one with everything a publisher puts in a body, and one whose
 * pieces are wider than the column that holds them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A picture drawn in place, so a story shows one without a request. */
function picture(width: number, height: number, from: string, to: string): string {
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;
	return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** An article with each kind of block the reading page sets. */
export const STORY_ARTICLE = `
<p>The last crossing of the day comes back in January. The council voted <strong>seven to two</strong> on Tuesday to pay for it, eleven winters after the <a href="https://harbordaily.example.com/2015/last-ferry">final sailing</a> left with nine people on board.</p>
<figure><img src="${picture(1200, 640, "#1e3a5f", "#f59e0b")}" alt="The harbor at dusk" width="1200" height="640"><figcaption>The harbor at dusk, seen from the old ticket office.</figcaption></figure>
<h2>What changes for riders</h2>
<p>The boat leaves the east pier at <em>23:40</em> on Fridays and Saturdays. The other days follow in spring if the numbers hold.</p>
<ul><li>A single costs the same as the last bus.</li><li>Bicycles travel free.</li><li>Dogs ride on the open deck.</li></ul>
<blockquote><p>People stopped staying for dinner on this side. That is all this was ever about.</p></blockquote>
<h3>How the vote went</h3>
<table><thead><tr><th>Ward</th><th>For</th><th>Against</th></tr></thead><tbody><tr><td>East</td><td>4</td><td>0</td></tr><tr><td>West</td><td>3</td><td>2</td></tr></tbody></table>
<p>The timetable is published as a file anybody can read, in the <code>gtfs</code> format:</p>
<pre><code>route_id,departure_time,stop_id
night-ferry,23:40:00,east-pier
night-ferry,23:58:00,west-pier</code></pre>
<hr>
<ol><li>Tickets go on sale on the 28th.</li><li>The first crossing is on the 8th.</li></ol>
`;

/** An article whose table, code, picture and words are wider than a phone. */
export const STORY_WIDE_ARTICLE = `
<p>The full log is at https://harbordaily.example.com/archive/2026/12/the-night-ferry-returns-after-eleven-winters/timetable-and-minutes and the vessel is registered as Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft.</p>
<img src="${picture(2400, 500, "#0f766e", "#1e1b4b")}" alt="The whole waterfront in one picture" width="2400" height="500">
<table><thead><tr><th>Month</th><th>Crossings</th><th>Passengers</th><th>Bicycles</th><th>Cancelled for weather</th><th>Average delay</th><th>Income</th></tr></thead><tbody><tr><td>January</td><td>18</td><td>1,204</td><td>96</td><td>3</td><td>4 minutes</td><td>6,020</td></tr><tr><td>February</td><td>16</td><td>1,377</td><td>101</td><td>1</td><td>2 minutes</td><td>6,885</td></tr></tbody></table>
<pre><code>curl --silent "https://harbordaily.example.com/api/crossings?from=2026-01-01&amp;to=2026-12-31&amp;pier=east" | jq '.crossings[] | {departure, arrival, passengers}'</code></pre>
`;
