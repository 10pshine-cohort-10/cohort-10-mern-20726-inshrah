
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PasswordField from '../components/PasswordField';
import NoteEditor from '../components/NoteEditor';
import NoteCard from '../components/NoteCard';
import ConfirmDialog from '../components/ConfirmDialog';

describe('PasswordField', () => {
  test('shows and hides password', async () => {
    const user = userEvent.setup();

    render(
      <PasswordField
        id="password"
        label="Password"
        name="password"
        value="password123"
        onChange={() => {}}
      />
    );

    const input = screen.getByLabelText('Password');

    expect(input).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));

    expect(input).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Hide password' }));

    expect(input).toHaveAttribute('type', 'password');
  });
});

describe('NoteEditor', () => {
  test('associates the content label with the rich text editor', () => {
    render(<NoteEditor onSave={jest.fn()} onClose={jest.fn()} />);

    const label = screen.getByText(/Content/);
    const labeledEditor = screen.getByLabelText(/Content/);
    const editor = screen.getByRole('textbox', { name: /Content/ });

    expect(label).toHaveAttribute('for', 'note-content');
    expect(labeledEditor).toBe(editor);
    expect(editor).toHaveAttribute('id', 'note-content');
    expect(editor).toHaveAttribute('aria-labelledby', 'note-content-label');
  });

  test('displays validation error for an empty title', async () => {
    const onSave = jest.fn();
    const user = userEvent.setup();

    render(<NoteEditor onSave={onSave} onClose={jest.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Create note' }));

    expect(
      screen.getByText('Give your note a title before saving.')
    ).toBeInTheDocument();

    expect(onSave).not.toHaveBeenCalled();
  });

  test('saves a note with trimmed title and content', async () => {
    const onSave = jest.fn().mockResolvedValue({});
    const user = userEvent.setup();

    render(<NoteEditor onSave={onSave} onClose={jest.fn()} />);

    await user.type(screen.getByLabelText('Title'), '  My first note  ');
    await user.type(screen.getByLabelText(/Content/), 'Test content');

    await user.click(screen.getByRole('button', { name: 'Create note' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        title: 'My first note',
        content: '<p>Test content</p>',
      });
    });
  });

  test('loads existing formatted content when editing', () => {
    render(
      <NoteEditor
        note={{ title: 'Existing note', content: '<p><strong>Saved text</strong></p>' }}
        onSave={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(screen.getByLabelText(/Content/)).toContainHTML(
      '<p><strong>Saved text</strong></p>'
    );
  });

  test('saves text with formatting applied from the toolbar', async () => {
    const onSave = jest.fn().mockResolvedValue({});
    const user = userEvent.setup();

    render(<NoteEditor onSave={onSave} onClose={jest.fn()} />);

    await user.type(screen.getByLabelText(/Content/), 'Bold text');
    await user.keyboard('{Control>}a{/Control}');
    await user.click(screen.getByRole('button', { name: 'Bold' }));
    await user.type(screen.getByLabelText('Title'), 'Formatted note');
    await user.click(screen.getByRole('button', { name: 'Create note' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        title: 'Formatted note',
        content: '<p><strong>Bold text</strong></p>',
      });
    });
  });
});

describe('NoteCard rich text', () => {
  test('renders formatted content without unsafe HTML', () => {
    const note = {
      id: 1,
      title: 'Safe note',
      content: '<p><strong>Formatted</strong><img src=x onerror=alert(1)></p><script>alert(1)</script>',
    };

    const { container } = render(
      <NoteCard note={note} onEdit={jest.fn()} onDelete={jest.fn()} />
    );

    expect(screen.getByText('Formatted').tagName).toBe('STRONG');
    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(container.querySelector('script')).not.toBeInTheDocument();
  });
});

describe('ConfirmDialog', () => {
  const note = { id: 1, title: 'Test note' };

  test('displays the note and confirms deletion', async () => {
    const onConfirm = jest.fn();
    const user = userEvent.setup();

    render(
      <ConfirmDialog
        note={note}
        error=""
        isDeleting={false}
        onCancel={jest.fn()}
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByText('Test note')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete note' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test('disables actions while deleting', () => {
    render(
      <ConfirmDialog
        note={note}
        error=""
        isDeleting={true}
        onCancel={jest.fn()}
        onConfirm={jest.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Deleting…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Keep note' })).toBeDisabled();
  });
});
