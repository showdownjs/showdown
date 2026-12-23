/**
 * Created by Estevao on 08-06-2015.
 */
var bootstrap = require('./makemarkdown.bootstrap.js'),
    showdown = bootstrap.showdown,
    assertion = bootstrap.assertion,
    issues = bootstrap.getTestSuite('test/functional/makemarkdown/cases/features/issues/'),
    ghMentions = bootstrap.getTestSuite('test/functional/makemarkdown/cases/features/ghMentions/'),
    emoji = bootstrap.getTestSuite('test/functional/makemarkdown/cases/features/emoji/'),
    ellipsis = bootstrap.getTestSuite('test/functional/makemarkdown/cases/features/ellipsis/'),
    footnotes = bootstrap.getTestSuite('test/functional/makemarkdown/cases/features/footnotes/'),
    fallback = bootstrap.getTestSuite('test/functional/makemarkdown/cases/features/fallback/');

describe('makeMarkdown() features testsuite', function () {
  'use strict';

  describe('issues', function () {
    // issue fixtures assert full markdown emission, so run with the reverse features enabled
    var converter = new showdown.Converter({
      strikethrough: true, tables: true, tasklists: true, underline: true, parseImgDimensions: true
    });
    for (var i = 0; i < issues.length; ++i) {
      it(issues[i].name.replace(/-/g, ' '), assertion(issues[i], converter));
    }

    it.each([
      ['<ul><li>Step one<p>Details here.</p></li></ul>', '- Step one\n\n    Details here.'],
      ['<ul><li>Step one<p>Details</p>Next</li></ul>', '- Step one\n\n    Details\n\n    Next'],
      ['<ol><li>Step <em>one</em><p>Details</p></li></ol>', '1. Step *one*\n\n    Details'],
      ['<ul><li>Step one<blockquote><p>Quoted</p></blockquote></li></ul>', '- Step one\n\n    > Quoted'],
      ['<ul><li>Step one<pre><code>code()</code></pre></li></ul>', '- Step one\n\n    ```\n    code()\n    ```'],
      ['<ul><li>Step one<pre>plain</pre></li></ul>', '- Step one\n\n    <pre>plain</pre>'],
      ['<ul><li>Step one<h2>Title</h2></li></ul>', '- Step one\n\n    ## Title'],
      ['<ul><li>Step one<hr></li></ul>', '- Step one\n\n    ---'],
      ['<ul><li>Step one<div>Details</div></li></ul>', '- Step one\n\n    <div>Details</div>'],
      ['<ul><li>Step one<table><tr><th>Key</th></tr></table></li></ul>', '- Step one\n\n    | Key |\n    | --- |'],
      ['<ul><li>Step one\n<p>Details</p></li></ul>', '- Step one\n\n    Details'],
      ['<ul><li>Step one   <p>Details</p></li></ul>', '- Step one\n\n    Details'],
      ['<ul><li>   <p>First</p></li></ul>', '- First'],
      ['<ul><li><p>First</p><p>Second</p></li></ul>', '- First\n\n    Second'],
      ['<ul><li>Step one<br><p>Details</p></li></ul>', '- Step one  \n    Details'],
      ['<ul><li>Step one<ul><li>Nested</li></ul></li></ul>', '- Step one\n    - Nested'],
      ['<ul><li>Step one<ol><li>Nested</li></ol></li></ul>', '- Step one\n    1. Nested']
    ])('#1115 separates list item blocks in %s', function (html, expected) {
      expect(converter.makeMarkdown(html)).toBe(expected + '\n\n');
    });
  });

  describe('ghMentions', function () {
    var converter = new showdown.Converter({ ghMentions: true });
    for (var i = 0; i < ghMentions.length; ++i) {
      it(ghMentions[i].name.replace(/-/g, ' '), assertion(ghMentions[i], converter));
    }
  });

  describe('emoji', function () {
    var converter = new showdown.Converter({ emoji: true });
    for (var i = 0; i < emoji.length; ++i) {
      it(emoji[i].name.replace(/-/g, ' '), assertion(emoji[i], converter));
    }
  });

  describe('ellipsis', function () {
    var converter = new showdown.Converter({ ellipsis: true });
    for (var i = 0; i < ellipsis.length; ++i) {
      it(ellipsis[i].name.replace(/-/g, ' '), assertion(ellipsis[i], converter));
    }
  });

  describe('footnotes', function () {
    var converter = new showdown.Converter({ footnotes: true });
    for (var i = 0; i < footnotes.length; ++i) {
      it(footnotes[i].name.replace(/-/g, ' '), assertion(footnotes[i], converter));
    }
  });

  describe('raw HTML fallback (feature disabled)', function () {
    // every non-standard feature is turned off, so each construct falls back to raw HTML
    // (or, for emoji/ellipsis, to literal pass-through)
    var converter = new showdown.Converter({
      strikethrough: false, tables: false, tasklists: false,
      underline: false, parseImgDimensions: false, ghCodeBlocks: false,
      emoji: false, ellipsis: false
    });
    for (var i = 0; i < fallback.length; ++i) {
      it(fallback[i].name.replace(/-/g, ' '), assertion(fallback[i], converter));
    }
  });
});
