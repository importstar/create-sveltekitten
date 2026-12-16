import { replaceText } from './helpers.js';
// 2.5.1: since 2.3.0 the OpenAPI step of scripts/check.sh calls openapi-typescript directly, which
// `bash scripts/check.sh` could not find: only a package manager puts node_modules/.bin on PATH.
const CD = 'cd "$(dirname "$0")/.."\n';
const ADD_PATH = `# bash does not look here by itself, only \`bun run\` and \`pnpm run\` do.
export PATH="$PWD/node_modules/.bin:$PATH"
`;
const codemod = {
    from: '2.5.0',
    to: '2.5.1',
    transforms: [
        {
            file: 'scripts/check.sh',
            template: 'ssr',
            ssrMode: 'openapi',
            transform: replaceText(CD, CD + ADD_PATH)
        }
    ]
};
export default codemod;
