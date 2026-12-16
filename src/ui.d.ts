/**
 * The terminal UI, as the rest of the CLI sees it. Vite compiles src/ui/ (Svelte components and
 * their custom renderer) into dist/ui.js; tsc only reads this file. src/ui/index.ts is checked
 * against these declarations.
 */

/** Returned by a prompt that was cancelled: Ctrl+C, Escape, or stdin that ended. */
export declare const CANCELLED: unique symbol;
export type Cancelled = typeof CANCELLED;

export interface TextOptions {
	message: string;
	/** Shown while the input is empty. It is a hint, never the answer. */
	placeholder?: string;
	initialValue?: string;
	/** Returns the reason a value is refused, or undefined to accept it. */
	validate?: (value: string) => string | undefined;
}

export interface SelectOption<T extends string> {
	value: T;
	label: string;
	hint?: string;
}

export interface SelectOptions<T extends string> {
	message: string;
	options: SelectOption<T>[];
	initialValue?: T;
}

export interface ConfirmOptions {
	message: string;
	initialValue?: boolean;
}

export interface Spinner {
	stop(message: string): void;
	error(message: string): void;
}

export declare function text(options: TextOptions): Promise<string | Cancelled>;
export declare function select<T extends string>(options: SelectOptions<T>): Promise<T | Cancelled>;
export declare function confirm(options: ConfirmOptions): Promise<boolean | Cancelled>;
export declare function spinner(message: string): Spinner;

export declare function intro(title: string): void;
export declare function outro(message: string): void;
export declare function cancel(message: string): void;
export declare function note(body: string, title: string): void;

export declare const log: {
	info(message: string): void;
	step(message: string): void;
	warn(message: string): void;
	/** Written to stderr. */
	error(message: string): void;
};
