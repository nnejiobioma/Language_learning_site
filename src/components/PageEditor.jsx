'use client';

// In-app editing for the home, About and Contact pages, for the site's editors
// only. Each page's text lives in one JSON file under src/data/cms/.
// PageEditProvider checks once whether the visitor is an editor; each section
// carries a PageEditButton that opens the editor for its part of the file. A
// save reads the latest saved file, replaces just those fields, and saves it.

import React, { createContext, useContext, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { readContentFile, rememberSavedPage, saveContentFile, useCanEditLessons } from '../lib/lessonEditing';
import './lessonEditor.css';

const t = (key, label, extra = {}) => ({ key, label, ...extra });

// What each section of the home page lets you change.
export const HOME_SECTIONS = {
  announcement: {
    label: 'Announcement bar',
    fields: [
      t('enabled', 'Show the announcement bar at the top of the home page', { toggle: true }),
      t('text', 'Message'),
      t('linkText', 'Link text', { optional: true }),
      t('linkUrl', 'Link goes to', { url: true, optional: true }),
    ],
  },
  hero: {
    label: 'Top of the page',
    fields: [
      t('pill', 'Small label above the title', { optional: true }),
      t('title', 'Title'),
      t('highlight', 'Coloured end of the title', { optional: true }),
      t('lead', 'Text under the title', { area: true }),
      t('primaryCtaText', 'Main button text'),
      t('primaryCtaUrl', 'Main button goes to', { url: true }),
      t('secondaryCtaText', 'Second button text'),
      t('secondaryCtaUrl', 'Second button goes to', { url: true }),
      t('stats', 'Numbers under the buttons', {
        list: [t('value', 'Number'), t('label', 'Label')],
        item: 'number',
        max: 4,
      }),
      t('floatingBadgeA', 'Bubble 1 beside the picture', { optional: true }),
      t('floatingBadgeB', 'Bubble 2 beside the picture', { optional: true }),
      t('floatingBadgeC', 'Bubble 3 beside the picture', { optional: true }),
    ],
  },
  languagesSection: {
    label: '“Choose your language”',
    fields: [t('heading', 'Heading'), t('subheading', 'Text under the heading', { area: true, optional: true })],
  },
  featuresSection: {
    label: 'Features',
    fields: [
      t('heading', 'Heading'),
      t('subheading', 'Text under the heading', { optional: true }),
      t('features', 'Feature cards', {
        list: [t('icon', 'Emoji', { short: true }), t('title', 'Title'), t('text', 'Text', { area: true })],
        item: 'card',
        max: 9,
      }),
    ],
  },
  howItWorksSection: {
    label: 'How it works',
    fields: [
      t('heading', 'Heading'),
      t('steps', 'Steps', { list: [t('title', 'Title'), t('text', 'Text', { area: true })], item: 'step', max: 6, numbered: true }),
    ],
  },
  ctaBanner: {
    label: 'Green sign-up banner',
    fields: [
      t('heading', 'Heading'),
      t('subheading', 'Text', { area: true, optional: true }),
      t('buttonText', 'Button text'),
      t('buttonUrl', 'Button goes to', { url: true }),
    ],
  },
  newsletterBanner: {
    label: 'Newsletter banner',
    fields: [
      t('tag', 'Small label', { optional: true }),
      t('heading', 'Heading'),
      t('subheading', 'Text', { area: true, optional: true }),
      t('buttonLabel', 'Button text'),
    ],
  },
  footer: {
    label: 'Footer',
    fields: [t('copyrightText', 'Text after “© year”')],
  },
};

// On the home page each section is its own block of site_settings.json.
Object.entries(HOME_SECTIONS).forEach(([k, v]) => {
  v.block = k;
});

const ICON_NAMES = ['Sparkles', 'Globe2', 'Compass', 'GraduationCap', 'Heart', 'Award', 'BookOpen'];

const ABOUT_SECTIONS = {
  intro: {
    label: 'Introduction',
    fields: [
      t('heroBadge', 'Small label above the title', { optional: true }),
      t('heroTitle', 'Title'),
      t('heroHighlight', 'Coloured end of the title', { optional: true }),
      t('heroSubtitle', 'Text under the title', { area: true }),
    ],
  },
  metrics: {
    label: 'Numbers',
    fields: [t('metrics', 'Numbers', { list: [t('value', 'Number'), t('label', 'Label')], item: 'number', max: 6 })],
  },
  story: {
    label: 'Our story',
    block: 'story',
    fields: [
      t('heading', 'Heading'),
      t('lead', 'First line (larger text)', { area: true }),
      t('paragraph1', 'Paragraph 1', { area: true, optional: true }),
      t('paragraph2', 'Paragraph 2', { area: true, optional: true }),
      t('quoteText', 'Quote'),
      t('quoteAuthor', 'Who said it'),
    ],
  },
  pillars: {
    label: 'What makes us different',
    fields: [
      t('pillarsHeading', 'Heading'),
      t('pillarsSubheading', 'Text under the heading', { optional: true }),
      t('pillars', 'Cards', {
        list: [t('icon', 'Icon', { select: ICON_NAMES, short: true }), t('title', 'Title'), t('desc', 'Text', { area: true })],
        item: 'card',
        max: 8,
      }),
    ],
  },
  team: {
    label: 'Team',
    fields: [
      t('teamHeading', 'Heading'),
      t('teamSubheading', 'Text under the heading', { optional: true }),
      t('teamMembers', 'People', {
        list: [
          t('name', 'Name'),
          t('initials', 'Initials', { short: true }),
          t('role', 'Role'),
          t('bio', 'About them', { area: true }),
          t('email', 'Email (for the “Email …” button)', { email: true, optional: true }),
        ],
        item: 'person',
        max: 8,
      }),
    ],
  },
  cta: {
    label: 'Sign-up banner',
    block: 'cta',
    fields: [
      t('heading', 'Heading'),
      t('subheading', 'Text', { area: true, optional: true }),
      t('primaryBtnText', 'Main button text'),
      t('primaryBtnUrl', 'Main button goes to', { url: true }),
      t('secondaryBtnText', 'Second button text'),
      t('secondaryBtnUrl', 'Second button goes to', { url: true }),
    ],
  },
};

const CONTACT_SECTIONS = {
  intro: {
    label: 'Introduction',
    fields: [
      t('heroBadge', 'Small label above the title', { optional: true }),
      t('heroTitle', 'Title'),
      t('heroSubtitle', 'Text under the title', { area: true }),
    ],
  },
  recipients: {
    label: 'Where messages go',
    fields: [
      t('recipientEmails', 'Email addresses', {
        list: [t('email', 'Email address', { email: true }), t('label', 'Who this is (only you see this)')],
        item: 'address',
        max: 4,
        hint: 'When a visitor presses Send, their email app opens a message to all of these addresses. The addresses are never shown on the page.',
      }),
    ],
  },
  categories: {
    label: 'Topics in the form',
    fields: [t('categories', 'Topics', { list: [t('label', 'Topic')], item: 'topic', max: 15, idFrom: 'label' })],
  },
  faqs: {
    label: 'Questions and answers',
    fields: [t('faqs', 'Questions', { list: [t('question', 'Question'), t('answer', 'Answer', { area: true })], item: 'question', max: 15 })],
  },
};

const LEARN_SECTIONS = {
  tutoringBanner: {
    label: 'Tutoring card',
    block: 'tutoringBanner',
    fields: [
      t('enabled', 'Show the tutoring card on the Learn page', { toggle: true }),
      t('tag', 'Small label in the corner', { optional: true, placeholder: '1-on-1 · Live', hint: 'Leave empty to show “1-on-1 · Live”.' }),
      t('titlePrefix', 'Title, first word(s)'),
      t('titleHighlight', 'Title, rest (a “?” is added after it)'),
      t('description', 'Text', { area: true }),
      t('ctaText', 'Button text'),
    ],
  },
};

export const PAGES = {
  home: { path: 'src/data/cms/site_settings.json', name: 'home page', sections: HOME_SECTIONS, live: false },
  about: { path: 'src/data/cms/about.json', name: 'About page', sections: ABOUT_SECTIONS, live: true },
  contact: { path: 'src/data/cms/contact.json', name: 'Contact page', sections: CONTACT_SECTIONS, live: true },
  learn: { path: 'src/data/cms/site_settings.json', name: 'Learn page', sections: LEARN_SECTIONS, live: true },
};

const fieldsOf = (spec, data) => (spec.block ? data?.[spec.block] : data) || {};

const PageEditContext = createContext(null);

export function PageEditProvider({ page, data, children }) {
  const cfg = PAGES[page];
  const canEdit = useCanEditLessons();
  const [section, setSection] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 12000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <PageEditContext.Provider value={{ canEdit, open: setSection, cfg }}>
      {children}
      {canEdit && page === 'home' && !data.announcement?.enabled && (
        <button type="button" className="lesson-edit-btn home-edit-btn home-edit-announcement" onClick={() => setSection('announcement')}>
          <Pencil size={13} /> Announcement bar (off)
        </button>
      )}
      {section && (
        <PageSectionEditor
          page={page}
          sectionKey={section}
          initial={fieldsOf(cfg.sections[section], data)}
          onClose={() => setSection(null)}
          onSaved={(label) => {
            setSection(null);
            setToast(
              cfg.live
                ? `${label} saved. You see it now; everyone else sees it in about 2–3 minutes, once the site has rebuilt.`
                : `${label} saved. The ${cfg.name} updates for everyone, you included, in about 2–3 minutes, once the site has rebuilt.`
            );
          }}
        />
      )}
      {toast && (
        <div className="editor-toast" role="status">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} aria-label="Dismiss">✕</button>
        </div>
      )}
    </PageEditContext.Provider>
  );
}

// Whether the visitor can edit this page (inside a PageEditProvider).
export function useCanEditPage() {
  return !!useContext(PageEditContext)?.canEdit;
}

export function PageEditButton({ section, className = '' }) {
  const ctx = useContext(PageEditContext);
  if (!ctx?.canEdit) return null;
  const label = ctx.cfg.sections[section].label;
  return (
    <button type="button" className={`lesson-edit-btn home-edit-btn ${className}`} onClick={() => ctx.open(section)}>
      <Pencil size={13} /> Edit {label === 'Top of the page' ? 'top of page' : label.charAt(0) === '“' ? label : label.toLowerCase()}
    </button>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function slug(text) {
  return String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'topic';
}

function blankItem(spec) {
  return Object.fromEntries(spec.list.map((f) => [f.key, f.select ? f.select[0] : '']));
}

function sectionProblems(spec, block) {
  const problems = [];
  for (const f of spec.fields) {
    const v = block[f.key];
    if (f.toggle) continue;
    if (f.list) {
      const items = Array.isArray(v) ? v : [];
      if (!items.length) problems.push(`Add at least one ${f.item}.`);
      items.forEach((it, i) => {
        f.list.forEach((sub) => {
          const s = String(it[sub.key] || '').trim();
          if (!s && !sub.optional) problems.push(`${f.label}, ${f.item} ${i + 1}: fill in “${sub.label}”.`);
          if (s && sub.email && !EMAIL_RE.test(s)) problems.push(`${f.label}, ${f.item} ${i + 1}: “${s}” is not a valid email address.`);
        });
      });
      continue;
    }
    const s = String(v || '').trim();
    const switchedOff = spec.fields.some((x) => x.toggle) && !block.enabled;
    if (!s && !f.optional && !switchedOff) problems.push(`Fill in “${f.label}”.`);
    if (s && f.url && !/^(\/|https?:\/\/|mailto:|#)/.test(s)) problems.push(`“${f.label}” must start with / (a page on this site) or https://.`);
    if (s && f.email && !EMAIL_RE.test(s)) problems.push(`“${f.label}” is not a valid email address.`);
  }
  return problems;
}

function PageSectionEditor({ page, sectionKey, initial, onClose, onSaved }) {
  const { user } = useAuth();
  const cfg = PAGES[page];
  const spec = cfg.sections[sectionKey];
  const hasPreview = page === 'home';
  const [block, setBlock] = useState(() => {
    const b = { ...initial };
    for (const f of spec.fields) {
      if (f.list) b[f.key] = (Array.isArray(initial[f.key]) ? initial[f.key] : []).map((x) => ({ ...x }));
      else if (f.toggle) b[f.key] = !!initial[f.key];
      else b[f.key] = initial[f.key] ?? '';
    }
    return b;
  });
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState([]);
  const [error, setError] = useState('');

  const set = (k, v) => {
    setBlock((b) => ({ ...b, [k]: v }));
    setDirty(true);
    setProblems([]);
    setError('');
  };
  const setItem = (k, i, sub, v) => set(k, block[k].map((it, n) => (n === i ? { ...it, [sub]: v } : it)));
  const moveItem = (k, i, d) => {
    const list = [...block[k]];
    [list[i], list[i + d]] = [list[i + d], list[i]];
    set(k, list);
  };

  const close = () => {
    if (dirty && !window.confirm('Leave without saving? Your changes will be lost.')) return;
    onClose();
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  });

  const save = async () => {
    const clean = { ...block };
    for (const f of spec.fields) {
      if (f.list) {
        clean[f.key] = block[f.key].map((it, i) => {
          const out = { ...it };
          f.list.forEach((sub) => (out[sub.key] = String(it[sub.key] || '').trim()));
          if (f.numbered) out.n = String(i + 1);
          f.list.forEach((sub) => {
            if (sub.optional && !out[sub.key]) delete out[sub.key];
          });
          return out;
        });
        if (f.idFrom) {
          const used = new Set(clean[f.key].map((it) => it.id).filter(Boolean));
          clean[f.key].forEach((it) => {
            if (it.id) return;
            let id = slug(it[f.idFrom]);
            for (let n = 2; used.has(id); n++) id = `${slug(it[f.idFrom])}_${n}`;
            used.add(id);
            it.id = id;
          });
        }
      } else if (!f.toggle) clean[f.key] = String(block[f.key] || '').trim();
    }
    const found = sectionProblems(spec, clean);
    if (found.length) {
      setProblems(found);
      return;
    }
    setBusy(true);
    try {
      const file = await readContentFile(user, cfg.path);
      // Keep anything in the saved file this form doesn't show.
      const next = spec.block ? { ...file, [spec.block]: { ...(file[spec.block] || {}), ...clean } } : { ...file, ...clean };
      await saveContentFile(user, cfg.path, next, `Edit ${cfg.name}: ${spec.label.replace(/[“”]/g, '')} (in-app editor)`);
      if (cfg.live) rememberSavedPage(cfg.path, next);
      onSaved(spec.label);
    } catch (e) {
      setError(`Not saved: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="le-overlay fe-overlay" role="dialog" aria-modal="true" aria-labelledby="he-title" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="fe-dialog he-dialog">
        <header className="fe-head">
          <div>
            <p className="le-kicker">Edit {cfg.name}</p>
            <h2 id="he-title">{spec.label}</h2>
          </div>
          <button type="button" className="le-icon-btn le-close" onClick={close} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className={`fe-body ${hasPreview ? '' : 'he-single'}`}>
          <div className="fe-form">
            {spec.fields.map((f) =>
              f.toggle ? (
                <label key={f.key} className="he-toggle">
                  <input type="checkbox" checked={!!block[f.key]} onChange={(e) => set(f.key, e.target.checked)} />
                  <span>{f.label}</span>
                </label>
              ) : f.list ? (
                <fieldset key={f.key} className="he-list">
                  <legend className="le-label">{f.label}</legend>
                  {f.hint && <p className="le-hint">{f.hint}</p>}
                  {block[f.key].map((it, i) => (
                    <div key={i} className="he-item">
                      <div className="he-item-head">
                        <span className="le-kicker">{f.item} {i + 1}</span>
                        <span>
                          <button type="button" className="le-icon-btn" disabled={i === 0} onClick={() => moveItem(f.key, i, -1)} aria-label="Move up">
                            <ArrowUp size={15} />
                          </button>
                          <button type="button" className="le-icon-btn" disabled={i === block[f.key].length - 1} onClick={() => moveItem(f.key, i, 1)} aria-label="Move down">
                            <ArrowDown size={15} />
                          </button>
                          <button
                            type="button"
                            className="le-icon-btn is-danger"
                            onClick={() => set(f.key, block[f.key].filter((_, n) => n !== i))}
                            aria-label={`Remove ${f.item} ${i + 1}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </span>
                      </div>
                      <div className="he-item-fields">
                        {f.list.map((sub) => (
                          <label key={sub.key} className={`le-field ${sub.short ? 'he-short' : ''}`}>
                            <span className="le-label">{sub.label}</span>
                            {sub.select ? (
                              <select value={it[sub.key] || sub.select[0]} onChange={(e) => setItem(f.key, i, sub.key, e.target.value)}>
                                {sub.select.map((o) => <option key={o} value={o}>{o}</option>)}
                              </select>
                            ) : sub.area ? (
                              <textarea rows={sub.key === 'bio' || sub.key === 'answer' || sub.key === 'desc' ? 3 : 2} value={it[sub.key] || ''} onChange={(e) => setItem(f.key, i, sub.key, e.target.value)} />
                            ) : (
                              <input value={it[sub.key] || ''} onChange={(e) => setItem(f.key, i, sub.key, e.target.value)} />
                            )}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  {block[f.key].length < f.max && (
                    <button type="button" className="le-btn le-btn-add" onClick={() => set(f.key, [...block[f.key], blankItem(f)])}>
                      <Plus size={15} /> Add {f.item}
                    </button>
                  )}
                </fieldset>
              ) : (
                <label key={f.key} className="le-field">
                  <span className="le-label">{f.label}{f.optional ? ' (optional)' : ''}</span>
                  {f.area ? (
                    <textarea rows={3} value={block[f.key]} onChange={(e) => set(f.key, e.target.value)} />
                  ) : (
                    <input value={block[f.key]} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder || (f.url ? 'e.g. /signup' : undefined)} />
                  )}
                  {f.url && <span className="le-hint">A page on this site starts with /, for example /signup or /about.</span>}
                  {f.hint && !f.list && <span className="le-hint">{f.hint}</span>}
                </label>
              )
            )}
          </div>

          {hasPreview && (
            <div className="fe-preview" aria-label="Preview">
              <p className="le-kicker">Preview</p>
              <div className="lp-root he-preview">
                <SectionPreview sectionKey={sectionKey} b={block} />
              </div>
            </div>
          )}
        </div>

        {(problems.length > 0 || error) && (
          <div className="le-banner is-error fe-error">
            {error || (
              <>
                <strong>Fix these first:</strong>
                <ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul>
              </>
            )}
          </div>
        )}

        <footer className="fe-foot">
          <span />
          <div className="fe-foot-right">
            <button type="button" className="le-btn le-btn-ghost" onClick={close} disabled={busy}>Cancel</button>
            <button type="button" className="le-btn le-btn-primary" onClick={save} disabled={busy}>
              {busy ? <Loader2 className="le-spin" size={15} /> : <Save size={15} />} Save
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

// A small copy of each section using the home page's own styles.
function SectionPreview({ sectionKey, b }) {
  switch (sectionKey) {
    case 'announcement':
      return b.enabled ? (
        <div className="lp-announcement">
          <span>{b.text} </span>
          {b.linkUrl && <span className="lp-announcement-link">{b.linkText || 'Learn more →'}</span>}
        </div>
      ) : (
        <p className="le-hint">The bar is switched off, so visitors don’t see it.</p>
      );
    case 'hero':
      return (
        <div className="lp-hero-copy">
          {b.pill && <span className="lp-pill">{b.pill}</span>}
          <h1 className="lp-h1">
            {b.title} <span className="lp-highlight">{b.highlight}</span>
          </h1>
          <p className="lp-lead">{b.lead}</p>
          <div className="lp-cta-row">
            <span className="lp-btn lp-btn-primary">{b.primaryCtaText}</span>
            <span className="lp-btn lp-btn-ghost">{b.secondaryCtaText}</span>
          </div>
          <ul className="lp-stats">
            {b.stats.map((st, i) => (
              <li key={i}>
                <strong>{st.value}</strong>
                <span>{st.label}</span>
              </li>
            ))}
          </ul>
          <div className="he-bubbles">
            {[b.floatingBadgeA, b.floatingBadgeB, b.floatingBadgeC].filter(Boolean).map((x, i) => (
              <span key={i} className="lp-float he-float">{x}</span>
            ))}
          </div>
        </div>
      );
    case 'languagesSection':
      return (
        <>
          <h2 className="lp-h2">{b.heading}</h2>
          <p className="lp-sub">{b.subheading}</p>
        </>
      );
    case 'featuresSection':
      return (
        <>
          <h2 className="lp-h2">{b.heading}</h2>
          <p className="lp-sub">{b.subheading}</p>
          <div className="lp-feature-grid he-grid">
            {b.features.map((f, i) => (
              <article key={i} className="lp-feature">
                <span className="lp-feature-icon">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </>
      );
    case 'howItWorksSection':
      return (
        <>
          <h2 className="lp-h2">{b.heading}</h2>
          <div className="lp-steps he-grid">
            {b.steps.map((s, i) => (
              <div key={i} className="lp-step">
                <span className="lp-step-num">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </>
      );
    case 'ctaBanner':
      return (
        <div className="lp-final-cta">
          <h2>{b.heading}</h2>
          <p>{b.subheading}</p>
          <span className="lp-btn lp-btn-light">{b.buttonText}</span>
        </div>
      );
    case 'newsletterBanner':
      return (
        <div className="lp-subscribe-banner">
          <div className="lp-subscribe-copy">
            {b.tag && <span className="lp-sub-tag">{b.tag}</span>}
            <h3 className="lp-sub-title">{b.heading}</h3>
            <p className="lp-sub-text">{b.subheading}</p>
          </div>
          <span className="lp-btn lp-btn-primary">{b.buttonLabel}</span>
        </div>
      );
    case 'footer':
      return <p className="he-footer">© {new Date().getFullYear()} {b.copyrightText}</p>;
    default:
      return null;
  }
}
