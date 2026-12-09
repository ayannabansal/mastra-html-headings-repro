// @mastra/rag html strategy with `headers`: body text is dropped when it is
// not a sibling of the heading element. No model or network calls.
import { MDocument } from '@mastra/rag';

const headers = [['h1', 'title'], ['h2', 'section']];
const BODY_WORDS = ['alpha', 'bravo', 'charlie'];

async function run(label, html) {
  const chunks = await MDocument.fromHTML(html).chunk({ strategy: 'html', headers });
  const allText = chunks.map(c => c.text).join(' ');
  const missing = BODY_WORDS.filter(w => html.includes(w) && !allText.includes(w));
  console.log(`${missing.length === 0 ? 'OK   ' : 'WRONG'}  ${label}`);
  console.log(`         html:    ${html}`);
  for (const c of chunks) {
    const { xpath, ...meta } = c.metadata;
    console.log(`         chunk:   ${JSON.stringify(c.text)} ${JSON.stringify(meta)}`);
  }
  console.log(`         missing: ${missing.length ? missing.join(', ') : '(nothing)'}`);
}

await run(
  'CONTROL  headings and text are siblings',
  '<h1>Guide</h1><p>alpha</p><h2>Setup</h2><p>bravo</p>',
);
await run(
  'BUG      heading inside <header>',
  '<article><header><h1>Guide</h1></header><p>alpha</p><h2>Setup</h2><p>bravo</p></article>',
);
await run(
  'BUG      heading inside a <div>',
  '<div class="title"><h1>Guide</h1></div><div class="content"><p>alpha</p><p>bravo</p></div>',
);
await run(
  'BUG      text before the first heading',
  '<p>alpha</p><h1>Guide</h1><p>bravo</p>',
);
await run(
  'BUG      section body in a sibling container',
  '<section><h2>Setup</h2></section><section><p>alpha</p></section><h2>Usage</h2><p>bravo</p>',
);
