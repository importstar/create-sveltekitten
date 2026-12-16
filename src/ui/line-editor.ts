import { graphemes } from './width.js';

export interface Key {
	/** Typed text, when the key produces any. */
	text?: string;
	name?: string;
	ctrl: boolean;
}

export interface Line {
	readonly value: string;
	/** Index into `value`, always between two characters as the reader sees them. */
	readonly cursor: number;
}

const last = (text: string) => graphemes(text).at(-1) ?? '';
const first = (text: string) => graphemes(text)[0] ?? '';

/** One keystroke applied to a line of input. Returns the same object when the key does nothing. */
export function edit(line: Line, { name, ctrl, text }: Key): Line {
	const before = line.value.slice(0, line.cursor);
	const after = line.value.slice(line.cursor);
	const join = (head: string, tail: string): Line => ({ value: head + tail, cursor: head.length });

	if (name === 'left' || (ctrl && name === 'b')) return { ...line, cursor: line.cursor - last(before).length };
	if (name === 'right' || (ctrl && name === 'f')) return { ...line, cursor: line.cursor + first(after).length };
	if (name === 'home' || (ctrl && name === 'a')) return { ...line, cursor: 0 };
	if (name === 'end' || (ctrl && name === 'e')) return { ...line, cursor: line.value.length };
	// One code point, not one grapheme: backspace in "กี่" takes off the tone mark first.
	if (name === 'backspace') return join(Array.from(before).slice(0, -1).join(''), after);
	if (name === 'delete' || (ctrl && name === 'd')) return join(before, after.slice(first(after).length));
	if (ctrl && name === 'u') return join('', after);
	if (ctrl && name === 'k') return join(before, '');
	if (ctrl && name === 'w') return join(before.replace(/\S*\s*$/, ''), after);
	if (text && !ctrl) return join(before + text, after);
	return line;
}
