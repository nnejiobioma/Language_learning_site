// The sections of /learn. Each has its own URL so the back button, refresh and
// shared links work: /learn, /learn/cards, /learn/culture, /learn/exams, /learn/ranks.
export const LEARN_TABS = [
  { id: 'learn', slug: '', label: 'Learn', title: 'Curriculum' },
  { id: 'flashcards', slug: 'cards', label: 'Cards', title: 'Flashcards' },
  { id: 'culture', slug: 'culture', label: 'Culture', title: 'Culture Vault' },
  { id: 'cbt', slug: 'exams', label: 'Exams', title: 'CBT Exams' },
  { id: 'leaderboard', slug: 'ranks', label: 'Ranks', title: 'Leaderboard' },
];

export function learnPath(tabId) {
  const tab = LEARN_TABS.find((t) => t.id === tabId);
  return tab && tab.slug ? `/learn/${tab.slug}` : '/learn';
}

// Tab id for a URL path like "/learn/cards"; null when the path is not a known tab.
export function tabFromPath(pathname = '') {
  const slug = pathname.replace(/^\/learn\/?/, '').replace(/\/$/, '');
  const tab = LEARN_TABS.find((t) => t.slug === slug);
  return tab ? tab.id : null;
}

export function isKnownSlug(slug) {
  return LEARN_TABS.some((t) => t.slug && t.slug === slug);
}
