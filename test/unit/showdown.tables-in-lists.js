describe('tables at the end of list items', function () {
  'use strict';

  it('renders the table within the list and leaves following blocks outside', function () {
    let converter = new showdown.Converter({tables: true}),
        input = '- List item text\n  | Heading 1 | Heading 2 |\n  | --- | --- |\n  | Data 1 | Data 2 |\n\n---\n\n# Heading 2',
        output = converter.makeHtml(input);
    expect(output).toContain('<li>List item text\n<table>');
    expect(output).toContain('<td>Data 1</td>');
    expect(output).toContain('</table>\n</li>\n</ul>\n<hr />');
    expect(output).toContain('<h1 id="heading-2">Heading 2</h1>');
  });

  it('renders a single-column table at the end of a list item', function () {
    let converter = new showdown.Converter({tables: true}),
        output = converter.makeHtml('- item\n  | Heading |\n  | --- |\n  | data |');
    expect(output).toContain('<table>');
    expect(output).toContain('<td>data</td>');
    expect(output).toContain('</table>\n</li>');
  });

  it('does not render tables when the option is disabled', function () {
    let converter = new showdown.Converter({tables: false}),
        output = converter.makeHtml('- item\n  | A | B |\n  | --- | --- |\n  | a | b |');
    expect(output).not.toContain('<table>');
  });
});
