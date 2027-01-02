/**
 * Created by Estevao on 15-01-2015.
 *
 * HTML → Markdown conversion behavior lives in test/functional/makemarkdown/cases/. What
 * remains here asserts an object identity the fixture format cannot express.
 */

describe('showdown.Converter', function () {
  'use strict';


  describe('makeMarkdown() escapes literal HTML-like text', function () {
    let converter = new showdown.Converter();

    it('keeps ampersands and angle brackets literal when converting back to Markdown', function () {
      expect(converter.makeMarkdown('<p>Write &amp;lt; to get a less-than sign.</p>')).toBe(
        'Write \\&lt; to get a less-than sign.\n\n'
      );
      expect(converter.makeMarkdown('<p>Type &lt;br&gt; for a line break.</p>')).toBe(
        'Type \\<br> for a line break.\n\n'
      );
    });
  });

  describe('makeMarkdown() parses into an inert document', function () {
    let converter = new showdown.Converter();

    it('should parse untrusted html in an inert document (no script/onerror execution)', function () {
      // parseHTML must not reuse the live ambient document; it parses into an inert
      // document (createHTMLDocument) so <img onerror>/<svg onload> never fire client-side.
      let div = showdown.helper.parseHTML('<img src=x onerror="window.__xss=1">');
      expect(div.ownerDocument).not.toBe(showdown.helper.document);
      // sanity: the markup still parsed and is walkable
      expect(converter.makeMarkdown('<img src=x onerror="window.__xss=1">')).toBe('![](<x>)');
    });

  });
});
