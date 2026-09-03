/**
 * Slash-command registry for the Vibe Studio prompt input.
 *
 * Typing `/` in the chat textarea triggers an autocomplete dropdown that lists
 * these commands as inline pills. Clicking (or arrow-key + Enter) inserts the
 * command's promptTemplate into the textarea so the user can fill in any
 * arguments or run it as-is.
 *
 * The registry is intentionally small, declarative, and ordered by usefulness
 * (most-used first). Each entry has:
 *   - id:        unique kebab-case key (also used as the `/command` token)
 *   - label:     short display name shown on the pill
 *   - icon:      iconify icon class (no JSX deps, used via unocss i-* utility)
 *   - description: one-line explanation shown beside the label
 *   - promptTemplate: text inserted into the textarea. Use `{{arg}}` placeholders
 *                    for arguments the user will fill in. A trailing space is
 *                    added so the cursor lands ready for typing.
 *   - category:  grouping for the dropdown (Code | Explain | Test | Docs | Meta)
 */

export type SlashCommandCategory = 'Code' | 'Explain' | 'Test' | 'Docs' | 'Meta';

export interface SlashCommand {
  id: string;
  label: string;
  icon: string;
  description: string;
  promptTemplate: string;
  category: SlashCommandCategory;
}

export const SLASH_COMMANDS: SlashCommand[] = [
  {
    id: 'fix',
    label: 'Fix',
    icon: 'i-ph:wrench',
    description: 'Find and fix the bug in the selected code',
    promptTemplate: '/fix ',
    category: 'Code',
  },
  {
    id: 'refactor',
    label: 'Refactor',
    icon: 'i-ph:arrows-clockwise',
    description: 'Improve structure without changing behaviour',
    promptTemplate: '/refactor ',
    category: 'Code',
  },
  {
    id: 'explain',
    label: 'Explain',
    icon: 'i-ph:chats-circle',
    description: 'Explain how this code works, line by line',
    promptTemplate: '/explain ',
    category: 'Explain',
  },
  {
    id: 'test',
    label: 'Add tests',
    icon: 'i-ph:check-square',
    description: 'Generate unit tests for the selected code',
    promptTemplate: '/test ',
    category: 'Test',
  },
  {
    id: 'doc',
    label: 'Document',
    icon: 'i-ph:book-open',
    description: 'Add docstrings / comments to the selected code',
    promptTemplate: '/doc ',
    category: 'Docs',
  },
  {
    id: 'optimize',
    label: 'Optimize',
    icon: 'i-ph:lightning',
    description: 'Profile and optimize for performance',
    promptTemplate: '/optimize ',
    category: 'Code',
  },
  {
    id: 'review',
    label: 'Code review',
    icon: 'i-ph:eye',
    description: 'Review the diff for issues, style, and risk',
    promptTemplate: '/review ',
    category: 'Code',
  },
  {
    id: 'commit',
    label: 'Commit',
    icon: 'i-ph:git-commit',
    description: 'Write a conventional commit message for the staged diff',
    promptTemplate: '/commit ',
    category: 'Meta',
  },
  {
    id: 'translate',
    label: 'Translate',
    icon: 'i-ph:translate',
    description: 'Translate selected text or strings',
    promptTemplate: '/translate ',
    category: 'Docs',
  },
  {
    id: 'help',
    label: 'Help',
    icon: 'i-ph:question',
    description: 'Show what each slash command does',
    promptTemplate: '/help ',
    category: 'Meta',
  },
];

/**
 * Build a fast lookup map: command id -> SlashCommand.
 * Useful when resolving `/foo` text back to its template.
 */
export const SLASH_COMMANDS_BY_ID: Record<string, SlashCommand> = SLASH_COMMANDS.reduce(
  (acc, cmd) => {
    acc[cmd.id] = cmd;
    return acc;
  },
  {} as Record<string, SlashCommand>,
);

/**
 * Filter the command list by what the user has typed after the leading `/`.
 *
 *   query = 're'  ->  ['/refactor', '/review']   (case-insensitive prefix match on id)
 *   query = ''    ->  all commands
 *   query = 'zzz' ->  []   (caller renders the empty state)
 *
 * Matches the id (the `/command` token), falling back to label and description
 * substring search so e.g. typing `/unit` still surfaces `/test`.
 */
export function filterSlashCommands(query: string): SlashCommand[] {
  const q = query.trim().toLowerCase();

  if (!q) {
    return SLASH_COMMANDS;
  }

  return SLASH_COMMANDS.filter((cmd) => {
    if (cmd.id.toLowerCase().startsWith(q)) {
      return true;
    }

    if (cmd.label.toLowerCase().includes(q)) {
      return true;
    }

    if (cmd.description.toLowerCase().includes(q)) {
      return true;
    }

    return false;
  });
}

/**
 * Detect a `/command` token at the end of the input string.
 *
 * Returns null when:
 *   - there is no `/` token, or
 *   - the token is not at the cursor end (mid-sentence `/fix` should NOT
 *     trigger the dropdown — only when the user is actively typing it).
 *
 * The returned shape includes the typed fragment (without the leading slash)
 * so callers can filter the list without re-parsing.
 */
export function detectSlashToken(input: string, cursorPosition: number): { token: string; startIndex: number } | null {
  if (cursorPosition > input.length) {
    cursorPosition = input.length;
  }

  const beforeCursor = input.slice(0, cursorPosition);

  // No '/' before the cursor -> nothing to suggest.
  const slashIdx = beforeCursor.lastIndexOf('/');

  if (slashIdx === -1) {
    return null;
  }

  /*
   * The '/' must be at the start of the input or follow whitespace/newline —
   * we don't want to pop up inside a path or URL.
   */
  const charBefore = slashIdx === 0 ? ' ' : beforeCursor[slashIdx - 1];

  if (charBefore !== ' ' && charBefore !== '\n' && charBefore !== '\t' && slashIdx !== 0) {
    return null;
  }

  const fragment = beforeCursor.slice(slashIdx + 1);

  /*
   * Fragment must not contain whitespace — multi-word commands aren't supported
   * and once they add a space they intend to type their own prompt.
   */
  if (/\s/.test(fragment)) {
    return null;
  }

  return { token: fragment, startIndex: slashIdx };
}
