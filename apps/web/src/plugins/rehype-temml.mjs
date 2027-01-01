// remark-math leaves `.math-inline` / `.math-display` elements holding TeX; turn each into native MathML.
// display math arrives wrapped in <pre><code>, which would hand it the code font size and margins, so the
// wrapper goes and the equation becomes a block of its own:
//   <div class="math-block [continues]"><div class="math-scroll"><math/></div><span class="eq-no">(12)</span></div>
// the scroller lets a wide equation scroll without clipping its number, which hangs in the margin column.
// `continues` marks an equation whose sentence carries on in the next paragraph ("..., sehingga"), so the gap
// after it can close up
import { visit } from 'unist-util-visit';
import { fromHtml } from 'hast-util-from-html';
import temml from 'temml';

const has = (node, cls) => (node.properties?.className ?? []).includes(cls);
const text = (node) => (node.type === 'text' ? node.value : (node.children ?? []).map(text).join(''));

// `\tag{12}` is taken out of the TeX and set by us; `\tag*{...}` keeps its text without parentheses
const TAG = /\\tag(\*?)\s*\{([^{}]*)\}/;

const render = (tex, displayMode, macros) =>
  fromHtml(temml.renderToString(tex, { displayMode, throwOnError: false, macros }), { fragment: true }).children;

export default function rehypeTemml(options = {}) {
  return (tree) => {
    visit(tree, 'element', (node, index, parent) => {
      // display math: the <pre> (or a bare .math-display) is replaced in place
      const code = node.tagName === 'pre' && node.children.find((c) => c.type === 'element' && has(c, 'math-display'));
      const bare = has(node, 'math-display') && parent?.tagName !== 'pre';
      if (code || bare) {
        let tex = text(code || node);
        const tag = tex.match(TAG);
        if (tag) tex = tex.replace(TAG, '');
        const children = [{ type: 'element', tagName: 'div', properties: { className: ['math-scroll'] }, children: render(tex, true, options.macros) }];
        if (tag) children.push({ type: 'element', tagName: 'span', properties: { className: ['eq-no'] }, children: [{ type: 'text', value: tag[1] ? tag[2] : `(${tag[2]})` }] });
        parent.children[index] = { type: 'element', tagName: 'div', properties: { className: ['math-block'] }, children };
        return 'skip';
      }
      if (has(node, 'math-inline')) {
        node.tagName = 'span';
        node.properties = { className: ['math-in'] };
        node.children = render(text(node), false, options.macros);
        return 'skip';
      }
    });

    // an equation the sentence runs on from: the next paragraph opens in lower case or with a comma
    // every parent, the root too (it holds the top-level paragraphs), not only elements
    visit(tree, (node) => Array.isArray(node.children), (node) => {
      // a wrapper made below holds exactly the pair it was made for; don't wrap it again
      if (has(node, 'math-nobr') || has(node, 'math-in')) return 'skip';
      // punctuation right after inline math stays on its line: "t₀." never breaks before the full stop
      for (let i = 0; i < node.children.length - 1; i++) {
        const [math, after] = [node.children[i], node.children[i + 1]];
        const punct = has(math, 'math-in') && after.type === 'text' && after.value.match(/^[.,;:!?)\]’”]+/u);
        if (!punct) continue;
        after.value = after.value.slice(punct[0].length);
        node.children[i] = { type: 'element', tagName: 'span', properties: { className: ['math-nobr'] }, children: [math, { type: 'text', value: punct[0] }] };
      }

      const kids = node.children.filter((c) => c.type === 'element');
      kids.forEach((kid, i) => {
        const next = kids[i + 1];
        if (!has(kid, 'math-block') || next?.tagName !== 'p') return;
        if (/^\s*[\p{Ll},;:.)]/u.test(text(next))) kid.properties.className.push('continues');
      });
    });
  };
}
