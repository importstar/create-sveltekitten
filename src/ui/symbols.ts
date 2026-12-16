// The Linux console and the old Windows console have no glyphs for these shapes.
const unicode =
	process.platform === 'win32'
		? Boolean(process.env.WT_SESSION || process.env.TERM_PROGRAM || process.env.ConEmuTask) ||
			process.env.TERM === 'xterm-256color'
		: process.env.TERM !== 'linux';

const pick = (shape: string, ascii: string) => (unicode ? shape : ascii);

export const symbols = {
	bar: pick('│', '|'),
	barStart: pick('┌', 'T'),
	barEnd: pick('└', '—'),
	dash: pick('─', '-'),
	cornerTop: pick('╮', '+'),
	cornerBottom: pick('╯', '+'),
	tee: pick('├', '+'),
	active: pick('◆', '*'),
	submitted: pick('◇', 'o'),
	cancelled: pick('■', 'x'),
	error: pick('▲', '!'),
	on: pick('●', '>'),
	off: pick('○', ' '),
	info: pick('●', '•'),
	spin: unicode ? ['◒', '◐', '◓', '◑'] : ['-', '\\', '|', '/']
};
