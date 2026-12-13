'use strict';

const LEVELS = ['beginner', 'intermediate', 'advanced'];
const WEIGHTS = { subject: 50, level: 20, reciprocity: 15, slots: 15, format: 5, rating: 10 };
const MAX_SCORE = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);

const norm = (s) => String(s).trim().toLowerCase();

function commonItems(a = [], b = []) {
  const set = new Set(a);
  return b.filter((x) => set.has(x));
}

/**
 * Оценка пары «ищущий — кандидат». Возвращает null, если пара не подходит:
 * кандидат не учит нужному предмету или нет общих свободных слотов.
 */
function scorePair(seeker, candidate) {
  if (seeker.id === candidate.id) return null;

  const wanted = (seeker.learn || []).map((x) => ({ subject: norm(x.subject), level: x.level }));
  const matches = (candidate.teach || []).filter((t) => wanted.some((w) => w.subject === norm(t.subject)));
  if (matches.length === 0) return null;

  const slots = commonItems(seeker.slots, candidate.slots);
  if (slots.length === 0) return null;

  let score = WEIGHTS.subject;

  const levelOk = matches.some((t) => {
    const need = wanted.find((w) => w.subject === norm(t.subject));
    return LEVELS.indexOf(t.level) >= LEVELS.indexOf(need.level || 'beginner');
  });
  if (levelOk) score += WEIGHTS.level;

  const candidateWants = (candidate.learn || []).map((x) => norm(x.subject));
  if ((seeker.teach || []).some((t) => candidateWants.includes(norm(t.subject)))) {
    score += WEIGHTS.reciprocity;
  }

  score += Math.min(slots.length, 3) * (WEIGHTS.slots / 3);
  if (commonItems(seeker.formats, candidate.formats).length > 0) score += WEIGHTS.format;
  score += ((candidate.rating || 0) / 5) * WEIGHTS.rating;

  return {
    candidateId: candidate.id,
    name: candidate.name,
    score: Math.round(score * 10) / 10,
    percent: Math.round((score / MAX_SCORE) * 100),
    commonSlots: slots,
  };
}

/** Подбирает и ранжирует партнёров для пользователя. */
function rank(seeker, candidates, limit = 10) {
  return candidates
    .map((c) => ({ result: scorePair(seeker, c), rating: c.rating || 0 }))
    .filter((x) => x.result)
    .sort((a, b) => b.result.score - a.result.score || b.rating - a.rating || a.result.candidateId.localeCompare(b.result.candidateId))
    .slice(0, limit)
    .map((x) => x.result);
}

module.exports = { scorePair, rank, WEIGHTS, MAX_SCORE };
