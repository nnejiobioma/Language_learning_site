// Helpers that tidy course titles for display.
// Course data repeats the unit or lesson number in each title
// ("Unidad 1: Primeros Pasos (First Steps)"), which the Learn page already shows.

const NUMBER_PREFIX =
  /^(unidad|unit|unité|unite|einheit|enhet|yksikkö|unidade|lección|leccion|lesson|leçon|lecon|lektion|oppitunti|lição|licao|phase)\s*[\d.]+\s*(\(([^)]*)\))?\s*[:.\-–—]\s*/i;

const LEVEL_CODE = /^(?:[ABC][12](?:\.\d)?(?:\/C2)?|N[1-5]|HSK\s?[\d-]+)$/i;

// "Unidad 1: Primeros Pasos (First Steps)" -> { title: "Primeros Pasos", gloss: "First Steps", tag: "" }
// "Unit 1 (A1.1): Foundations"           -> { title: "Foundations", gloss: "", tag: "A1.1" }
export function splitCourseTitle(raw = '') {
  let text = String(raw).trim();
  let tag = '';

  const prefix = text.match(NUMBER_PREFIX);
  if (prefix) {
    if (prefix[3] && LEVEL_CODE.test(prefix[3].trim())) tag = prefix[3].trim();
    const rest = text.slice(prefix[0].length).trim();
    if (rest) text = rest;
  }

  let gloss = '';
  const trailing = text.match(/^(.*\S)\s*\(([^()]+)\)$/);
  if (trailing) {
    const inner = trailing[2].trim();
    if (LEVEL_CODE.test(inner)) {
      tag = tag || inner;
      text = trailing[1];
    } else if (trailing[1].length >= 3) {
      gloss = inner;
      text = trailing[1];
    }
  }

  return { title: text, gloss, tag };
}

// Short code for a level heading, e.g. "Nivel A1: Inicial" -> "A1".
export function levelCode(level = '') {
  const m = String(level).match(/\b([ABC][12](?:\/C2)?|N[1-5]|HSK\s?[\d-]+)\b/);
  return m ? m[1] : '';
}

// Groups consecutive units that share a level. Returns null when every unit
// has its own level (nothing worth grouping).
export function groupUnitsByLevel(units = []) {
  const groups = [];
  units.forEach((unit, unitIdx) => {
    const level = (unit.level || '').trim();
    const last = groups[groups.length - 1];
    if (last && last.level === level) {
      last.items.push({ unit, unitIdx });
    } else {
      groups.push({ level, items: [{ unit, unitIdx }] });
    }
  });
  if (groups.length <= 1 || groups.length === units.length) return null;
  return groups;
}
