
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
      '<p><strong>Bold</strong> and <em>italic</em></p>'
    );

    expect(result).toContain('<strong>Bold</strong>');
    expect(result).toContain('<em>italic</em>');
  });

  test('removes scripts, images and unsafe event attributes', () => {
    const result = sanitizeNoteContent(
      '<p onclick="alert(1)">Safe text <img src="x" onerror="alert(1)"></p><script>alert(1)</script>'
    );

    expect(result).toContain('Safe text');
    expect(result).not.toContain('<script');
    expect(result).not.toContain('<img');
    expect(result).not.toContain('onclick');
    expect(result).not.toContain('onerror');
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
});
