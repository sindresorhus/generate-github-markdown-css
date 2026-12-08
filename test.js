import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import postcss from 'postcss';
import {renderMarkdown} from './utilities.js';
import githubMarkdownCss from './index.js';

fs.mkdirSync('dist', {recursive: true});

fs.writeFileSync('dist/auto.css', await githubMarkdownCss());

const rawThemes = await githubMarkdownCss({list: true});

const themes = rawThemes.split('\n');

await Promise.all(themes.map(async theme => {
	fs.writeFileSync(`dist/${theme}.css`, await githubMarkdownCss({light: theme, dark: theme}));
}));

fs.writeFileSync('dist/auto_colorblind.css', await githubMarkdownCss({light: 'light_colorblind', dark: 'dark_colorblind'}));

const fixture = await renderMarkdown();

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, minimal-ui">
<title>GitHub Markdown CSS demo</title>
<link id="theme" rel="stylesheet" href="auto.css">
<body class="markdown-body">
<article class="markdown-body" style="padding: 1em; max-width: 42em; margin: 0px auto;">
${fixture}

<div class="markdown-alert markdown-alert-note" dir="auto">
  <p class="markdown-alert-title" dir="auto"><svg class="octicon octicon-info mr-2" viewBox="0 0 16 16" version="1.1" width="16" height="16" aria-hidden="true"><path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path></svg>Note</p>
  <p dir="auto">Highlights information that users should take into account, even when skimming.</p>
</div>

</article>
<select style="position: fixed; top: 1em; right: 1em; font-size: 16px;"
				onchange="theme.href=this.value">
	<option value="auto.css">auto</option>
	<option value="auto_colorblind.css">auto_colorblind</option>
	${themes.map(theme => `<option value="${theme}.css">${theme}</option>`).join('\n')}
</select>
</body>
</html>
`;

fs.writeFileSync('dist/index.html', html);

// Demonstrate theme variable files switching with base css
fs.mkdirSync('dist/vars', {recursive: true});

fs.writeFileSync('dist/vars/base.css', await githubMarkdownCss({onlyStyles: true}));
fs.writeFileSync('dist/vars/auto-vars.css', await githubMarkdownCss({onlyVariables: true}));
fs.writeFileSync('dist/vars/auto_colorblind-vars.css', await githubMarkdownCss({light: 'light_colorblind', dark: 'dark_colorblind', onlyVariables: true}));

await Promise.all(themes.map(async theme => {
	fs.writeFileSync(`dist/vars/${theme}-vars.css`, await githubMarkdownCss({light: theme, dark: theme, onlyVariables: true}));
}));

const htmlVars = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, minimal-ui">
<title>GitHub Markdown CSS demo</title>
<link id="base" rel="stylesheet" href="base.css">
<link id="theme" rel="stylesheet" href="auto-vars.css">
<body class="markdown-body">
<article class="markdown-body" style="padding: 1em; max-width: 42em; margin: 0px auto;">
${fixture}

<div class="markdown-alert markdown-alert-note" dir="auto">
  <p class="markdown-alert-title" dir="auto"><svg class="octicon octicon-info mr-2" viewBox="0 0 16 16" version="1.1" width="16" height="16" aria-hidden="true"><path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path></svg>Note</p>
  <p dir="auto">Highlights information that users should take into account, even when skimming.</p>
</div>

</article>
<select style="position: fixed; top: 1em; right: 1em; font-size: 16px;"
				onchange="theme.href=this.value">
	<option value="auto-vars.css">auto</option>
	<option value="auto_colorblind-vars.css">auto_colorblind</option>
	${themes.map(theme => `<option value="${theme}-vars.css">${theme}</option>`).join('\n')}
</select>
</body>
</html>
`;

fs.writeFileSync('dist/vars/index.html', htmlVars);

test('transparentBackground - auto mode', async () => {
	const css = await githubMarkdownCss({transparentBackground: true});
	assert.ok(css.includes('--bgColor-default: transparent'), 'should set --bgColor-default to transparent in auto mode');
});

test('transparentBackground - single mode inlines transparent', async () => {
	const css = await githubMarkdownCss({light: 'light', dark: 'light', transparentBackground: true});
	assert.ok(css.includes('background-color: transparent'), 'should inline transparent as background-color');
});

test('transparentBackground - single mode with preserveVariables', async () => {
	const css = await githubMarkdownCss({light: 'dark', dark: 'dark', transparentBackground: true, preserveVariables: true});
	assert.ok(css.includes('--bgColor-default: transparent'), 'should set --bgColor-default to transparent');
});

test('transparentBackground - onlyVariables', async () => {
	const css = await githubMarkdownCss({transparentBackground: true, onlyVariables: true});
	assert.ok(css.includes('--bgColor-default: transparent'), 'should set --bgColor-default to transparent');
});

function getEffectiveLinkDeclarations(css) {
	const declarations = {};
	const root = postcss.parse(css);
	root.walkRules(rule => {
		if (rule.selectors.includes('.markdown-body a')) {
			rule.walkDecls(decl => {
				declarations[decl.prop] = decl.value;
			});
		}
	});
	return declarations;
}

test('link underline styles are included and not overridden', async () => {
	const css = await githubMarkdownCss();
	const declarations = getEffectiveLinkDeclarations(css);
	assert.equal(declarations['text-decoration'], 'underline', 'final text-decoration for .markdown-body a should be underline');
	assert.ok(declarations['text-underline-offset'], 'should include underline offset');
});

test('link underline styles in onlyStyles mode', async () => {
	const css = await githubMarkdownCss({onlyStyles: true});
	const declarations = getEffectiveLinkDeclarations(css);
	assert.equal(declarations['text-decoration'], 'underline', 'final text-decoration for .markdown-body a should be underline in onlyStyles mode');
	assert.ok(declarations['text-underline-offset'], 'should include underline offset in onlyStyles mode');
});

test('no link underline styles in onlyVariables mode', async () => {
	const css = await githubMarkdownCss({onlyVariables: true});
	assert.ok(!css.includes('text-underline-offset'), 'should not include link styles in onlyVariables mode');
});

test('no transparentBackground by default', async () => {
	const css = await githubMarkdownCss();
	assert.ok(!css.includes('--bgColor-default: transparent'), 'should not have transparent background by default');
});

test('all referenced CSS variables are defined in auto mode', async () => {
	const css = await githubMarkdownCss();
	const root = postcss.parse(css);
	const defined = new Set();
	const used = new Set();
	root.walkDecls(decl => {
		if (decl.prop.startsWith('--')) {
			defined.add(decl.prop);
		}

		for (const match of decl.value.matchAll(/var\((--[-\w]+)/g)) {
			used.add(match[1]);
		}
	});
	const missing = [...used].filter(variable => !defined.has(variable));
	assert.deepEqual(missing, [], `undefined CSS variables: ${missing.join(', ')}`);
});

test('all CSS variables are resolved in single mode', async () => {
	const css = await githubMarkdownCss({light: 'light', dark: 'light'});
	assert.ok(!css.includes('var(--'), 'single mode should not contain unresolved var(--...)');
});
