// The Markdown reader (app/render/markdown.js) behind the read-only view of a
// .md file. It must never let the file's own HTML or script through, must link
// only http and https addresses, and must lay out the blocks a teacher writes
// in an assignment: headings, lists, tables and code blocks.

var md = renderMarkdown;
function has(s, part) { return s.indexOf(part) >= 0; }

// --- nothing in the file runs ---------------------------------------------
var x = md('<script>alert(1)</script>');
check('a script tag stays text', has(x, '&lt;script&gt;alert(1)&lt;/script&gt;') && !has(x, '<script'), true);
x = md('<img src=x onerror=alert(1)> and <b>bold</b>');
check('HTML tags stay text', has(x, '&lt;img src=x onerror=alert(1)&gt;') && !has(x, '<img') && !has(x, '<b>'), true);
x = md('```\n<script>alert(1)</script>\n```');
check('a script in a code block stays text', has(x, '&lt;script&gt;') && !has(x, '<script'), true);
x = md('| a | b |\n|---|---|\n| <script>x</script> | `<i>` |');
check('a script in a table cell stays text', has(x, '&lt;script&gt;x&lt;/script&gt;') && !has(x, '<script') && !has(x, '<i>'), true);

// --- links ------------------------------------------------------------------
x = md('[click](javascript:alert(1))');
check('a javascript: link is not a link', !has(x, '<a') && has(x, 'click'), true);
check('the whole javascript: address is dropped', md('[click](javascript:alert(1))'), '<p>click</p>');
x = md('[8086](https://en.wikipedia.org/wiki/Intel_8086_(CPU))');
check('an address with parentheses', has(x, 'href="https://en.wikipedia.org/wiki/Intel_8086_(CPU)"') && has(x, '>8086</a></p>'), true);
check('a star inside bold', md('**x*y**'), '<p><strong>x*y</strong></p>');
x = md('[click](JavaScript:alert(1))');
check('JavaScript: in any case is not a link', !has(x, '<a'), true);
x = md('[img](data:text/html;base64,PHNjcmlwdD4=)');
check('a data: link is not a link', !has(x, '<a'), true);
x = md('[site](https://example.com/a?b=1&c=2)');
check('an https link opens in a new tab', x, '<p><a href="https://example.com/a?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">site</a></p>');
x = md('[x](https://a.com/"onmouseover="alert(1))');
check('a quote in an address cannot leave the attribute', !/href="[^"]*"\s*onmouseover/.test(x) && !has(x, '" onmouseover'), true);
x = md('See https://example.com/page.');
check('a bare address is a link, without the full stop', has(x, '<a href="https://example.com/page" target="_blank" rel="noopener noreferrer">') && has(x, '</a>.'), true);
x = md('Write to <http://example.com>');
check('an address in angle brackets is a link', has(x, '<a href="http://example.com"'), true);
x = md('![a cat](https://example.com/cat.png)');
check('an image shows its alt text and loads nothing', has(x, '[image: a cat]') && !has(x, '<img'), true);

// --- blocks -----------------------------------------------------------------
check('headings', md('# Lab 2\n## Task'), '<h1>Lab 2</h1><h2>Task</h2>');
x = md('| Port | Address |\n|:-----|-------:|\n| UPORT1 | 90H |\n| UPORT2 | 92H |');
check('a table: head, rows and alignment',
  has(x, '<table><thead><tr><th style="text-align:left">Port</th><th style="text-align:right">Address</th></tr></thead>') &&
  (x.match(/<tr>/g) || []).length === 3 && has(x, '<td style="text-align:right">92H</td>'), true);
x = md('| a | b |\n|---|---|\n| 1 \\| 2 | 3 |');
check('\\| is a bar inside a cell', has(x, '<td>1 | 2</td><td>3</td>'), true);
x = md('```asm\n        MOV AL,**5**\n        INT USER\n```');
check('a code block keeps its text as written', x, '<pre class="md-code"><code>        MOV AL,**5**\n        INT USER</code></pre>');
x = md('- one\n- two\n  - two a\n- three');
check('a nested list', x, '<ul><li>one</li><li>two<ul><li>two a</li></ul></li><li>three</li></ul>');
x = md('1. first\n2. second');
check('a numbered list', x, '<ol><li>first</li><li>second</li></ol>');
x = md('3. third\n4. fourth');
check('a numbered list keeps its first number', has(x, '<ol start="3">'), true);
check('a block quote', md('> Read **PA02** first.'), '<blockquote><p>Read <strong>PA02</strong> first.</p></blockquote>');
check('a rule', md('a\n\n---\n\nb'), '<p>a</p><hr><p>b</p>');

// --- inside a line ------------------------------------------------------------
check('bold and italic', md('**bold**, *italic* and _also_'), '<p><strong>bold</strong>, <em>italic</em> and <em>also</em></p>');
check('a name with underscores stays as it is', md('use MAX_COUNT_2 here'), '<p>use MAX_COUNT_2 here</p>');
check('code inside a line is not formatted', md('`**not bold** <b>`'), '<p><code>**not bold** &lt;b&gt;</code></p>');

// --- odd input must not hang or break the page ------------------------------------
var t0 = Date.now();
x = md(new Array(3001).join('>') + ' hi');
check('3,000 nested quotes render, without running out of stack', has(x, '<blockquote>') && has(x, 'hi'), true);
x = md(new Array(20001).join('>\n') + '> hi');
check('20,000 quote lines render', has(x, 'hi'), true);
var longHead = '# a' + new Array(16001).join(' ') + 'x';
x = md(longHead);
var many = new Array(30001).join('[') + '\n' + new Array(30001).join('![') + '\n' + new Array(20001).join(' __a') + '\n| a | b |\n|---|---' + new Array(30001).join(' ') + 'x';
md(many);
check('pathological input renders in under 3 s', Date.now() - t0 < 3000, true);
check('a line longer than the limit is plain text', md('<b>' + new Array(5001).join('x')).indexOf('<p>&lt;b&gt;') === 0, true);
// A short row gets empty cells up to the header's width, until the tables of the
// document, quoted ones too, have added 10,000.
var wide = '| ' + new Array(901).join('h | ') + '\n|' + new Array(901).join('---|') + '\n' + new Array(8).join('| a |\n');
var tds = function (s) { return (s.match(/<td>/g) || []).length; };
check('a short row is filled up to the header', tds(md(wide)), 6300);
check('the tables of one document add at most 10,000 empty cells', tds(md(wide + '\n> ' + wide.trim().split('\n').join('\n> '))), 9903);

// --- more of the syntax -----------------------------------------------------------------
x = md('See [`INT 28H` reference](https://example.com/int28)');
check('code inside a link label', has(x, '>See <a') || has(x, '<a href="https://example.com/int28" target="_blank" rel="noopener noreferrer"><code>INT 28H</code> reference</a>'), true);
check('no NUL left in the output', md('[`a`](https://x.com) and [`b`](javascript:x)').indexOf('\u0000'), -1);
x = md('[![b](i.png)](https://example.com)');
check('an image inside a link', has(x, '<a href="https://example.com"') && has(x, '[image: b]'), true);
check('# C# keeps its #', md('# C#'), '<h1>C#</h1>');
check('a closing #s run is dropped', md('## Title ##'), '<h2>Title</h2>');
check('a longer closing fence ends the block', md('```\ncode\n````\nafter'), '<pre class="md-code"><code>code</code></pre><p>after</p>');
x = md('|a|b|\n|-|:-:|\n|1|2|');
check('a short delimiter row makes a table', has(x, '<table>') && has(x, '<th style="text-align:center">b</th>'), true);
check('A | B over --- is a heading, not a table', md('A | B\n---'), '<h2>A | B</h2>');
check('Title over === is a heading', md('Title\n===\ntext'), '<h1>Title</h1><p>text</p>');
check('***x*** is bold and italic', md('***x***'), '<p><strong><em>x</em></strong></p>');
check('\\* is a star', md('2 \\* 3 \\* 4'), '<p>2 * 3 * 4</p>');
check('a backslash inside code stays', md('`a\\<b` and `\\\\`'), '<p><code>a\\&lt;b</code> and <code>\\\\</code></p>');
check('tabs in a code block stay tabs', md('```\nMOV\tAX,1\n```'), '<pre class="md-code"><code>MOV\tAX,1</code></pre>');

report('markdown');
