import { stripVTControlCharacters } from 'node:util';

const segmenter = new Intl.Segmenter();

/** What a reader sees as one character: "กี่" is one, an emoji sequence is one. */
export const graphemes = (text: string): string[] => Array.from(segmenter.segment(text), (s) => s.segment);

const ZERO_WIDTH = /^[\p{Control}\p{Format}\p{Mark}]+$/u;
const EMOJI = /\p{Emoji_Presentation}|️/u;
// East Asian wide and fullwidth blocks.
const WIDE =
	/^[ᄀ-ᅟ⺀-〾ぁ-꓏ꥠ-꥿가-힣豈-﫿︰-﹯！-｠￠-￦\u{20000}-\u{3FFFD}]/u;

/** Terminal columns one grapheme takes. */
export function graphemeWidth(grapheme: string): number {
	if (ZERO_WIDTH.test(grapheme)) return 0;
	// SARA AM is a spacing character that Intl.Segmenter joins to its consonant.
	const saraAm = /.[ำຳ]/u.test(grapheme) ? 1 : 0;
	return (EMOJI.test(grapheme) || WIDE.test(grapheme) ? 2 : 1) + saraAm;
}

/** Terminal columns `text` takes. */
export const textWidth = (text: string): number =>
	graphemes(stripVTControlCharacters(text)).reduce((sum, g) => sum + graphemeWidth(g), 0);

export interface Cell {
	char: string;
	width: number;
	/** SGR codes, e.g. "36;1". Empty for plain text. */
	style: string;
}

export const toCells = (text: string, style = ''): Cell[] =>
	graphemes(text).map((char) => ({ char, width: graphemeWidth(char), style }));

/** Splits at newlines, then at the last space that fits in `columns`, or mid-word when none does. */
export function wrapCells(cells: Cell[], columns: number): Cell[][] {
	const lines: Cell[][] = [];
	let line: Cell[] = [];
	let used = 0;
	for (const cell of cells) {
		if (cell.char === '\n' || cell.char === '\r\n') {
			lines.push(line);
			line = [];
			used = 0;
			continue;
		}
		if (used + cell.width > columns && line.length > 0) {
			const indent = line.findIndex((c) => c.char !== ' ');
			const space = line.findLastIndex((c) => c.char === ' ');
			const rest = space > indent && indent >= 0 ? line.splice(space + 1) : [];
			lines.push(line);
			line = rest;
			used = rest.reduce((sum, c) => sum + c.width, 0);
		}
		line.push(cell);
		used += cell.width;
	}
	lines.push(line);
	return lines;
}

export const wrapText = (text: string, columns: number): string[] =>
	wrapCells(toCells(text), columns).map((line) => line.map((c) => c.char).join('').trimEnd());
