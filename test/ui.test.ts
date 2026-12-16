import { describe, expect, it } from 'vitest';
import { edit, type Key, type Line } from '../src/ui/line-editor.js';
import { textWidth, wrapText } from '../src/ui/width.js';

describe('line editor', () => {
	const type = (line: Line, ...keys: (Partial<Key> | string)[]) =>
		keys.reduce<Line>(
			(current, key) => edit(current, { ctrl: false, ...(typeof key === 'string' ? { text: key } : key) }),
			line
		);
	const at = (value: string, cursor = value.length): Line => ({ value, cursor });

	it('inserts at the cursor', () => {
		expect(type(at('my-ap', 3), 'x')).toEqual(at('my-xap', 4));
	});

	it('moves by what reads as one character', () => {
		expect(type(at('กี่น'), { name: 'left' }, { name: 'left' }).cursor).toBe(0);
		expect(type(at('กี่น', 0), { name: 'right' }).cursor).toBe(3);
	});

	it('backspace removes one mark at a time, delete a whole character', () => {
		expect(type(at('กี่'), { name: 'backspace' })).toEqual(at('กี'));
		expect(type(at('กี่น', 0), { name: 'delete' })).toEqual(at('น', 0));
	});

	it('does nothing past either end', () => {
		expect(type(at('a', 0), { name: 'left' }, { name: 'backspace' })).toEqual(at('a', 0));
		expect(type(at('a'), { name: 'right' }, { name: 'delete' })).toEqual(at('a'));
	});

	it('supports the readline shortcuts', () => {
		const ctrl = (name: string) => ({ name, ctrl: true });
		expect(type(at('one two '), ctrl('w'))).toEqual(at('one '));
		expect(type(at('one two', 3), ctrl('u'))).toEqual(at(' two', 0));
		expect(type(at('one two', 3), ctrl('k'))).toEqual(at('one'));
		expect(type(at('one'), ctrl('a'), 'x', ctrl('e'), 'y')).toEqual(at('xoney'));
	});
});

describe('width', () => {
	it.each([
		['abc', 3],
		['กี่', 1],
		['น้ำ', 2],
		['日本', 4],
		['🚀', 2],
		['\x1b[36m◆\x1b[0m', 1]
	])('%j takes %i columns', (text, width) => {
		expect(textWidth(text)).toBe(width);
	});

	it('wraps at spaces, keeps indentation, and splits a word only when it must', () => {
		expect(wrapText('one two three', 8)).toEqual(['one two', 'three']);
		expect(wrapText('a\n  bb', 8)).toEqual(['a', '  bb']);
		expect(wrapText('  abcdefghij', 8)).toEqual(['  abcdef', 'ghij']);
	});
});
