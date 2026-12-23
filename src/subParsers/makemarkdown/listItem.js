/**
 * @file      makemarkdown/listItem.js
 * @summary   Renders a single `<li>` back to a Markdown list item, separating and indenting its block children.
 * @author    Estêvão Soares dos Santos (Tivie) <https://github.com/tivie>
 * @copyright 2018-2026 ShowdownJS
 * @license   MIT
 *
 * A `makeMarkdown.*` DOM-node subparser (HTML→Markdown). Emits `makeMarkdown.listItem.onStart`/`onCapture`/`onEnd`.
 */
showdown.subParser('makeMarkdown.listItem', function (node, options, globals) {
  'use strict';

  let input = node.outerHTML;
  showdown.Event.dispatchStart('makeMarkdown.listItem.onStart', input, options, globals, {_node: node});

  let text = (function () {
    let listItemTxt = '';

    // The converter replaces <pre><code> with a <precode> placeholder before this walk.
    const blockTags = [
      'p', 'blockquote', 'pre', 'precode', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'table', 'ul', 'ol',
      'address', 'article', 'aside', 'details', 'dialog', 'div', 'dl', 'fieldset', 'figcaption', 'figure',
      'footer', 'form', 'header', 'hgroup', 'main', 'menu', 'nav', 'section', 'summary'
    ];

    let children = node.childNodes,
        childrenLenght = children.length;

    for (let i = 0; i < childrenLenght; ++i) {
      let child = children[i];
      if (child.nodeType === 1 && blockTags.indexOf(child.tagName.toLowerCase()) !== -1) {
        // Ignore source whitespace before a block, preserving breaks already emitted by the parser.
        listItemTxt = listItemTxt.replace(/[^\S\n]+$/, '');
        if (listItemTxt !== '' && !/\n$/.test(listItemTxt)) {
          // A tight sublist needs only a line break. Other blocks need a blank line.
          listItemTxt += /^[ou]l$/i.test(child.tagName) ? '\n' : '\n\n';
        }
      }
      listItemTxt += showdown.subParser('makeMarkdown.node')(child, options, globals);
    }
    // Indent continuation lines even when the last child is inline text.
    if (/\n/.test(listItemTxt)) {
      listItemTxt = listItemTxt
        .split('\n')
        .join('\n    ')
        .replace(/^ {4}$/gm, '')
        .replace(/\n\n+/g, '\n\n');
    }
    if (!/\n$/.test(listItemTxt)) {
      listItemTxt += '\n';
    }

    return listItemTxt;
  })();

  let captureEvent = showdown.Event.dispatchCapture('makeMarkdown.listItem.onCapture', input, {
    regexp: null,
    matches: {_wholeMatch: input, _node: node, text: text},
    attributes: null
  }, options, globals);

  let result;
  if (captureEvent.output && captureEvent.output !== '') {
    result = captureEvent.output;
  } else {
    result = captureEvent.matches.text;
  }

  return showdown.Event.dispatchEnd('makeMarkdown.listItem.onEnd', result, options, globals, {_node: node}).output;
});
