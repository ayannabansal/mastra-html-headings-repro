# @mastra/rag: the html `headers` strategy drops text that is not a sibling of the heading

`MDocument.fromHTML(html).chunk({ strategy: 'html', headers })` collects the
text for each heading only from that heading's sibling elements. Text is
silently left out of every chunk when:

- the heading is wrapped in another element, such as `<header><h1>…</h1></header>`
  or `<div class="title"><h1>…</h1></div>`;
- the text comes before the first heading.

No model or network calls are needed.

## Run

```
npm install
node repro.mjs
```

## Output (@mastra/rag 2.8.3, Node v26.8.2)

```
OK     CONTROL  headings and text are siblings
         html:    <h1>Guide</h1><p>alpha</p><h2>Setup</h2><p>bravo</p>
         chunk:   "alpha" {"title":"Guide"}
         chunk:   "bravo" {"section":"Setup"}
         missing: (nothing)
WRONG  BUG      heading inside <header>
         html:    <article><header><h1>Guide</h1></header><p>alpha</p><h2>Setup</h2><p>bravo</p></article>
         chunk:   "" {"title":"Guide"}
         chunk:   "bravo" {"section":"Setup"}
         missing: alpha
WRONG  BUG      heading inside a <div>
         html:    <div class="title"><h1>Guide</h1></div><div class="content"><p>alpha</p><p>bravo</p></div>
         chunk:   "" {"title":"Guide"}
         missing: alpha, bravo
WRONG  BUG      text before the first heading
         html:    <p>alpha</p><h1>Guide</h1><p>bravo</p>
         chunk:   "bravo" {"title":"Guide"}
         missing: alpha
WRONG  BUG      section body in a sibling container
         html:    <section><h2>Setup</h2></section><section><p>alpha</p></section><h2>Usage</h2><p>bravo</p>
         chunk:   "" {"section":"Setup"}
         chunk:   "bravo" {"section":"Usage"}
         missing: alpha
```

## Cause

`HTMLHeaderTransformer.splitText` in
`packages/rag/src/document/transformers/html.ts` loops over
`header.parentNode.childNodes` and collects the nodes that follow the heading
until the next heading. Anything outside the heading's own parent is never
visited.
