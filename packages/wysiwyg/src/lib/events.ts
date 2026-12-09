/**
 * An `EventTarget` whose listeners are typed by an event map, so the editor's objects
 * dispatch standard events any framework subscribes to while TypeScript knows each event's
 * fields; its methods only forward to `EventTarget`'s own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A listener for one event of a typed target. */
type Listener<Event> = (event: Event) => void;

/**
 * A standard `EventTarget` typed by `EventMap`.
 *
 * @template EventMap - Each event name and the event object it carries
 */
export class TypedEventTarget<EventMap> extends EventTarget {
	/** Listens for one of the target's events with its typed event. */
	override addEventListener<Type extends Extract<keyof EventMap, string>>(
		type: Type,
		listener: Listener<EventMap[Type]>,
		options?: AddEventListenerOptions | boolean,
	): void;
	/** Listens with the standard `EventTarget` signature. */
	override addEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | null,
		options?: AddEventListenerOptions | boolean,
	): void;
	override addEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | Listener<never> | null,
		options?: AddEventListenerOptions | boolean,
	): void {
		super.addEventListener(type, listener as EventListenerOrEventListenerObject | null, options);
	}

	/** Stops a typed listener. */
	override removeEventListener<Type extends Extract<keyof EventMap, string>>(
		type: Type,
		listener: Listener<EventMap[Type]>,
		options?: EventListenerOptions | boolean,
	): void;
	/** Stops a listener with the standard `EventTarget` signature. */
	override removeEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | null,
		options?: EventListenerOptions | boolean,
	): void;
	override removeEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject | Listener<never> | null,
		options?: EventListenerOptions | boolean,
	): void {
		super.removeEventListener(type, listener as EventListenerOrEventListenerObject | null, options);
	}
}
