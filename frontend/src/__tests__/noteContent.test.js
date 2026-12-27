
import { sanitizeNoteContent } from '../utils/noteContent';

describe('sanitizeNoteContent', () => {
  test('returns empty string for empty or invalid input', () => {
    expect(sanitizeNoteContent('')).toBe('');
    expect(sanitizeNoteContent(null)).toBe('');
    expect(sanitizeNoteContent(undefined)).toBe('');
    expect(sanitizeNoteContent(123)).toBe('');
  });

  test('converts plain text into paragraph HTML', () => {
    const result = sanitizeNoteContent('First line\nSecond line');

    expect(result).toBe('<p>First line<br>Second line</p>');
  });

  test('preserves supported rich text formatting', () => {
    const result = sanitizeNoteContent(
      '<h2><u>Heading</u></h2><p><strong>Bold</strong> and <em>italic</em></p><ul><li>List item</li></ul>'
    );

    expect(result).toContain('<h2><u>Heading</u></h2>');
    expect(result).toContain('<strong>Bold</strong>');
    expect(result).toContain('<em>italic</em>');
    expect(result).toContain('<ul><li>List item</li></ul>');
  });

  test('removes scripts, dangerous URLs, embedded content and unsafe event attributes', () => {
    const result = sanitizeNoteContent(
      '<p onclick="alert(1)">Safe text <a href="javascript:alert(1)">link</a><img src="x" onerror="alert(1)"></p><svg onload="alert(1)"></svg><iframe src="javascript:alert(1)"></iframe><script>alert(1)</script>'
    );
    const container = document.createElement('div');
    container.innerHTML = result;

    expect(result).toContain('Safe text');
    expect(container.querySelector('script, img, a, svg, iframe')).toBeNull();
    expect(container.querySelector('[onclick], [onerror], [onload]')).toBeNull();
    expect(result).not.toContain('javascript:');
  });

  test('removes unsafe CSS while retaining supported text styles', () => {
    const result = sanitizeNoteContent(
      '<p style="font-family: Arial; font-size: 18px; text-align: center; background-image: url(javascript:alert(1))">Styled text</p>'
    );
    const container = document.createElement('div');
    container.innerHTML = result;

    const paragraph = container.querySelector('p');

    expect(paragraph.style.fontFamily).toBe('Arial');
    expect(paragraph.style.fontSize).toBe('18px');
    expect(paragraph.style.textAlign).toBe('center');
    expect(paragraph.style.backgroundImage).toBe('');
  });

  test('preserves allowed font and alignment styles', () => {
    const result = sanitizeNoteContent(
      '<p style="font-family: Arial; font-size: 18px; text-align: center; color: red">Styled text</p>'
    );

    const container = document.createElement('div');
    container.innerHTML = result;

    const paragraph = container.querySelector('p');

    expect(paragraph.style.fontFamily).toBe('Arial');
    expect(paragraph.style.fontSize).toBe('18px');
    expect(paragraph.style.textAlign).toBe('center');
    expect(paragraph.style.color).toBe('');
  });

  test('removes nested malicious markup without changing surrounding safe text', () => {
    const result = sanitizeNoteContent(
      '<div><p>Before <strong onclick="alert(1)">safe bold<script>alert(2)</script></strong> after</p><section><img src="x" onerror="alert(3)"><a href="javascript:alert(4)">bad link</a></section></div>'
    );
    const container = document.createElement('div');
    container.innerHTML = result;

    expect(container.textContent).toContain('Before');
    expect(container.textContent).toContain('safe bold');
    expect(container.textContent).toContain('after');
    expect(container.querySelector('strong').hasAttribute('onclick')).toBe(false);
    expect(container.querySelector('script, img, a, section, div')).toBeNull();
  });

  test('normalizes malformed HTML and leaves no executable markup', () => {
    const result = sanitizeNoteContent(
      '<p>One<img src=x onerror=alert(1)<p>Two<script>alert(2)</script><b>Three'
    );
    const container = document.createElement('div');
    container.innerHTML = result;

    expect(container.textContent).toContain('One');
    expect(container.textContent).toContain('Two');
    expect(container.textContent).toContain('Three');
    expect(container.querySelector('script, img, [onerror], [onclick]')).toBeNull();
  });

  test('removes SVG payloads, including nested active elements', () => {
    const result = sanitizeNoteContent(
      '<p>Safe</p><svg><g><foreignObject><div xmlns="http://www.w3.org/1999/xhtml"><img src=x onerror="alert(1)"></div></foreignObject></g><animate onbegin="alert(2)"></animate></svg><math><mtext><img src=x onerror="alert(3)"></mtext></math>'
    );
    const container = document.createElement('div');
    container.innerHTML = result;

    expect(container.querySelector('svg, math, foreignObject, animate, img')).toBeNull();
    expect(container.querySelector('[onbegin], [onerror]')).toBeNull();
    expect(container.textContent).toContain('Safe');
  });

  test('blocks CSS injection attempts while preserving allowlisted declarations', () => {
    const result = sanitizeNoteContent(
      '<p style="font-family: Arial; font-size: 18px; text-align: center; background: url(javascript:alert(1)); position: fixed; font-family: &quot;Arial&quot;; color: expression(alert(2))">Text</p>'
    );
    const container = document.createElement('div');
    container.innerHTML = result;
    const paragraph = container.querySelector('p');

    expect(paragraph.style.fontFamily).toMatch(/^"?Arial"?$/);
    expect(paragraph.style.fontSize).toBe('18px');
    expect(paragraph.style.textAlign).toBe('center');
    expect(paragraph.style.background).toBe('');
    expect(paragraph.style.position).toBe('');
    expect(paragraph.style.color).toBe('');
    expect(result).not.toMatch(/javascript:|expression\s*\(/i);
  });

  test('treats HTML-looking plain text as text and never executes it', () => {
    const result = sanitizeNoteContent(
      'Use <tag> literally, 2 < 3, and 5 > 1. <script>alert("plain")</script>'
    );
    const container = document.createElement('div');
    container.innerHTML = result;

    expect(container.querySelector('script, tag')).toBeNull();
    expect(container.querySelector('[onclick], [onerror], [onload]')).toBeNull();
    expect(container.querySelector('p')).not.toBeNull();
  });
});
