'use strict';
const POSTS = {
  lens: {
    title: 'A photo search that works without keywords',
    category: 'Apps',
    date: '2026-12-07',
    dateLabel: 'Dec 7, 2026',
    dek: 'LENS finds a picture by what is in it, not by remembering what the file was called.',
    body: [
      'Most photo libraries search file names and dates. LENS looks at the image itself and matches it against a written description, so a folder of screenshots and scans becomes searchable without tagging anything by hand.',
      'The interface is deliberately small: one field, results as a contact sheet, and a keyboard path from query to download. The matching runs on the server; the browser only shows results and caches the thumbnails.'
    ]
  },
  sbb: {
    title: 'Rebuilding a Swiss train timetable in the browser',
    category: 'Web',
    date: '2026-12-05',
    dateLabel: 'Dec 5, 2026',
    dek: 'SBB-Clone is a practice project: a departure board, a connection search and the details that make a timetable readable.',
    body: [
      'The goal was not to copy a product but to reproduce its behaviour under awkward input — late trains, tight connections, platforms that change at the last minute.',
      'The board is built as a list of states that update in place, which keeps the interface stable while the data underneath it moves.'
    ]
  },
  voci: {
    title: 'Vocabulary you learn by swiping',
    category: 'Apps',
    date: '2026-12-01',
    dateLabel: 'Dec 1, 2026',
    dek: 'VOCI turns a word list into a card deck you can get through on a tram.',
    body: [
      'A flashcard app lives or dies on how fast the next card arrives. VOCI keeps the deck in memory, preloads the reverse side and writes progress back in batches.',
      'The swipe gesture drives the animation and the scheduling at the same time, so a flick to the left means both “not yet” and “remove from this round”.'
    ]
  },
  flow: {
    title: 'Keeping a project board out of the way',
    category: 'Web',
    date: '2026-11-28',
    dateLabel: 'Nov 28, 2026',
    dek: 'FLOW is a board for small projects, built around the three columns that actually get used.',
    body: [
      'Every task manager eventually grows a backlog nobody reads. FLOW starts with three columns and nothing that does not fit on one screen.',
      'Cards can be moved with the keyboard as well as with a pointer, because a board is useless if the only way to move work is dragging.'
    ]
  },
  palette: {
    title: 'Colour palettes you can actually read',
    category: 'Tools',
    date: '2026-11-24',
    dateLabel: 'Nov 24, 2026',
    dek: 'PALETTE checks contrast while you pick, instead of after the design is finished.',
    body: [
      'The tool takes a foreground and a background, shows the contrast ratio and tells you which text sizes the pair is still allowed for.',
      'The palette lives in the URL, so a colour scheme can be sent to someone else without an account or an export step.'
    ]
  },
  regex: {
    title: 'Solving regular expressions one token at a time',
    category: 'Tools',
    date: '2026-11-20',
    dateLabel: 'Nov 20, 2026',
    dek: 'REGEX breaks a pattern into pieces and explains what each piece does to a test string.',
    body: [
      'Reading a regular expression is easier when you can watch it match. The tool highlights the part of the string each token consumes as the engine walks through it.',
      'Nothing is uploaded anywhere: the pattern runs locally against your own text.'
    ]
  },
  diff: {
    title: 'Reading a diff is a skill, so I built a tutor',
    category: 'Tools',
    date: '2026-11-17',
    dateLabel: 'Nov 17, 2026',
    dek: 'DIFF compares two texts and shows the changes line by line, in both directions.',
    body: [
      'A diff is only useful if you can trust it. The tool compares both versions line by line and marks insertions, deletions and unchanged runs in a consistent order.',
      'It is also a place to try the edge cases that usually get hidden — trailing newlines, whitespace-only changes, reordered blocks.'
    ]
  },
  json: {
    title: 'JSON that stays readable while you edit it',
    category: 'Tools',
    date: '2026-11-12',
    dateLabel: 'Nov 12, 2026',
    dek: 'A formatter that keeps the structure visible when a document gets long.',
    body: [
      'The editor formats on demand rather than on every keystroke, and reports the position of the first parse error instead of a stack trace.',
      'For large documents it collapses the nodes you are not working on, so the file stays navigable.'
    ]
  },
  decode: {
    title: 'What the browser sends when nobody is watching',
    category: 'Research',
    date: '2026-11-08',
    dateLabel: 'Nov 8, 2026',
    dek: 'An experiment in reading requests: headers, cookies and the parts of a page you never see.',
    body: [
      'DECODE started as a way to understand a request from the inside: what a browser attaches by default, which headers matter and which are noise.',
      'The write-up follows a handful of requests through an endpoint that logs everything and shows it back as a table.'
    ]
  }
};

(function renderReader() {
  const article = document.querySelector('[data-post]');
  if (!article) return;
  const slug = new URLSearchParams(window.location.search).get('p') || 'decode';
  const post = Object.prototype.hasOwnProperty.call(POSTS, slug) ? POSTS[slug] : null;

  const category = article.querySelector('[data-post-cat]');
  const time = article.querySelector('[data-post-date]');
  const title = article.querySelector('[data-post-title]');
  const dek = article.querySelector('[data-post-dek]');
  const body = article.querySelector('[data-post-body]');

  if (!post) {
    document.title = 'Post not found — Nando Erni';
    if (category) category.textContent = 'Archive';
    if (time) time.hidden = true;
    if (title) title.textContent = 'That post does not exist';
    if (dek) dek.textContent = 'The link may be old, or the address may have a typo.';
    if (body) body.textContent = '';
    return;
  }

  document.title = post.title + ' — Nando Erni';
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute('content', post.dek);

  if (category) category.textContent = post.category;
  if (time) {
    time.textContent = post.dateLabel;
    time.setAttribute('datetime', post.date);
  }
  if (title) title.textContent = post.title;
  if (dek) dek.textContent = post.dek;
  if (body) {
    body.textContent = '';
    post.body.forEach((paragraph) => {
      const p = document.createElement('p');
      p.textContent = paragraph;
      body.appendChild(p);
    });
  }
})();
