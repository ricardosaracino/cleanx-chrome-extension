import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { ESLint } from 'eslint';
import { format, getFileInfo, resolveConfig } from 'prettier';

const eslint = new ESLint({ fix: true });

async function checkFormatting(filePath: string, input: string, expected: string) {
  const options = {
    ...(await resolveConfig(filePath, { editorconfig: true })),
    filepath: resolve(filePath),
  };
  assert.equal(options.printWidth, 100);
  assert.equal(options.tabWidth, 2);
  assert.equal(options.useTabs, false);
  assert.equal(options.endOfLine, 'lf');
  assert.equal(await format(input, options), expected);
  assert.equal(await format(expected, options), expected);

  const [fixed] = await eslint.lintText(input, { filePath });
  assert.deepEqual(fixed?.messages, []);
  assert.equal(fixed.output, expected);
}

test('merges and sorts TypeScript imports, preserves side effects and adds braces', async () => {
  await checkFormatting(
    'src/example.ts',
    [
      'import {last,alpha} from "z"',
      'import {run} from "a"',
      'import {beta} from "z"',
      'import "./second"',
      'import "./first"',
      'export function example() {',
      '\tif(alpha) return run("yes"); else return {beta,last}',
      '}',
    ].join('\r\n'),
    `import { run } from 'a';
import { alpha, beta, last } from 'z';
import './second';
import './first';

export function example() {

  if (alpha) {
    return run('yes');
  } else {
    return { beta, last };
  }
}
`,
  );
});

test('pads JavaScript blocks while keeping comments with their statements', async () => {
  const expected = `export function load(input) {

  // Read the original value.
  const text = input.read(); // Keep this inline.

  try {

    return JSON.parse(text);

  } catch {

    return null;

  } finally {

    input.close();
  }
}
`;
  await checkFormatting('scripts/example.mjs', expected.replaceAll('\n\n', '\n'), expected);
});

test('removes blank lines between imports and preserves comments and side-effect order', async () => {
  const imports = [
    `import './setup';`,
    `// Install hooks after setup.\nimport './hooks';`,
    `import './app';`,
  ];
  const body = '\n\nexport const value = 1;\n';
  const input = imports.join('\n\n') + body;
  const expected = imports.join('\n') + body;
  for (const filePath of ['scripts/example.mjs', 'src/example.ts', 'tests/example.test.ts']) {
    const [fixed] = await eslint.lintText(input, { filePath });
    assert.deepEqual(fixed?.messages, []);
    assert.equal(fixed.output, expected);
  }
});

test('keeps other test and HTML spacing while checking code and HTML attributes', async () => {
  const filePath = 'src/ui/example.html';
  for (const file of [filePath, 'src/example.spec.ts', 'tests/support/example.ts']) {
    const info = await getFileInfo(file, { ignorePath: '.prettierignore' });
    assert.equal(info.ignored, true);
    const config = await eslint.calculateConfigForFile(file);
    assert.equal(config?.rules?.['prettier/prettier'], undefined);
  }
  const [code] = await eslint.lintText('const unused = 1;', {
    filePath: 'tests/support/example.ts',
  });
  assert.ok(
    code?.messages.some((message) => message.ruleId === '@typescript-eslint/no-unused-vars'),
  );

  const input =
    '<!doctype html><html lang="en"><head><title>Test</title></head><body>\n\n    <img  src=logo.png />\n\n</body></html>';
  const [html] = await eslint.lintText(input, { filePath });
  assert.equal(html?.output, input.replace('src=logo.png', 'src="logo.png"'));
  assert.deepEqual(
    html.messages.map((message) => message.ruleId),
    ['html/require-img-alt'],
  );
});
