/**
 * The measures of the map as the page shows it, which the drawings and everything put over them share.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The size of a tile on the map, in pixels of the page. */
export const TILE = { width: 64, height: 32 } as const;

/** The pixels something a tile tall takes up the page. */
export const RISE = (TILE.width / Math.SQRT2) * Math.cos(Math.PI / 6);
