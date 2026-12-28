/**
 * Learning path progress, kept in the browser
 */
import { safeLocalStorage } from './safeStorage';

const STORAGE_PREFIX = 'learning_path_progress';

const getStorageKey = (userId, subjectId) => `${STORAGE_PREFIX}_${userId}_${subjectId}`;

/**
 * Get the full progress object for a user+subject
 */
export const getProgress = (userId, subjectId) => {
  try {
    const key = getStorageKey(userId, subjectId);
    const raw = safeLocalStorage.getItem(key);
    if (!raw) return { completedChapters: [], stars: {}, scores: {}, lastUpdated: 0 };
    const parsed = JSON.parse(raw);
    return {
      completedChapters: parsed.completedChapters || [],
      stars: parsed.stars || {},
      scores: parsed.scores || {},
      lastUpdated: parsed.lastUpdated || 0,
    };
  } catch (e) {
    console.warn('Failed to read learning path progress:', e);
    return { completedChapters: [], stars: {}, scores: {}, lastUpdated: 0 };
  }
};

/**
 * Mark a chapter as complete with a star rating and percentage score
 */
export const markChapterComplete = (userId, subjectId, chapterId, stars = 1, percentage = 0) => {
  try {
    const progress = getProgress(userId, subjectId);

    if (percentage >= 70) {
      if (!progress.completedChapters.includes(chapterId)) {
        progress.completedChapters.push(chapterId);
      }
    }

    const existingStars = progress.stars[chapterId] || 0;
    progress.stars[chapterId] = Math.max(existingStars, stars);

    progress.scores = progress.scores || {};
    const existingScore = progress.scores[chapterId] || 0;
    progress.scores[chapterId] = Math.max(existingScore, percentage);

    progress.lastUpdated = Date.now();

    const key = getStorageKey(userId, subjectId);
    safeLocalStorage.setItem(key, JSON.stringify(progress));

    return progress;
  } catch (e) {
    console.warn('Failed to save learning path progress:', e);
    return null;
  }
};

/**
 * Calculate star rating from a percentage score
 */
export const calculateStars = (percentage) => {
  if (percentage >= 90) return 3;
  if (percentage >= 70) return 2;
  if (percentage >= 50) return 1;
  return 0;
};

/**
 * Flatten all chapters from all units into a sequential ordered array
 */
export const flattenChapters = (units) => {
  const result = [];
  let globalIndex = 0;

  const sorted = [...units].sort((a, b) =>
    (a.unitName || '').localeCompare(b.unitName || '', undefined, {
      numeric: true,
      sensitivity: 'base',
    }),
  );

  sorted.forEach((unit, uIdx) => {
    (unit.chapters || []).forEach((chapter, cIdx) => {
      result.push({
        chapterId: chapter._id || chapter.chapterId,
        chapterName: chapter.chapterName || `Lesson ${cIdx + 1}`,
        unitName: unit.unitName || `Unit ${uIdx + 1}`,
        unitIndex: uIdx,
        chapterIndex: cIdx,
        globalIndex: globalIndex++,
        questionsCount: chapter.questions?.length || 0,
      });
    });
  });

  return result;
};

/**
 * Determine a chapter's status: 'completed' | 'current' | 'locked'
 */
export const getChapterStatus = (
  progress,
  chapterId,
  allChaptersFlat,
  hasFullTrialAccess = false,
) => {
  const index = allChaptersFlat.findIndex((c) => c.chapterId === chapterId);
  if (index === -1) return hasFullTrialAccess ? 'current' : 'locked';

  const score = progress.scores?.[chapterId];
  if (score >= 70 || progress.completedChapters?.includes(chapterId)) return 'completed';

  // If user has trial/paid access, all stages are unlocked and playable
  if (hasFullTrialAccess) {
    return 'current';
  }

  if (index === 0) {
    return 'current';
  }

  const prevChapter = allChaptersFlat[index - 1];
  const prevScore = progress.scores?.[prevChapter.chapterId] || 0;

  if (prevScore >= 70 || progress.completedChapters?.includes(prevChapter.chapterId)) {
    return 'current';
  }

  return 'locked';
};

export const getStars = (progress, chapterId) => {
  return progress.stars?.[chapterId] || 0;
};

export const getScore = (progress, chapterId) => {
  return progress.scores?.[chapterId] || 0;
};

export const getOverallStats = (progress, allChaptersFlat) => {
  const total = allChaptersFlat.length;
  const completed = progress.completedChapters.length;
  const totalStars = Object.values(progress.stars).reduce((sum, s) => sum + s, 0);
  const maxStars = total * 3;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return { total, completed, totalStars, maxStars, percentage };
};

export const resetProgress = (userId, subjectId) => {
  const key = getStorageKey(userId, subjectId);
  safeLocalStorage.removeItem(key);
};
