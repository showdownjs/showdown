/**
 * @file      makehtml/metadata.js
 * @summary   Parses a document front-matter metadata block at the top of the document, gated by `metadata`.
 * @author    Estêvão Soares dos Santos (Tivie) <https://github.com/tivie>
 * @copyright 2018-2026 ShowdownJS
 * @license   MIT
 *
 * Extracts the metadata block, records its parsed key/values into `globals.metadata` (consumed by
 * `completeHTMLDocument`) and exposes the format tag and body. Emits the `makehtml.metadata.*`
 * event family.
 */
showdown.subParser('makehtml.metadata', function (text, options, globals) {
  'use strict';

  if (!options.metadata) {
    return text;
  }

  let startEvent = showdown.Event.dispatchStart('makehtml.metadata.onStart', text, options, globals);
  text = startEvent.output;

  // A +++ line closes the block, including an empty one. Try the empty case first
  // so a later +++ line in the Markdown body cannot extend an empty block.
  const tomlFence = /^\n*\+\+\+[ \t]*\n(?:([\s\S]*?)\n)??\+\+\+[ \t]*\n/;

  /**
   * Expose simple top-level TOML scalars as strings, as for key: value metadata.
   * Tables and compound values belong to the raw API, not the HTML head.
   * @param {string} content
   */
  function parseTomlFields (content) {
    let multiline = '';
    for (let line of content.split('\n')) {
      line = line.trim();
      if (multiline) {
        if (line.includes(multiline)) {
          multiline = '';
        }
        continue;
      }
      // All assignments after the first table header belong to a table.
      if (line.startsWith('[')) {
        break;
      }
      let field = /^([A-Za-z0-9_-]+)\s*=\s*(.*)$/.exec(line);
      if (!field) {
        continue;
      }
      let value = field[2];
      if (/^(?:"""|''')/.test(value)) {
        let delimiter = value.slice(0, 3);
        if (!value.includes(delimiter, 3)) {
          multiline = delimiter;
        }
        continue;
      }
      // Keep # and = inside quotes. Comments start outside the value.
      let scalar = /^("(?:[^"\\]|\\.)*"|'[^']*'|true|false|[+\d-][\w.:+-]*(?: \d\d:\d\d:[\d.Z:+-]+)?)\s*(?:#.*)?$/.exec(value);
      if (!scalar) {
        continue;
      }
      value = scalar[1];
      if (value[0] === '"') {
        // Basic strings share JSON's common escapes. Leave unsupported escapes
        // in the raw block rather than throwing during Markdown conversion.
        try {
          value = JSON.parse(value);
        } catch {
          continue;
        }
      } else if (value[0] === '\'') {
        value = value.slice(1, -1);
      }
      globals.metadata.parsed[field[1]] = showdown.helper.escapeHTMLEntities(value);
    }
  }

  /**
   * @param {RegExp} pattern
   * @param {string} wholeMatch
   * @param {string} format
   * @param {string} content
   * @returns {string}
   */
  function parseMetadataContents (pattern, wholeMatch, format, content) {
    let otp;
    // the metadata block's body is the main captured content (`text`); the format tag
    // (`yaml`, `toml`, …) is a descriptive extra.
    let captureStartEvent = showdown.Event.dispatchCapture('makehtml.metadata.onCapture', content, {
      regexp: pattern,
      matches: {
        _wholeMatch: wholeMatch,
        format: format,
        text: content
      },
      attributes: {}
    }, options, globals);

    format = captureStartEvent.matches.format;
    content = captureStartEvent.matches.text;

    // if something was passed as output, it will be used as output
    if (captureStartEvent.output && captureStartEvent.output !== '') {
      otp = captureStartEvent.output;
    } else {
      otp = '¨M';
    }

    globals.metadata.format = format;
    if (pattern === tomlFence) {
      globals.metadata.raw = showdown.helper.restoreDollarsAndTremas(content);
      parseTomlFields(globals.metadata.raw);
    } else {
      globals.metadata.raw = content;
      parseColonFields(content);
    }

    let beforeHashEvent = showdown.Event.dispatchHash('makehtml.metadata.onHash', otp, options, globals);
    otp = beforeHashEvent.output;
    if (!otp) {
      otp = '¨M';
    }
    return otp;
  }

  /**
   * @param {string} content
   */
  function parseColonFields (content) {
    // escape chars significant in html element and attribute contexts so metadata
    // values/keys can't break out of <title>, <meta ...> or the doctype when
    // completeHTMLDocument concatenates them into the document head
    // restore dollar signs and tremas, then collapse the indent that yaml wrapping adds
    content = showdown.helper.restoreDollarsAndTremas(showdown.helper.escapeHTMLEntities(content))
      .replace(/\n {4}/g, ' ');

    content.replace(/^([\S ]+): +([\s\S]+?)$/gm, function (wm, key, value) {
      globals.metadata.parsed[key] = value;
      return '';
    });
  }

  // 1. Metadata with «««»»» delimiters
  const rgx1 = /^\s*«««+\s*(\S*?)\n([\s\S]+?)\n»»»+\s*\n/;
  text = text.replace(rgx1, function (wholeMatch, format, content) {
    return parseMetadataContents(rgx1, wholeMatch, format, content);
  });

  // 2. Metadata with YAML delimiters
  const rgx2 = /^\s*---+\s*(\S*?)\n([\s\S]+?)\n---+\s*\n/;
  text = text.replace(rgx2, function (wholeMatch, format, content) {
    return parseMetadataContents(rgx2, wholeMatch, format, content);
  });

  // 3. Hugo-style TOML front matter has an implicit format tag.
  text = text.replace(tomlFence, function (wholeMatch, content) {
    return parseMetadataContents(tomlFence, wholeMatch, 'toml', content || '');
  });

  text = text.replace(/¨M/g, '');
  let afterEvent = showdown.Event.dispatchEnd('makehtml.metadata.onEnd', text, options, globals);
  return afterEvent.output;
});
