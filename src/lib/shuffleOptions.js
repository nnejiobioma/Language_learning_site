// Shuffles a question's answer options so the correct answer is not always in
// the same place (much of the content lists it first or second).
//
// Some exam questions label their options "A) …", "B) …". Those labels are
// re-applied in the new order, and correctAnswer is rewritten to match.

const LABEL = /^([A-H])([).])\s+/;

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function shuffleQuestionOptions(question) {
  const options = question?.options;
  if (!Array.isArray(options) || options.length < 2) return question;
  if (options.some(o => typeof o !== 'string')) return question;

  const labelled = options.every(o => LABEL.test(o));
  if (!labelled) {
    return { ...question, options: shuffle(options) };
  }

  const mark = options[0].match(LABEL)[2];
  const bare = options.map(o => o.replace(LABEL, ''));
  const correctIndex = options.indexOf(question.correctAnswer);
  const order = shuffle(bare.map((_, i) => i));
  const relabel = (text, i) => `${String.fromCharCode(65 + i)}${mark} ${text}`;
  const newOptions = order.map((from, i) => relabel(bare[from], i));
  const next = { ...question, options: newOptions };
  if (correctIndex >= 0) {
    next.correctAnswer = newOptions[order.indexOf(correctIndex)];
  }
  return next;
}

export function shuffleAllOptions(questions) {
  return (questions || []).map(shuffleQuestionOptions);
}
