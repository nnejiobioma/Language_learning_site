import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getAdmin, isSameOrigin } from '../../../lib/adminAuth';

// Saves the site's content for the in-app editors (lessons, flashcards, culture,
// pages, languages). Editors only: every request needs the admin session and
// must come from this site. On Vercel each save becomes a commit on GitHub.

// Statically bundled CMS data so serverless environments (/var/task) always have every file available
import siteSettingsJson from '../../../data/cms/site_settings.json';
import aboutJson from '../../../data/cms/about.json';
import contactJson from '../../../data/cms/contact.json';
import leaderboardJson from '../../../data/cms/leaderboard.json';
import languagesMetaJson from '../../../data/cms/languages_meta.json';
import spanishJson from '../../../data/cms/curricula/spanish.json';
import frenchJson from '../../../data/cms/curricula/french.json';
import germanJson from '../../../data/cms/curricula/german.json';
import japaneseJson from '../../../data/cms/curricula/japanese.json';
import mandarinJson from '../../../data/cms/curricula/mandarin.json';
import pidginJson from '../../../data/cms/curricula/pidgin.json';
import yorubaJson from '../../../data/cms/curricula/yoruba.json';
import portugueseJson from '../../../data/cms/curricula/portuguese.json';
import swedishJson from '../../../data/cms/curricula/swedish.json';
import finnishJson from '../../../data/cms/curricula/finnish.json';
import igboJson from '../../../data/cms/curricula/igbo.json';
import hausaJson from '../../../data/cms/curricula/hausa.json';

// One file per lesson, read at build time (see src/data/courseLessons.js).
const LESSONS_FOLDER = 'src/data/cms/lessons';
const LESSON_FILE = /^src\/data\/cms\/lessons\/[a-z0-9_-]+\.json$/i;
const BUNDLED_LESSONS = Object.fromEntries(
  Object.entries(import.meta.glob('../../../data/cms/lessons/*.json', { eager: true, import: 'default' })).map(
    ([key, data]) => [`${LESSONS_FOLDER}/${key.split('/').pop()}`, data]
  )
);

const ROOT_DIR = process.cwd();
const GITHUB_REPO = process.env.GITHUB_REPO || 'nnejiobioma/Language_learning_site';
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || 'main';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || process.env.DECAP_GITHUB_TOKEN || '';
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || ROOT_DIR.startsWith('/var/task'));

const BUNDLED_FILES = {
  'src/data/cms/site_settings.json': siteSettingsJson,
  'src/data/cms/about.json': aboutJson,
  'src/data/cms/contact.json': contactJson,
  'src/data/cms/leaderboard.json': leaderboardJson,
  'src/data/cms/languages_meta.json': languagesMetaJson,
  'src/data/cms/curricula/spanish.json': spanishJson,
  'src/data/cms/curricula/french.json': frenchJson,
  'src/data/cms/curricula/german.json': germanJson,
  'src/data/cms/curricula/japanese.json': japaneseJson,
  'src/data/cms/curricula/mandarin.json': mandarinJson,
  'src/data/cms/curricula/pidgin.json': pidginJson,
  'src/data/cms/curricula/yoruba.json': yorubaJson,
  'src/data/cms/curricula/portuguese.json': portugueseJson,
  'src/data/cms/curricula/swedish.json': swedishJson,
  'src/data/cms/curricula/finnish.json': finnishJson,
  'src/data/cms/curricula/igbo.json': igboJson,
  'src/data/cms/curricula/hausa.json': hausaJson,
  ...BUNDLED_LESSONS
};

function normalizeRelPath(relPath = '') {
  return String(relPath).replace(/^[/\\]+/, '').split(path.sep).join('/');
}

// The editor may only touch content: the CMS JSON files, the subscriber list
// and uploaded images. Never site code, settings or anything outside these.
const CONTENT_FILE = /^src\/data\/cms\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.json$/i;

const hasDotSegments = (p) => p.split('/').some((seg) => seg === '..' || seg === '.');

function contentPath(relPath) {
  const p = normalizeRelPath(relPath);
  if (hasDotSegments(p) || !CONTENT_FILE.test(p)) {
    throw new Error(`The editor can't open or save "${p}".`);
  }
  return p;
}

function lessonPath(relPath) {
  const p = normalizeRelPath(relPath);
  if (hasDotSegments(p) || !LESSON_FILE.test(p)) {
    throw new Error(`The editor can only delete lessons, not "${p}".`);
  }
  return p;
}

async function deleteFileOnGitHub(relPath, commitMessage) {
  if (!GITHUB_TOKEN) return false;
  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/${relPath}`;
  const headers = {
    Authorization: `Bearer ${GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(GITHUB_BRANCH)}`, { headers, cache: 'no-store' });
  if (getRes.status === 404) return true;
  if (!getRes.ok) throw new Error(`GitHub API lookup failed (${getRes.status}).`);
  const { sha } = await getRes.json();
  const delRes = await fetch(apiUrl, {
    method: 'DELETE',
    headers,
    body: JSON.stringify({ message: commitMessage || `Delete ${relPath} (in-app editor)`, sha, branch: GITHUB_BRANCH })
  });
  if (!delRes.ok) throw new Error(`GitHub API delete failed (${delRes.status}): ${await delRes.text()}`);
  return true;
}

const notSignedIn = () => NextResponse.json(
  { error: 'Your editor session has ended. Reload /admin and sign in again.' },
  { status: 401 }
);

function resolveSafePath(relPath = '') {
  const clean = normalizeRelPath(relPath);
  const resolved = path.resolve(/*turbopackIgnore: true*/ ROOT_DIR, clean);
  if (resolved !== ROOT_DIR && !resolved.startsWith(ROOT_DIR + path.sep)) {
    throw new Error('Path traversal outside workspace is not allowed.');
  }
  return resolved;
}

async function readEntryContent(relPath) {
  const cleanPath = normalizeRelPath(relPath);

  // 1. On serverless or when GITHUB_TOKEN is set, try reading latest committed version from GitHub first
  if (IS_SERVERLESS || GITHUB_TOKEN) {
    try {
      if (GITHUB_TOKEN) {
        const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/${cleanPath}?ref=${encodeURIComponent(GITHUB_BRANCH)}`;
        const res = await fetch(apiUrl, {
          headers: {
            Authorization: `Bearer ${GITHUB_TOKEN}`,
            Accept: 'application/vnd.github.raw+json',
            'X-GitHub-Api-Version': '2022-11-28'
          },
          cache: 'no-store'
        });
        if (res.ok) {
          return await res.text();
        }
      } else {
        const rawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO}/${encodeURIComponent(GITHUB_BRANCH)}/${cleanPath}`;
        const res = await fetch(rawUrl, { cache: 'no-store' });
        if (res.ok) {
          return await res.text();
        }
      }
    } catch {
      // Fallback to local or bundled
    }
  }

  // 2. Try reading from local disk (works in local dev)
  try {
    const absFile = resolveSafePath(cleanPath);
    if (fs.existsSync(/*turbopackIgnore: true*/ absFile)) {
      return fs.readFileSync(/*turbopackIgnore: true*/ absFile, 'utf8');
    }
  } catch {
    // Fallback to bundled
  }

  // 3. Fallback to statically bundled JSON
  if (BUNDLED_FILES[cleanPath] !== undefined) {
    return JSON.stringify(BUNDLED_FILES[cleanPath], null, 2);
  }

  return null;
}

async function commitFileToGitHub(relPath, contentBase64, commitMessage) {
  if (!GITHUB_TOKEN) return false;
  const cleanPath = normalizeRelPath(relPath);
  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/${cleanPath}`;
  const headers = {
    Authorization: `Bearer ${GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28'
  };

  let sha = undefined;
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(GITHUB_BRANCH)}`, {
    headers,
    cache: 'no-store'
  });
  if (getRes.ok) {
    const existing = await getRes.json();
    sha = existing.sha;
  }

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message: commitMessage || `Update ${cleanPath} (in-app editor)`,
      content: contentBase64,
      branch: GITHUB_BRANCH,
      ...(sha ? { sha } : {})
    })
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`GitHub API commit failed (${putRes.status}): ${errText}`);
  }
  return true;
}

export async function POST(req) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: 'Cross-site request refused.' }, { status: 403 });
  }
  if (!(await getAdmin(req))) return notSignedIn();
  try {
    const body = await req.json();
    const { action, params = {} } = body;

    switch (action) {
      case 'getEntry': {
        const { path: filePath } = params;
        const relPath = contentPath(filePath);
        const data = await readEntryContent(relPath);
        if (data === null) {
          return NextResponse.json({ error: `Entry not found: ${relPath}` }, { status: 404 });
        }
        return NextResponse.json({
          file: {
            path: filePath,
            id: filePath,
            author: 'Editor',
            updatedOn: new Date().toISOString()
          },
          data
        });
      }

      case 'persistEntry': {
        const { dataFiles = [], options = {} } = params;
        const filesToWrite = dataFiles;
        const commitMsg = options.commitMessage || 'Update content (in-app editor)';

        let wroteLocally = false;
        let wroteGitHub = false;

        // Check every path first so a bad one can't leave a half-saved entry.
        filesToWrite.forEach((df) => df?.path && contentPath(df.path));

        for (const df of filesToWrite) {
          if (!df || !df.path) continue;
          const cleanPath = contentPath(df.path);

          // Update in-memory bundle cache for current lambda instance
          try {
            BUNDLED_FILES[cleanPath] = JSON.parse(df.raw);
          } catch {}

          if (!IS_SERVERLESS) {
            try {
              const absFile = resolveSafePath(cleanPath);
              fs.mkdirSync(/*turbopackIgnore: true*/ path.dirname(absFile), { recursive: true });
              fs.writeFileSync(/*turbopackIgnore: true*/ absFile, df.raw, 'utf8');
              wroteLocally = true;
            } catch (fsErr) {
              console.warn('[Content API] Local write skipped:', fsErr.message);
            }
          }

          if (GITHUB_TOKEN) {
            await commitFileToGitHub(cleanPath, Buffer.from(df.raw, 'utf8').toString('base64'), commitMsg);
            wroteGitHub = true;
          }
        }

        if (IS_SERVERLESS && !wroteGitHub && !wroteLocally) {
          return NextResponse.json(
            {
              error:
                'To save changes from production (Vercel), add GITHUB_TOKEN to your Vercel Environment Variables with Read & Write Contents access to nnejiobioma/Language_learning_site.'
            },
            { status: 400 }
          );
        }

        return NextResponse.json({ saved: true });
      }

      case 'deleteFiles': {
        // Only whole lessons can be deleted; anything else is refused first.
        const lessons = (params.paths || []).map((p) => lessonPath(normalizeRelPath(p)));
        for (const p of lessons) {
          if (!IS_SERVERLESS) {
            const absFile = resolveSafePath(p);
            if (fs.existsSync(/*turbopackIgnore: true*/ absFile)) fs.unlinkSync(/*turbopackIgnore: true*/ absFile);
          }
          delete BUNDLED_FILES[p];
          await deleteFileOnGitHub(p, params.options?.commitMessage || params.commitMessage);
        }
        return NextResponse.json({ deleted: true });
      }

      default:
        return NextResponse.json({ error: `Unsupported action: ${action}` }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
