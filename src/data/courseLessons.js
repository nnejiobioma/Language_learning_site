// Each lesson lives in its own file in src/data/cms/lessons/, so the content
// editor can show one lesson per page. A lesson file names its course
// (`language`, the course file's id), its unit (`unit`, the unit's id) and its
// place in that unit (`order`). attachLessons puts the lessons back inside
// their units, giving the same shape the site has always read:
// customUnits[].lessons[].questions[].

const LESSON_META_KEYS = ['language', 'unit', 'order'];

function byOrder(a, b) {
  const ao = Number.isFinite(Number(a.order)) ? Number(a.order) : Infinity;
  const bo = Number.isFinite(Number(b.order)) ? Number(b.order) : Infinity;
  if (ao !== bo) return ao - bo;
  return String(a.title || '').localeCompare(String(b.title || '')) || String(a.id || '').localeCompare(String(b.id || ''));
}

export function lessonWithoutMeta(lesson) {
  const out = {};
  for (const [k, v] of Object.entries(lesson)) {
    if (!LESSON_META_KEYS.includes(k)) out[k] = v;
  }
  return out;
}

/**
 * @param {object} courseDoc  a course file (src/data/cms/curricula/<id>.json)
 * @param {object[]} lessons  every lesson file, for all courses
 */
export function attachLessons(courseDoc, lessons) {
  if (!courseDoc || !Array.isArray(courseDoc.customUnits)) return courseDoc;
  const lang = courseDoc.id;
  const unitIds = new Set(courseDoc.customUnits.map((u) => u && u.id));
  const byUnit = new Map();
  for (const lesson of lessons || []) {
    if (!lesson) continue;
    // The editor fills in `language`; a lesson without one belongs to the
    // course that has its unit.
    const mine = lesson.language ? lesson.language === lang : unitIds.has(lesson.unit);
    if (!mine) continue;
    if (!byUnit.has(lesson.unit)) byUnit.set(lesson.unit, []);
    byUnit.get(lesson.unit).push(lesson);
  }
  return {
    ...courseDoc,
    customUnits: courseDoc.customUnits.map((unit) => {
      if (!unit) return unit;
      const own = byUnit.get(unit.id);
      // A course file from before the split still carries its lessons inline.
      if (!own) return Array.isArray(unit.lessons) ? unit : { ...unit, lessons: [] };
      return { ...unit, lessons: [...own].sort(byOrder).map(lessonWithoutMeta) };
    })
  };
}
