// remark-math leaves `.math-inline` / `.math-display` elements holding TeX; turn each into native MathML
import { visit } from 'unist-util-visit';
import { fromHtml } from 'hast-util-from-html';
import temml from 'temml';

const has = (node, cls) => (node.properties?.className ?? []).includes(cls);

export default function rehypeTemml(options = {}) {
  return (tree) => {
    visit(tree, 'element', (node) => {
      const inline = has(node, 'math-inline');
      const display = has(node, 'math-display');
      if (!inline && !display) return;
      const tex = node.children.map((c) => c.value ?? '').join('');
      const html = temml.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        macros: options.macros,
      });
      const math = fromHtml(html, { fragment: true }).children;
      node.tagName = 'span';
      node.properties = { className: [display ? 'math-block' : 'math-in'] };
      node.children = math;
    });
  };
}
