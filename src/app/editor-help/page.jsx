'use client';

// A short guide to the in-app editors, for the site's editors only.

import React from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Header from '../../components/Header';
import SiteFooter from '../../components/SiteFooter';
import { useCanEditLessons } from '../../lib/lessonEditing';
import '../../components/lessonEditor.css';
import '../subscribers/subscribers.css';
import './editorHelp.css';

const WHERE = [
  ['A lesson and its questions', 'Learn → ✎ Edit on the lesson', '+ Add lesson to this unit, at the bottom of an open unit'],
  ['Flashcards', 'Cards → ✎ Edit this card, under the card', '+ Add card'],
  ['Proverb, etiquette tips, slang', 'Culture → ✎ Edit on each one', '+ Add … to this group'],
  ['Home page text', 'Home page → ✎ Edit, top right of each section', 'The announcement bar’s button is bottom left while the bar is off'],
  ['About and Contact pages', '✎ Edit on each section', 'Contact also has “where messages go” and the form’s topics'],
  ['“Need Personal Tutoring?” card', 'Learn → ✎ Edit tutoring card', 'Can be switched off'],
  ['A language’s name, greeting, colours', 'Learn → ✎ Edit language (top), or home page → Edit a language…', ''],
  ['Newsletter subscribers', 'Account menu → Newsletter subscribers', 'Search, copy emails, download a spreadsheet, remove'],
];

export default function EditorHelpPage() {
  const { user, loading } = useAuth();
  const canEdit = useCanEditLessons();
  const [waited, setWaited] = React.useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setWaited(true), 3000);
    return () => clearTimeout(t);
  }, []);

  let body;
  if (!canEdit && (loading || (user && !waited))) {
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
      <div className="eh">
        <section>
          <h2>The basics</h2>
          <ul>
            <li>Sign in with an editor account and the <strong>✎ Edit</strong> buttons appear next to the things you can change. Learners never see them.</li>
            <li>Every edit opens a form, usually with a preview. Press <strong>Save</strong> when you’re happy; <strong>Cancel</strong> or <kbd>Esc</kbd> closes it without saving.</li>
            <li>
              After saving, <strong>everyone sees the change in about 2–3 minutes</strong>, once the site has rebuilt.
              For lessons, flashcards, culture, About, Contact and the tutoring card you see it straight away;
              home page and language changes appear for you at the same time as everyone else.
            </li>
            <li>Made a mistake? Open the same thing again, change it back and save. Every save is also kept in the site’s history on GitHub, so nothing is lost for good.</li>
          </ul>
        </section>

        <section>
          <h2>Where to find things</h2>
          <div className="subs-table-wrap">
            <table className="subs-table eh-table">
              <thead>
                <tr><th>To change…</th><th>Go to</th><th>Also</th></tr>
              </thead>
              <tbody>
                {WHERE.map(([what, where, also]) => (
                  <tr key={what}>
                    <td data-label="Name">{what}</td>
                    <td data-label="From">{where}</td>
                    <td data-label="Date">{also}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2>Lessons</h2>
          <ul>
            <li><strong>Add question</strong> asks which kind you want. Each kind shows only the boxes it needs:
              <ul>
                <li><strong>Multiple choice</strong>: write the answers and tick the correct one.</li>
                <li><strong>Fill in the blank</strong>: write the sentence with <code>___</code> where the gap goes, then the answers.</li>
                <li><strong>Listening</strong>: the sentence that is read aloud (try 🔊), the question, then the answers.</li>
                <li><strong>Build the sentence</strong>: type the correct sentence and any extra “wrong” words; the tiles are made for you.</li>
                <li><strong>Match the pairs</strong>: fill in both sides of each pair.</li>
              </ul>
            </li>
            <li>Give each question a short <strong>explanation</strong>; learners see it after answering, and the editor reminds you if one is missing.</li>
            <li><strong>▶ Try it</strong> plays your unsaved lesson in the real lesson screen. It doesn’t use hearts or give XP.</li>
            <li>If something would make a question impossible to answer (no correct answer ticked, a missing word tile), Save tells you which question to fix and opens it.</li>
            <li>Use the arrows to reorder questions, the copy button to duplicate one, and the bin to remove one. <strong>Delete this lesson</strong> is at the bottom of the form.</li>
          </ul>
        </section>

        <section>
          <h2>Good to know</h2>
          <ul>
            <li>Links on the pages must start with <code>/</code> for a page on this site (for example <code>/signup</code>) or with <code>https://</code>.</li>
            <li>You can’t delete the last culture tip or slang expression of a course; edit it instead.</li>
            <li>Adding a brand-new language, or uploading pictures, still needs a developer.</li>
            <li>Avoid editing the same thing in two tabs or on two devices at once: the later save wins.</li>
            <li>The two editor accounts are set in the site’s settings. Signing out of the site also signs you out of editing.</li>
          </ul>
        </section>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Header />
      <main className="subs-page">
        <div className="subs-container">
          <h1 className="subs-title">How to edit the site</h1>
          <p className="subs-subtitle">A short guide to the Edit buttons. Only the site’s editors can see this page.</p>
          {body}
        </div>
      </main>
      <SiteFooter source="editor_help_footer" />
    </div>
  );
}
