import type { ParentNode } from './renderer.js';
import { symbols } from './symbols.js';
import { toCells, wrapCells, type Cell } from './width.js';

const COLORS = { red: 31, green: 32, yellow: 33, blue: 34, magenta: 35, cyan: 36, gray: 90 };
export type Color = keyof typeof COLORS;

export interface PaintOptions {
	/** Wrap rows to this many columns, so that each painted line is one line on the terminal. */
	columns?: number;
	color: boolean;
	/** Show the text cursor (`inverse`). Pointless in output nobody types into. */
	cursor?: boolean;
}

/** The painted lines of a screen: plain strings with SGR codes, no newline at the end. */
export function paint(screen: ParentNode, { columns = Infinity, color, cursor = false }: PaintOptions): string[] {
	const colorCode = (value: unknown) => (color && value ? String(COLORS[value as Color]) : '');

	const styleOf = (attributes: Map<string, unknown>): string[] => {
		// A bare `dim` arrives as "", like any valueless attribute.
		const on = (name: string) => attributes.has(name) && attributes.get(name) !== false;
		return [
			colorCode(attributes.get('color')),
			color && on('dim') ? '2' : '',
			color && on('strikethrough') ? '9' : '',
			// Apart from `color`: NO_COLOR must not hide the cursor.
			cursor && on('inverse') ? '7' : ''
		];
	};

	function cellsOf(node: ParentNode, inherited: string[]): Cell[] {
		return node.children.flatMap((child) => {
			if (child.type === 'comment') return [];
			if (child.type === 'text') return toCells(child.data, inherited.filter(Boolean).join(';'));
			return cellsOf(child, [...inherited, ...styleOf(child.attributes)]);
		});
	}

	const lines: string[] = [];
	function walk(node: ParentNode) {
		for (const child of node.children) {
			if (child.type !== 'element') continue;
			if (child.name !== 'row') {
				walk(child);
				continue;
			}
			const rail = colorCode(child.attributes.get('rail') ?? 'gray');
			const mark = child.attributes.get('mark');
			const markColor = colorCode(child.attributes.get('color') ?? child.attributes.get('rail') ?? 'gray');
			wrapCells(cellsOf(child, []), columns - 3).forEach((line, i) => {
				const gutter =
					i === 0 && mark !== undefined ? styled(String(mark), markColor) : styled(symbols.bar, rail);
				lines.push(line.length > 0 ? `${gutter}  ${toAnsi(line)}` : gutter);
			});
		}
	}
	walk(screen);
	return lines;
}

const styled = (text: string, style: string) => (style && text ? `\x1b[${style}m${text}\x1b[0m` : text);

function toAnsi(cells: Cell[]): string {
	let out = '';
	for (let start = 0, end = 0; start < cells.length; start = end) {
		while (end < cells.length && cells[end].style === cells[start].style) end++;
		const run = cells.slice(start, end).map((c) => c.char).join('');
		out += styled(run, cells[start].style);
	}
	return out;
}
