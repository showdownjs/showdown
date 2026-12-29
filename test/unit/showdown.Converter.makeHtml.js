/**
 * Created by Tivie on 15-01-2015.
 *
 * makeHtml() coverage that a fixture cannot express. Per-option conversion behavior lives in
 * test/functional/makehtml/cases/features.testsuite.json (and the spec suites); what remains
 * here asserts invocation counts, thrown errors, post-conversion accessor state, and the one
 * option whose effect the functional harness normalizes away (see omitExtraWLInCodeBlocks).
 */


describe('showdown.Converter', function () {
  'use strict';

  describe('Converter.options extensions', function () {
    let runCount;
    showdown.extension('testext', function () {
      return [{
        type: 'output',
        filter: function (text) {
          runCount = runCount + 1;
          return text;
        }
      }];
    });

    let converter = new showdown.Converter({extensions: ['testext']});

    it('output extensions should run once', function () {
      runCount = 0;
      converter.makeHtml('# testext');
      expect(runCount).toBe(1);
    });
  });

  describe('makeHtml() with option omitExtraWLInCodeBlocks', function () {
    // Deliberately NOT a fixture: the option's only effect is the trailing newline before
    // `</code>`, and the functional harness prettifies both sides with diffable-html, which
    // re-indents `<pre><code>` content and normalizes that newline away. A fixture would
    // therefore pass identically with the option on or off.
    let converter = new showdown.Converter({omitExtraWLInCodeBlocks: true}),
        text = 'var foo = bar;',
        html = converter.makeHtml('    ' + text);
    it('should omit extra line after code tag', function () {
      let expectedHtml = '<pre><code>' + text + '</code></pre>';
      expect(html).toBe(expectedHtml);
    });
  });

  describe('makeHtml() with option headerIds', function () {
    it('should throw a TypeError for an invalid headerIds value', function () {
      expect(function () {
        new showdown.Converter({ headerIds: 3 });
      }).toThrow();
    });
  });

  describe('makeHtml() with option metadata', function () {
    let converter = new showdown.Converter(),
        text1 =
          '---SIMPLE\n' +
          'foo: bar\n' +
          'baz: bazinga\n' +
          '---\n',
        text2 =
          '---TIVIE\n' +
          'a: b\n' +
          'c: 123\n' +
          '---\n';

    it('should correctly set metadata', function () {
      converter.setOption('metadata', true);

      let expectedHtml = '',
          expectedObj = {foo: 'bar', baz: 'bazinga'},
          expectedRaw = 'foo: bar\nbaz: bazinga',
          expectedFormat = 'SIMPLE';
      expect(converter.makeHtml(text1)).toBe(expectedHtml);
      expect(converter.getMetadata()).toEqual(expectedObj);
      expect(converter.getMetadata(true)).toBe(expectedRaw);
      expect(converter.getMetadataFormat()).toBe(expectedFormat);
    });

    it('consecutive calls should reset metadata', function () {
      converter.makeHtml(text2);
      let expectedObj = {a: 'b', c: '123'},
          expectedRaw = 'a: b\nc: 123',
          expectedFormat = 'TIVIE';
      expect(converter.getMetadata()).toEqual(expectedObj);
      expect(converter.getMetadata(true)).toBe(expectedRaw);
      expect(converter.getMetadataFormat()).toBe(expectedFormat);
    });

    it('reads top-level TOML fields and keeps the entire front matter for a TOML parser', function () {
      let conv = new showdown.Converter({metadata: true}),
          raw = [
            '# A Hugo post',
            'title = "A #1 = \\"B\\" & $5 ¨" # comment',
            'slug=\'a\\b#c\'',
            'draft = false',
            'date = 2026-01-05T09:30:00+01:00',
            'updated = 2026-01-05 10:00:00',
            'tags = ["x", "y"]',
            'weight = 0',
            '[params]',
            'title = "nested"'
          ].join('\n');
      expect(conv.makeHtml('+++  \r\n' + raw + '\r\n+++ \r\n**Post**')).toBe('<p><strong>Post</strong></p>');
      expect(conv.getMetadataFormat()).toBe('toml');
      expect(conv.getMetadata(true)).toBe(raw);
      expect(conv.getMetadata()).toEqual({
        title: 'A #1 = &quot;B&quot; &amp; $5 ¨',
        slug: 'a\\b#c',
        draft: 'false',
        date: '2026-01-05T09:30:00+01:00',
        updated: '2026-01-05 10:00:00',
        weight: '0'
      });
      expect(conv.makeHtml('Next')).toBe('<p>Next</p>');
      expect(conv.getMetadata()).toEqual({});
      expect(conv.getMetadataFormat()).toBe('');
    });

    it('honors metadata capture edits for a TOML block ending at EOF', function () {
      let conv = new showdown.Converter({metadata: true});
      conv.listen('makehtml.metadata.onCapture', function (event) {
        expect(event.matches.format).toBe('toml');
        expect(event.matches.text).toBe('title = "Before"');
        event.matches.text = 'title = "After"';
        return event;
      });
      expect(conv.makeHtml('+++\ntitle = "Before"\n+++')).toBe('');
      expect(conv.getMetadata()).toEqual({title: 'After'});
      expect(conv.getMetadata(true)).toBe('title = "After"');
    });

    it('keeps unsupported escapes raw without dropping later fields', function () {
      let conv = new showdown.Converter({metadata: true}),
          raw = 'name = "bad\\q"\ntitle = "a\\u0026b"\nempty = ""';
      conv.makeHtml('+++\n' + raw + '\n+++');
      expect(conv.getMetadata(true)).toBe(raw);
      expect(conv.getMetadata()).toEqual({title: 'a&amp;b', empty: ''});
    });

    it('preserves descriptive format tags on colon-delimited metadata', function () {
      let conv = new showdown.Converter({metadata: true});
      conv.makeHtml('---toml\ntitle: Legacy\n---');
      expect(conv.getMetadataFormat()).toBe('toml');
      expect(conv.getMetadata()).toEqual({title: 'Legacy'});
    });

    it('closes empty TOML front matter at the first delimiter', function () {
      let conv = new showdown.Converter({metadata: true}),
          body = 'Text\n\n+++\nmore\n+++';
      expect(conv.makeHtml('+++\n+++\n' + body)).toBe(new showdown.Converter().makeHtml(body));
      expect(conv.getMetadataFormat()).toBe('toml');
      expect(conv.getMetadata(true)).toBe('');
    });

    it('leaves non-fences, indented code, later blocks and unterminated blocks alone', function () {
      let conv = new showdown.Converter({metadata: true}),
          plain = new showdown.Converter(),
          block = '+++\ntitle = "Hello"\n+++';
      ['++++\nx\n+++', '+++title\nx\n+++', '+++\nx\n+++end', '    +++\n    x\n    +++',
        'Text\n\n' + block, '+++\nx'].forEach(function (input) {
        expect(conv.makeHtml(input)).toBe(plain.makeHtml(input));
        expect(conv.getMetadataFormat()).toBe('');
      });
      expect(plain.makeHtml(block)).toContain('+++');
    });

    it('keeps field-like lines in multiline TOML values out of the document head', function () {
      let conv = new showdown.Converter({metadata: true}),
          raw = 'description = """\ntitle = "not a field"\n"""\nlang = "en"';
      conv.makeHtml('+++\n' + raw + '\n+++');
      expect(conv.getMetadata()).toEqual({lang: 'en'});
      expect(conv.getMetadata(true)).toBe(raw);
    });
  });
});
