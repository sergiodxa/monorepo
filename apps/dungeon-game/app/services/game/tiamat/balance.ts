/**
 * The numbers of the lair of Tiamat: where its door and its stairs are, how large her circle is and how long she sleeps
 * once she falls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The days her circle stays dark once she falls. */
export const RETURNS = 5;

/** The middle of her door in the far wall, by whether a door of the room already takes the middle of it, in pixels. */
export const DOOR = { usual: 160, aside: 104 } as const;

/** Where the character stands after coming up from the lair, in front of its door. */
export const DOORSTEP = 78;

/** The size of the lair in tiles, and the two columns of its near wall where the way in opens. */
export const LAIR_SIZE = { columns: 40, rows: 24, way: [19, 20] } as const;

/** The foot of the stairs in the near wall of the lair, and where the character stands after coming down them. */
export const STAIRS = { x: 320, y: 367, landing: 340 } as const;

/** Her circle: its middle in the lair, and how far its edge reaches across and down, in pixels. */
export const CIRCLE = { x: 320, y: 220, across: 110, down: 20 } as const;
