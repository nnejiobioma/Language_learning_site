'use client';

// Newsletter subscribers, for the site's editors only. Sign-ups are saved in
// Firestore (the "subscribers" collection, one document per email address).
// The list is read with the editor's own sign-in, so it needs a Firestore rule
// that lets the admin accounts read it; without one, the page says so.

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Copy, Download, Loader2, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Header from '../../components/Header';
import SiteFooter from '../../components/SiteFooter';
import { useCanEditLessons } from '../../lib/lessonEditing';
import { db, isFirebaseConfigured, collection, getDocs, doc, deleteDoc } from '../../lib/firebase';
import '../../components/lessonEditor.css';
import './subscribers.css';

const SOURCE_LABELS = {
  landing_banner: 'Home page banner',
  landing_footer: 'Home page footer',
  about_footer: 'About page footer',
  contact_footer: 'Contact page footer',
  app_footer: 'App footer',
  website: 'Website',
};

function sourceLabel(s) {
  if (!s) return '—';
  return SOURCE_LABELS[s] || s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

function formatDate(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

// A spreadsheet-safe CSV cell (also stops a cell being read as a formula).
function csvCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function SubscribersPage() {
  const { user, loading: authLoading } = useAuth();
  const canEdit = useCanEditLessons();
  const [checked, setChecked] = useState(false);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState('');
  const [search, setSearch] = useState('');
  const [note, setNote] = useState('');

  // The editor check finishes a moment after sign-in; wait briefly before
  // telling someone this page isn't for them.
  useEffect(() => {
    if (canEdit) return setChecked(true);
    const t = setTimeout(() => setChecked(true), 3000);
    return () => clearTimeout(t);
  }, [canEdit]);

  const load = async () => {
    setLoading(true);
    setProblem('');
    const byEmail = new Map();
    let cloudDenied = false;

    // 1. Firestore, read with the editor's own sign-in.
    if (isFirebaseConfigured && db) {
      try {
        const snap = await getDocs(collection(db, 'subscribers'));
        snap.forEach((d) => {
          const s = d.data();
          const email = String(s.email || d.id).toLowerCase();
          byEmail.set(email, { ...s, email, docId: d.id, cloud: true });
        });
      } catch (e) {
        if (String(e?.code || e?.message).includes('permission')) cloudDenied = true;
        else setProblem(`Could not load the list: ${e.message}`);
      }
    }

    // 2. Sign-ups kept in the site's own file (older ones, and local testing).
    try {
      const res = await fetch('/api/subscribe', { credentials: 'same-origin' });
      const data = await res.json();
      (data.subscribers || []).forEach((s) => {
        const email = String(s.email || '').toLowerCase();
        if (email && !byEmail.has(email)) byEmail.set(email, { ...s, email, cloud: false });
      });
    } catch {
      // The file list is a bonus; Firestore is the real list.
    }

    if (cloudDenied) setProblem('rules');
    setRows([...byEmail.values()].sort((a, b) => String(b.subscribedAt || '').localeCompare(String(a.subscribedAt || ''))));
    setLoading(false);
  };

  useEffect(() => {
    if (canEdit) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canEdit]);

  useEffect(() => {
    if (!note) return undefined;
    const t = setTimeout(() => setNote(''), 5000);
    return () => clearTimeout(t);
  }, [note]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => [r.name, r.email, sourceLabel(r.source)].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [rows, search]);

  const thisMonth = useMemo(() => {
    const now = new Date();
    return rows.filter((r) => {
      const d = new Date(r.subscribedAt);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }).length;
  }, [rows]);

  const download = () => {
    const lines = [['Name', 'Email', 'Signed up from', 'Date'].join(',')];
    shown.forEach((r) => lines.push([r.name, r.email, sourceLabel(r.source), r.subscribedAt || ''].map(csvCell).join(',')));
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}\r\n`], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `flikslingo-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const copyEmails = async () => {
    try {
      await navigator.clipboard.writeText(shown.map((r) => r.email).join(', '));
      setNote(`Copied ${shown.length} email ${shown.length === 1 ? 'address' : 'addresses'}.`);
    } catch {
      setNote('Your browser did not allow copying. Use Download instead.');
    }
  };

  const remove = async (r) => {
    if (!window.confirm(`Remove ${r.email} from the newsletter list?`)) return;
    try {
      await deleteDoc(doc(db, 'subscribers', r.docId));
      setRows((list) => list.filter((x) => x.email !== r.email));
      setNote(`${r.email} was removed.`);
    } catch (e) {
      setNote(String(e?.code || e?.message).includes('permission')
        ? 'Removing needs the Firestore rule shown on this page.'
        : `Not removed: ${e.message}`);
    }
  };

  let body;
  if (authLoading || (user && !checked)) {
    body = <p className="subs-empty"><Loader2 className="le-spin" size={18} /> Checking your access…</p>;
  } else if (!canEdit) {
    body = (
      <div className="subs-empty">
        <p>This page is for the site’s editors.</p>
        <Link href={user ? '/learn' : '/login'} className="subs-btn">{user ? 'Back to lessons' : 'Log in'}</Link>
      </div>
    );
  } else {
    body = (
      <>
        <div className="subs-stats">
          <div><strong>{rows.length}</strong><span>subscribers</span></div>
          <div><strong>{thisMonth}</strong><span>joined this month</span></div>
        </div>

        {problem === 'rules' && (
          <div className="subs-alert">
            <strong>Firebase isn’t letting this page read the list yet.</strong>
            <p>
              In the Firebase console, open Firestore Database → Rules, add this block inside
              <code> match /databases/{'{database}'}/documents {'{ … }'}</code> (replace any existing
              <code> match /subscribers</code> block), and click Publish:
            </p>
            <pre>{`match /subscribers/{email} {
  allow create: if request.resource.data.keys().hasOnly(['id', 'name', 'email', 'source', 'subscribedAt'])
    && request.resource.data.email == email;
  allow read, delete: if request.auth != null
    && request.auth.token.email in ['nneji.obioma@gmail.com', 'nnejieb@gmail.com'];
}`}</pre>
          </div>
        )}
        {problem && problem !== 'rules' && <div className="subs-alert">{problem}</div>}

        <div className="subs-toolbar">
          <label className="subs-search">
            <Search size={16} aria-hidden="true" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email" aria-label="Search subscribers" />
          </label>
          <div className="subs-actions">
            <button type="button" className="subs-btn is-ghost" onClick={load} disabled={loading}>
              {loading ? <Loader2 className="le-spin" size={15} /> : <RefreshCw size={15} />} Refresh
            </button>
            <button type="button" className="subs-btn is-ghost" onClick={copyEmails} disabled={!shown.length}>
              <Copy size={15} /> Copy emails
            </button>
            <button type="button" className="subs-btn" onClick={download} disabled={!shown.length}>
              <Download size={15} /> Download spreadsheet
            </button>
          </div>
        </div>

        {loading && !rows.length ? (
          <p className="subs-empty"><Loader2 className="le-spin" size={18} /> Loading subscribers…</p>
        ) : !shown.length ? (
          <p className="subs-empty">{rows.length ? 'No one matches that search.' : 'No subscribers yet.'}</p>
        ) : (
          <div className="subs-table-wrap">
            <table className="subs-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Signed up from</th>
                  <th>Date</th>
                  <th><span className="sr-only">Remove</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.email}>
                    <td data-label="Name">{r.name || '—'}</td>
                    <td data-label="Email"><a href={`mailto:${r.email}`}>{r.email}</a></td>
                    <td data-label="From">{sourceLabel(r.source)}</td>
                    <td data-label="Date">{formatDate(r.subscribedAt)}</td>
                    <td className="subs-remove">
                      {r.cloud && (
                        <button type="button" className="le-icon-btn is-danger" onClick={() => remove(r)} aria-label={`Remove ${r.email}`} title="Remove">
                          <Trash2 size={15} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="app-shell">
      <Header />
      <main className="subs-page">
        <div className="subs-container">
          <h1 className="subs-title">Newsletter subscribers</h1>
          <p className="subs-subtitle">Everyone who signed up for the newsletter. Only the site’s editors can see this page.</p>
          {body}
        </div>
      </main>
      {note && (
        <div className="editor-toast" role="status">
          <span>{note}</span>
          <button type="button" onClick={() => setNote('')} aria-label="Dismiss">✕</button>
        </div>
      )}
      <SiteFooter source="subscribers_footer" />
    </div>
  );
}
