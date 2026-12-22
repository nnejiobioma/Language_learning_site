import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getAdmin, isSameOrigin } from '../../../lib/adminAuth';

// Statically bundled CMS data so serverless environments (/var/task) always have every file available
import siteSettingsJson from '../../../data/cms/site_settings.json';
import aboutJson from '../../../data/cms/about.json';
import contactJson from '../../../data/cms/contact.json';
import leaderboardJson from '../../../data/cms/leaderboard.json';
import languagesMetaJson from '../../../data/cms/languages_meta.json';
import subscribersJson from '../../../data/subscribers.json';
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
  'src/data/subscribers.json': subscribersJson,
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

// The commit this deployment was built from (set by Vercel).
const DEPLOY_SHA = process.env.VERCEL_GIT_COMMIT_SHA || '';

const BUILTIN_MEDIA = [
  'mascot.jpg',
  'spanish_badge.jpg',
  'french_badge.jpg',
  'german_badge.jpg',
  'japanese_badge.jpg',
  'mandarin_badge.jpg',
  'pidgin_badge.jpg',
  'yoruba_badge.jpg',
  'portuguese_badge.jpg',
  'swedish_badge.jpg',
  'finnish_badge.jpg',
  'igbo_badge.jpg',
  'hausa_badge.jpg'
].map((name) => ({
  id: `public/images/${name}`,
  name,
  path: `public/images/${name}`,
  size: 45000,
  displayURL: `/images/${name}`
}));

function normalizeRelPath(relPath = '') {
  return String(relPath).replace(/^[/\\]+/, '').split(path.sep).join('/');
}

// The editor may only touch content: the CMS JSON files, the subscriber list
// and uploaded images. Never site code, settings or anything outside these.
const CONTENT_FILE = /^src\/data\/cms\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.json$/i;
const SUBSCRIBERS_FILE = 'src/data/subscribers.json';
const UPLOAD_FILE = /^public\/images\/uploads\/[a-z0-9._ -]+\.(?:jpe?g|png|gif|webp|avif)$/i;

const hasDotSegments = (p) => p.split('/').some((seg) => seg === '..' || seg === '.');

function contentPath(relPath) {
  const p = normalizeRelPath(relPath);
  if (hasDotSegments(p) || !(CONTENT_FILE.test(p) || p === SUBSCRIBERS_FILE)) {
    throw new Error(`The editor can't open or save "${p}".`);
  }
  return p;
}

function uploadPath(relPath) {
  const p = normalizeRelPath(relPath);
  if (hasDotSegments(p) || !UPLOAD_FILE.test(p)) {
    throw new Error(`Images can only be uploaded to public/images/uploads (jpg, png, gif, webp or avif): "${p}".`);
  }
  return p;
}

function folderPath(folder) {
  const p = normalizeRelPath(folder).replace(/\/+$/, '');
  if (hasDotSegments(p) || !/^src\/data\/cms(?:\/[a-z0-9_-]+)*$/i.test(p)) {
    throw new Error(`The editor can't list "${p}".`);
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

function parseOrNull(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Every lesson file as { path: text }. Locally: read the folder. On Vercel:
// the lessons this deployment was built with, plus any lesson added, changed
// or deleted on GitHub since then (one API call), so the list is current
// while the next deployment builds.
async function readAllLessonFiles() {
  const files = new Map();
  if (!IS_SERVERLESS) {
    const dir = resolveSafePath(LESSONS_FOLDER);
    if (fs.existsSync(/*turbopackIgnore: true*/ dir)) {
      for (const name of fs.readdirSync(/*turbopackIgnore: true*/ dir)) {
        if (!name.toLowerCase().endsWith('.json')) continue;
        files.set(`${LESSONS_FOLDER}/${name}`, fs.readFileSync(/*turbopackIgnore: true*/ path.join(dir, name), 'utf8'));
      }
    }
    return files;
  }

  for (const [p, data] of Object.entries(BUNDLED_FILES)) {
    if (p.startsWith(`${LESSONS_FOLDER}/`) && data) files.set(p, JSON.stringify(data, null, 2));
  }
  if (GITHUB_TOKEN && DEPLOY_SHA) {
    try {
      const res = await fetch(
        `https://api.github.com/repos/${GITHUB_REPO}/compare/${DEPLOY_SHA}...${encodeURIComponent(GITHUB_BRANCH)}`,
        {
          headers: {
            Authorization: `Bearer ${GITHUB_TOKEN}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28'
          },
          cache: 'no-store'
        }
      );
      if (res.ok) {
        const { files: changed = [] } = await res.json();
        for (const c of changed) {
          if (c.previous_filename && LESSON_FILE.test(c.previous_filename)) files.delete(c.previous_filename);
          if (!LESSON_FILE.test(c.filename)) continue;
          if (c.status === 'removed') {
            files.delete(c.filename);
          } else {
            const text = await readEntryContent(c.filename);
            if (text !== null) files.set(c.filename, text);
          }
        }
      }
    } catch {
      // Fall back to the lessons this deployment was built with.
    }
  }
  return files;
}

// Lessons in course order: language, then unit as listed in the course, then
// the lesson's number in its unit.
async function lessonEntries() {
  const files = await readAllLessonFiles();
  const unitIndex = new Map();
  for (const [p, doc] of Object.entries(BUNDLED_FILES)) {
    if (!p.startsWith('src/data/cms/curricula/')) continue;
    (doc?.customUnits || []).forEach((u, i) => unitIndex.set(`${doc.id}|${u?.id}`, i));
  }
  const rows = [...files].map(([p, text]) => ({ p, text, d: parseOrNull(text) || {} }));
  const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
  rows.sort(
    (a, b) =>
      String(a.d.language || '').localeCompare(String(b.d.language || '')) ||
      num(unitIndex.get(`${a.d.language}|${a.d.unit}`), 1e6) - num(unitIndex.get(`${b.d.language}|${b.d.unit}`), 1e6) ||
      num(a.d.order, 1e6) - num(b.d.order, 1e6) ||
      String(a.d.title || '').localeCompare(String(b.d.title || '')) ||
      a.p.localeCompare(b.p)
  );
  const nowIso = new Date().toISOString();
  return rows.map(({ p, text }) => ({
    file: { path: p, id: p, author: 'CMS Admin', updatedOn: nowIso },
    data: text
  }));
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
    body: JSON.stringify({ message: commitMessage || `Delete ${relPath} via Decap CMS`, sha, branch: GITHUB_BRANCH })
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
      message: commitMessage || `Update ${cleanPath} via Decap CMS`,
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

export async function GET(req) {
  if (!(await getAdmin(req))) return notSignedIn();
  return NextResponse.json({
    repo: 'Language_learning_site',
    publish_modes: ['simple'],
    type: 'local_fs'
  });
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
      case 'info': {
        return NextResponse.json({
          repo: 'Language_learning_site',
          publish_modes: ['simple'],
          type: 'local_fs'
        });
      }

      case 'entriesByFolder': {
        const { folder, extension } = params;
        const cleanFolder = folderPath(folder);
        const extSuffix = extension ? `.${extension.toLowerCase()}` : '.json';
        if (cleanFolder === LESSONS_FOLDER) {
          return NextResponse.json(await lessonEntries());
        }

        // Collect all candidate paths from both bundled files and local disk
        const candidatePaths = new Set(
          Object.keys(BUNDLED_FILES).filter(
            (k) => k.startsWith(`${cleanFolder}/`) && k.toLowerCase().endsWith(extSuffix)
          )
        );

        try {
          const folderAbs = resolveSafePath(cleanFolder);
          if (fs.existsSync(/*turbopackIgnore: true*/ folderAbs)) {
            const items = fs.readdirSync(/*turbopackIgnore: true*/ folderAbs, { withFileTypes: true });
            for (const item of items) {
              if (item.isFile() && item.name.toLowerCase().endsWith(extSuffix)) {
                candidatePaths.add(`${cleanFolder}/${item.name}`);
              }
            }
          }
        } catch {
          // Serverless environment: rely on candidatePaths
        }

        const nowIso = new Date().toISOString();
        const entries = await Promise.all(
          Array.from(candidatePaths).map(async (relPath) => {
            const data = await readEntryContent(relPath);
            if (data === null) return null;
            return {
              file: {
                path: relPath,
                id: relPath,
                author: 'CMS Admin',
                updatedOn: nowIso
              },
              data
            };
          })
        );

        return NextResponse.json(entries.filter(Boolean));
      }

      // For the lesson editor's "Course and unit" dropdown.
      case 'listUnits': {
        const coursePaths = Object.keys(BUNDLED_FILES).filter((p) => p.startsWith('src/data/cms/curricula/'));
        const courses = await Promise.all(
          coursePaths.map(async (p) => {
            const doc = parseOrNull(await readEntryContent(p)) || BUNDLED_FILES[p] || {};
            return {
              id: doc.id,
              title: doc.title,
              units: (doc.customUnits || []).filter(Boolean).map((u) => ({ id: u.id, title: u.title, level: u.level }))
            };
          })
        );
        courses.sort((x, y) => String(x.title || '').localeCompare(String(y.title || '')));
        return NextResponse.json(courses.filter((c) => c.id));
      }

      case 'entriesByFiles': {
        const { files = [] } = params;
        const nowIso = new Date().toISOString();
        const entries = await Promise.all(
          files.map(async (f) => {
            const relPath = contentPath(f.path);
            const data = await readEntryContent(relPath);
            if (data === null) return null;
            return {
              file: {
                path: f.path,
                label: f.label,
                id: f.path,
                author: 'CMS Admin',
                updatedOn: nowIso
              },
              data
            };
          })
        );
        return NextResponse.json(entries.filter(Boolean));
      }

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
            author: 'CMS Admin',
            updatedOn: new Date().toISOString()
          },
          data
        });
      }

      case 'persistEntry': {
        const { entry, dataFiles = [], assets = [], options = {} } = params;
        const filesToWrite = dataFiles.length > 0 ? dataFiles : entry ? [entry] : [];
        const commitMsg = options.commitMessage || 'Update content via Decap CMS';

        let wroteLocally = false;
        let wroteGitHub = false;

        // Check every path first so a bad one can't leave a half-saved entry.
        filesToWrite.forEach((df) => df?.path && contentPath(df.path));
        assets.forEach((a) => a?.path && uploadPath(a.path));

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
              console.warn('[Decap API] Local write skipped:', fsErr.message);
            }
          }

          if (GITHUB_TOKEN) {
            await commitFileToGitHub(cleanPath, Buffer.from(df.raw, 'utf8').toString('base64'), commitMsg);
            wroteGitHub = true;
          }
        }

        for (const asset of assets) {
          if (!asset || !asset.path) continue;
          const cleanAssetPath = uploadPath(asset.path);
          const buf = Buffer.from(asset.content, asset.encoding || 'base64');

          if (!IS_SERVERLESS) {
            try {
              const absAsset = resolveSafePath(cleanAssetPath);
              fs.mkdirSync(/*turbopackIgnore: true*/ path.dirname(absAsset), { recursive: true });
              fs.writeFileSync(/*turbopackIgnore: true*/ absAsset, buf);
              wroteLocally = true;
            } catch (fsErr) {
              console.warn('[Decap API] Local asset write skipped:', fsErr.message);
            }
          }

          if (GITHUB_TOKEN) {
            await commitFileToGitHub(cleanAssetPath, buf.toString('base64'), commitMsg);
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

      case 'getMedia': {
        const seenPaths = new Set();
        const mediaFiles = [];

        for (const item of BUILTIN_MEDIA) {
          seenPaths.add(item.path);
          mediaFiles.push(item);
        }

        if (!IS_SERVERLESS) {
          try {
            const dirsToScan = [resolveSafePath('public/images/uploads'), resolveSafePath('public/images')];
            for (const scanDir of dirsToScan) {
              if (!fs.existsSync(/*turbopackIgnore: true*/ scanDir)) continue;
              const items = fs.readdirSync(/*turbopackIgnore: true*/ scanDir, { withFileTypes: true });
              for (const item of items) {
                if (!item.isFile() || item.name.startsWith('.')) continue;
                const full = path.join(scanDir, item.name);
                const relPath = normalizeRelPath(path.relative(ROOT_DIR, full));
                if (seenPaths.has(relPath)) continue;
                seenPaths.add(relPath);
                const stat = fs.statSync(/*turbopackIgnore: true*/ full);
                const publicUrl = relPath.startsWith('public/') ? relPath.slice('public'.length) : `/${relPath}`;
                mediaFiles.push({
                  id: relPath,
                  name: item.name,
                  path: relPath,
                  size: stat.size,
                  displayURL: publicUrl
                });
              }
            }
          } catch {
            // Ignore filesystem scan errors in serverless environments
          }
        }

        return NextResponse.json(mediaFiles);
      }

      case 'getMediaFile': {
        const { path: mediaPath } = params;
        const relPath = normalizeRelPath(mediaPath);
        const publicUrl = relPath.startsWith('public/') ? relPath.slice('public'.length) : `/${relPath}`;
        return NextResponse.json({
          id: relPath,
          name: path.basename(relPath),
          path: relPath,
          size: 45000,
          displayURL: publicUrl
        });
      }

      case 'persistMedia': {
        const { asset } = params;
        if (!asset || !asset.path) {
          return NextResponse.json({ error: 'Invalid media asset' }, { status: 400 });
        }
        const relPath = uploadPath(asset.path);
        const buf = Buffer.from(asset.content, asset.encoding || 'base64');

        if (!IS_SERVERLESS) {
          try {
            const absAsset = resolveSafePath(relPath);
            fs.mkdirSync(/*turbopackIgnore: true*/ path.dirname(absAsset), { recursive: true });
            fs.writeFileSync(/*turbopackIgnore: true*/ absAsset, buf);
          } catch (fsErr) {
            console.warn('[Decap API] Local media write skipped:', fsErr.message);
          }
        }

        if (GITHUB_TOKEN) {
          await commitFileToGitHub(relPath, buf.toString('base64'), `Upload media ${path.basename(relPath)} via Decap CMS`);
        }

        const publicUrl = relPath.startsWith('public/') ? relPath.slice('public'.length) : `/${relPath}`;

        return NextResponse.json({
          id: relPath,
          name: path.basename(relPath),
          size: buf.length,
          displayURL: publicUrl,
          path: relPath
        });
      }

      case 'deleteFile':
      case 'deleteFiles': {
        const paths = params.paths || (params.path ? [params.path] : []);
        // Lessons are deleted from the repository too; pictures only locally.
        const lessons = [];
        const uploads = [];
        for (const p of paths) {
          const clean = normalizeRelPath(p);
          // Anything else is refused before a single file is touched.
          if (LESSON_FILE.test(clean)) lessons.push(lessonPath(clean));
          else uploads.push(uploadPath(clean));
        }
        for (const p of lessons) {
          if (!IS_SERVERLESS) {
            const absFile = resolveSafePath(p);
            if (fs.existsSync(/*turbopackIgnore: true*/ absFile)) fs.unlinkSync(/*turbopackIgnore: true*/ absFile);
          }
          delete BUNDLED_FILES[p];
          await deleteFileOnGitHub(p, params.options?.commitMessage || params.commitMessage);
        }
        if (!IS_SERVERLESS) {
          for (const p of uploads) {
            try {
              const absFile = resolveSafePath(uploadPath(p));
              if (fs.existsSync(/*turbopackIgnore: true*/ absFile)) {
                fs.unlinkSync(/*turbopackIgnore: true*/ absFile);
              }
            } catch {}
          }
        }
        return NextResponse.json({ deleted: true });
      }

      default:
        return NextResponse.json({ error: `Unsupported Decap action: ${action}` }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
