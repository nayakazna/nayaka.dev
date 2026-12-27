// behaviour of the command palette and its terminal mode; loaded on first open (CommandPalette.astro)
interface Item {
  group: 'go' | 'do' | 'links';
  label: string;
  href?: string;
  external?: boolean;
  download?: boolean;
  action?: 'terminal' | 'theme' | 'copyEmail' | 'guide';
  hint?: string;
}
interface Shell {
  email: string;
  cv: string | null;
  whoami: string[];
  pages: Record<string, string>;
  links: Record<string, string>;
  langs: Record<string, string>;
  uses: { label: string; names: string }[];
}
interface Data {
  ui: Record<'empty' | 'copied' | 'terminal' | 'go' | 'do' | 'links', string>;
  items: Item[];
  shell: Shell;
}
interface Line {
  t: string;
  href?: string;
  dim?: boolean;
}

const dirs: Record<string, string[]> = {
  '': ['portfolio/', 'blog/', 'library/', 'topster/', 'uses/', 'cv.pdf'],
  library: ['notes/', 'slides/', 'cheatsheets/'],
};
const commands = ['help', 'whoami', 'ls', 'cd', 'pwd', 'cat', 'open', 'email', 'neofetch', 'theme', 'lang', 'echo', 'sudo', 'clear', 'exit'];

const distance = (a: string, b: string) => {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length]!;
};

const score = (label: string, q: string) => {
  const l = label.toLowerCase();
  const i = l.indexOf(q);
  if (i >= 0) return 100 - i;
  let p = 0;
  for (const c of l) if (c === q[p] && ++p === q.length) return 10;
  return -1;
};

let mounted: ReturnType<typeof build> | undefined;
export function mountPalette(dialog: HTMLDialogElement) {
  return (mounted ??= build(dialog));
}

function build(dialog: HTMLDialogElement) {
  const { ui, items, shell } = JSON.parse(dialog.querySelector('#palette-data')!.textContent!) as Data;
  const input = dialog.querySelector<HTMLInputElement>('.pal-input')!;
  const prompt = dialog.querySelector<HTMLElement>('.pal-prompt')!;
  const list = dialog.querySelector<HTMLUListElement>('.pal-list')!;
  const log = dialog.querySelector<HTMLElement>('.pal-log')!;
  const status = dialog.querySelector<HTMLElement>('.pal-status')!;
  const root = document.documentElement;

  let terminal = false;
  let results: Item[] = [];
  let active = 0;
  const history: string[] = [];
  let hpos = 0;
  // the page being viewed, if it is one of ours: a 404 lands at the root
  const seg = location.pathname.replace(/^\/id(?=\/)/, '').split('/')[1] ?? '';
  let cwd = seg in shell.pages ? seg : '';
  const paletteLabel = input.getAttribute('aria-label') ?? '';
  const palettePlaceholder = input.placeholder;

  const dark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  const setTheme = (want?: 'dark' | 'light') => {
    if (want && (want === 'dark') === dark()) return;
    document.querySelector<HTMLButtonElement>('.tassel')?.click();
  };
  const say = (msg: string) => {
    status.textContent = msg;
  };
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };
  const download = (href: string) => {
    const a = Object.assign(document.createElement('a'), { href, download: '' });
    a.click();
  };
  const navigate = (href: string, newTab = false) => {
    dialog.close();
    if (newTab) open(href, '_blank', 'noopener');
    else location.href = href;
  };

  /* ---- palette ---- */
  const filter = (q: string) => {
    q = q.trim().toLowerCase();
    if (!q) return items;
    return items
      .map((i) => [i, score(i.label, q)] as const)
      .filter(([, s]) => s >= 0)
      .sort((a, b) => b[1] - a[1])
      .map(([i]) => i);
  };
  const renderList = () => {
    list.replaceChildren();
    if (!results.length) {
      const li = Object.assign(document.createElement('li'), { className: 'pal-none', textContent: ui.empty });
      list.append(li);
      input.removeAttribute('aria-activedescendant');
      return;
    }
    let group = '';
    results.forEach((item, n) => {
      if (item.group !== group) {
        group = item.group;
        const h = Object.assign(document.createElement('li'), { className: 'pal-head', textContent: ui[group as keyof typeof ui] });
        h.setAttribute('role', 'presentation');
        list.append(h);
      }
      const li = document.createElement('li');
      li.className = 'pal-item';
      li.id = `pal-opt-${n}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(n === active));
      if (item.external) li.dataset.ext = '';
      li.append(Object.assign(document.createElement('span'), { textContent: item.label }));
      if (item.hint) li.append(Object.assign(document.createElement('small'), { textContent: item.hint }));
      li.addEventListener('pointermove', () => n !== active && select(n));
      li.addEventListener('click', () => run(item));
      list.append(li);
    });
    input.setAttribute('aria-activedescendant', `pal-opt-${active}`);
  };
  const select = (n: number) => {
    active = (n + results.length) % results.length;
    list.querySelectorAll('.pal-item').forEach((el, i) => el.setAttribute('aria-selected', String(i === active)));
    input.setAttribute('aria-activedescendant', `pal-opt-${active}`);
    list.querySelector(`#pal-opt-${active}`)?.scrollIntoView({ block: 'nearest' });
  };
  const run = async (item: Item) => {
    if (item.action === 'terminal') return enterTerminal();
    if (item.action === 'theme') {
      dialog.close();
      return setTheme();
    }
    // the first-visit guide to the seal and the tassel, played again (components/GuideSlip.astro)
    if (item.action === 'guide') {
      dialog.close();
      document.dispatchEvent(new CustomEvent('k:guide'));
      return;
    }
    if (item.action === 'copyEmail') {
      say((await copy(shell.email)) ? ui.copied : shell.email);
      setTimeout(() => dialog.close(), 700);
      return;
    }
    if (!item.href) return;
    if (item.download) {
      dialog.close();
      return download(item.href);
    }
    navigate(item.href, item.external);
  };

  /* ---- terminal ---- */
  const promptText = () => `nayaka@dev:${cwd ? `~/${cwd}` : '~'}$`;
  const print = (lines: Line[], cls = '') => {
    for (const l of lines) {
      const div = document.createElement('div');
      div.className = `pal-line ${cls}${l.dim ? ' dim' : ''}`;
      if (l.href) div.append(Object.assign(document.createElement('a'), { href: l.href, textContent: l.t }));
      else div.textContent = l.t;
      log.append(div);
    }
    log.scrollTop = log.scrollHeight;
  };
  const enterTerminal = (value = '') => {
    terminal = true;
    dialog.dataset.mode = 'terminal';
    prompt.textContent = promptText();
    prompt.removeAttribute('aria-hidden');
    input.value = value;
    input.setAttribute('aria-label', ui.terminal);
    input.removeAttribute('role');
    input.removeAttribute('aria-controls');
    input.removeAttribute('aria-activedescendant');
    input.placeholder = '';
    if (!log.childElementCount) print([{ t: "type 'help' for commands, 'exit' to leave", dim: true }]);
    input.focus();
  };
  const leaveTerminal = () => {
    terminal = false;
    dialog.dataset.mode = 'palette';
    prompt.textContent = '›';
    prompt.setAttribute('aria-hidden', 'true');
    input.value = '';
    input.setAttribute('aria-label', paletteLabel);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-controls', 'palette-list');
    input.placeholder = palettePlaceholder;
    update();
  };

  const target = (name: string) => {
    const key = name.replace(/^~\/?|\/+$/g, '');
    if (name === '' || name === '~' || name === '/' || name === '..' || key === '') return '';
    return key in shell.pages ? key : undefined;
  };

  const exec = (line: string): Line[] => {
    const [cmd = '', ...args] = line.trim().split(/\s+/);
    const arg = args[0] ?? '';
    switch (cmd) {
      case 'help':
        return [
          { t: 'help       this list' },
          { t: 'whoami     who is this' },
          { t: 'ls [dir]   list pages' },
          { t: 'cd <dir>   go to a page' },
          ...(shell.cv ? [{ t: 'cat cv.pdf download the CV' }] : []),
          { t: 'open <github|linkedin|instagram>' },
          { t: 'email      copy the email address' },
          { t: 'neofetch   the setup, in one glance' },
          { t: 'theme [dark|light]  lang [en|id]' },
          { t: 'clear, exit' },
        ];
      case 'whoami':
        return shell.whoami.map((t, i) => ({ t, dim: i > 0 }));
      case 'pwd':
        return [{ t: `/home/visitor/nayaka.dev${cwd ? `/${cwd}` : ''}` }];
      case 'echo':
        return [{ t: args.join(' ') }];
      case 'ls': {
        const dir = arg ? target(arg) : cwd;
        if (dir === undefined) return [{ t: `ls: cannot access '${arg}': No such file or directory` }];
        const files = (dirs[dir] ?? []).filter((f) => f !== 'cv.pdf' || shell.cv);
        return [{ t: files.join('  ') || '(empty)', dim: !dirs[dir] }];
      }
      case 'cd': {
        const dir = target(arg);
        if (dir === undefined) return [{ t: `cd: ${arg}: No such file or directory` }];
        const href = shell.pages[dir] ?? shell.pages[''];
        setTimeout(() => navigate(href!), 250);
        return [{ t: `-> ${href}`, dim: true }];
      }
      case 'cat':
        if (shell.cv && (arg === 'cv.pdf' || arg === 'cv')) {
          download(shell.cv);
          return [{ t: 'cv.pdf', href: shell.cv }];
        }
        return [{ t: `cat: ${arg || '(missing file)'}: No such file or directory` }];
      case 'open': {
        const href = shell.links[arg];
        if (!href) return [{ t: `open: choose one of ${Object.keys(shell.links).join(', ')}` }];
        open(href, '_blank', 'noopener');
        return [{ t: href, href }];
      }
      case 'email':
        copy(shell.email);
        return [{ t: shell.email, href: `mailto:${shell.email}` }, { t: '(copied)', dim: true }];
      case 'neofetch':
        return [{ t: 'nayaka@dev' }, { t: '----------' }, ...shell.uses.map((u) => ({ t: `${u.label}: ${u.names}` }))];
      case 'theme': {
        if (arg && arg !== 'dark' && arg !== 'light') return [{ t: 'theme: dark or light' }];
        setTheme((arg as 'dark' | 'light') || (dark() ? 'light' : 'dark'));
        return [{ t: `theme: ${dark() ? 'dark' : 'light'}`, dim: true }];
      }
      case 'lang': {
        const href = shell.langs[arg];
        if (!href) return [{ t: `lang: choose one of ${Object.keys(shell.langs).join(', ')}` }];
        setTimeout(() => navigate(href), 250);
        return [{ t: arg, dim: true }];
      }
      case 'sudo':
        if (args.join(' ') === 'hire nayaka')
          return [
            { t: 'nayaka is not in the sudoers file. This incident will be reported.' },
            { t: '... just kidding. say hi:', dim: true },
            { t: shell.email, href: `mailto:${shell.email}` },
          ];
        return [{ t: 'nayaka is not in the sudoers file. This incident will be reported.' }];
      case 'clear':
        log.replaceChildren();
        return [];
      case 'exit':
        leaveTerminal();
        return [];
      case '': return [];
      default: {
        const close = commands.find((c) => distance(c, cmd) <= 2);
        return [{ t: `bash: ${cmd}: command not found` }, ...(close ? [{ t: `did you mean '${close}'?`, dim: true }] : [])];
      }
    }
  };

  const complete = () => {
    const parts = input.value.split(/\s+/);
    const last = parts.pop() ?? '';
    const pool = parts.length === 0 ? commands : ['cd', 'ls'].includes(parts[0]!) ? Object.keys(shell.pages).filter(Boolean) : parts[0] === 'open' ? Object.keys(shell.links) : parts[0] === 'lang' ? Object.keys(shell.langs) : [];
    const hits = pool.filter((p) => p.startsWith(last));
    if (hits.length === 1) input.value = [...parts, hits[0]].join(' ') + ' ';
    else if (hits.length > 1) print([{ t: hits.join('  '), dim: true }]);
  };

  /* ---- wiring ---- */
  const update = () => {
    results = filter(input.value);
    active = 0;
    renderList();
  };
  input.addEventListener('input', () => {
    if (!terminal && input.value.startsWith('>')) enterTerminal(input.value.slice(1).trimStart());
    else if (!terminal) update();
  });
  input.addEventListener('keydown', (e) => {
    if (terminal) {
      if (e.key === 'Enter') {
        const line = input.value;
        if (line.trim()) {
          history.push(line);
          hpos = history.length;
        }
        print([{ t: `${promptText()} ${line}` }], 'cmd');
        input.value = '';
        print(exec(line));
        prompt.textContent = promptText();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        hpos = Math.min(history.length, Math.max(0, hpos + (e.key === 'ArrowUp' ? -1 : 1)));
        input.value = history[hpos] ?? '';
      } else if (e.key === 'Tab') {
        e.preventDefault();
        complete();
      } else if (e.key === 'l' && e.ctrlKey) {
        e.preventDefault();
        log.replaceChildren();
      }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length) select(active + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = results[active];
      if (item) run(item);
    }
  });
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
  dialog.addEventListener('close', () => {
    say('');
    if (terminal) leaveTerminal();
    input.value = '';
  });

  return {
    show(startInTerminal = false) {
      if (!dialog.open) dialog.showModal();
      if (startInTerminal) enterTerminal();
      else {
        input.value = '';
        update();
      }
      input.focus();
    },
  };
}
