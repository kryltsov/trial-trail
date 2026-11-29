/**
 * A page scroll that starts on a slider must not change its figure (the plan, F41).
 *
 * bits-ui's slider moves its thumb the moment a finger lands on it. When the browser then decides
 * the finger is scrolling the page, it cancels the press, and the slider leaves the thumb where
 * the finger landed. The guard remembers what the field held when the finger landed, and hands it
 * back when the press is cancelled. A press that ends normally keeps its new figure.
 */

export type Restored<T> = { restore: true; value: T } | { restore: false };

export interface ScrollGuard<T> {
	/** A finger or pointer has landed: remember what the field holds. */
	press(value: T): void;
	/** The press ended normally: forget it. */
	release(): void;
	/** The browser cancelled the press. What to put back, if a press was being remembered. */
	cancel(): Restored<T>;
}

export function scrollGuard<T>(): ScrollGuard<T> {
	let remembered: { value: T } | null = null;
	return {
		press(value) {
			remembered = { value };
		},
		release() {
			remembered = null;
		},
		cancel() {
			if (remembered === null) return { restore: false };
			const { value } = remembered;
			remembered = null;
			return { restore: true, value };
		}
	};
}
