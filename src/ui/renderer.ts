import { createRenderer, type Renderer } from 'svelte/renderer';

/**
 * A Svelte custom renderer for the terminal. Components build this tree instead of a DOM, and
 * paint.ts turns it into text. Two elements mean something to paint.ts:
 *
 *   <row mark="◆" color="cyan" rail="cyan">   a line; `mark` sits in the left gutter
 *   <span color="green" dim inverse strikethrough>   styled text inside a row
 */
export interface FragmentNode {
	type: 'fragment';
	parent: ParentNode | null;
	children: ChildNode[];
	/** Set on the fragment a component is mounted into: called after every change below it. */
	onchange?: () => void;
}

export interface ElementNode {
	type: 'element';
	name: string;
	parent: ParentNode | null;
	children: ChildNode[];
	attributes: Map<string, unknown>;
	listeners: Map<string, Set<(event: unknown) => void>>;
}

export interface TextNode {
	type: 'text';
	parent: ParentNode | null;
	data: string;
}

export interface CommentNode {
	type: 'comment';
	parent: ParentNode | null;
	data: string;
}

export type ParentNode = FragmentNode | ElementNode;
export type ChildNode = ElementNode | TextNode | CommentNode;
type AnyNode = ParentNode | ChildNode;

const childrenOf = (node: AnyNode): ChildNode[] => ('children' in node ? node.children : []);

function changed(node: AnyNode) {
	let root = node;
	while (root.parent) root = root.parent;
	if (root.type === 'fragment') root.onchange?.();
}

function detach(node: ChildNode) {
	const parent = node.parent;
	if (!parent) return;
	parent.children.splice(parent.children.indexOf(node), 1);
	node.parent = null;
	changed(parent);
}

type Nodes = {
	fragment: FragmentNode;
	element: ElementNode;
	text: TextNode;
	comment: CommentNode;
};

const renderer: Renderer<Nodes> = createRenderer<Nodes>({
	createFragment: () => ({ type: 'fragment', parent: null, children: [] }),
	createElement: (name) => ({
		type: 'element',
		name,
		parent: null,
		children: [],
		attributes: new Map(),
		listeners: new Map()
	}),
	createText: (data) => ({ type: 'text', parent: null, data }),
	createComment: (data) => ({ type: 'comment', parent: null, data }),

	getNodeType: (node) => node.type,
	getText: (node) => node.data,
	setText(node, text) {
		node.data = text;
		changed(node);
	},

	// Svelte types attributes as strings but sets and compares the raw values.
	getAttribute: (element, name) => (element.attributes.get(name) ?? null) as string | null,
	hasAttribute: (element, name) => element.attributes.has(name),
	setAttribute(element, name, value) {
		element.attributes.set(name, value);
		changed(element);
	},
	removeAttribute(element, name) {
		element.attributes.delete(name);
		changed(element);
	},

	insert(parent, node, anchor) {
		for (const child of node.type === 'fragment' ? [...node.children] : [node]) {
			detach(child);
			const index = anchor ? parent.children.indexOf(anchor) : parent.children.length;
			parent.children.splice(index, 0, child);
			child.parent = parent;
		}
		changed(parent);
	},
	remove: detach,

	getParent: (node) => node.parent,
	getFirstChild: (node) => childrenOf(node)[0] ?? null,
	getLastChild: (node) => childrenOf(node).at(-1) ?? null,
	getNextSibling(node) {
		if (!node.parent) return null;
		const siblings = node.parent.children;
		return siblings[siblings.indexOf(node) + 1] ?? null;
	},

	addEventListener(element, type, handler) {
		const handlers = element.listeners.get(type) ?? new Set();
		handlers.add(handler);
		element.listeners.set(type, handlers);
	},
	removeEventListener(element, type, handler) {
		element.listeners.get(type)?.delete(handler);
	}
});

export default renderer;

/** Calls every `on<type>` listener below `node`. A terminal has no focus, so all of them hear it. */
export function dispatch(node: ParentNode, type: string, event: unknown) {
	for (const child of [...node.children]) {
		if (child.type !== 'element') continue;
		for (const handler of [...(child.listeners.get(type) ?? [])]) handler(event);
		dispatch(child, type, event);
	}
}
