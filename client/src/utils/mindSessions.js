export const mindTypes = ["familyFamiliarity", "music", "memoryLane", "kitchen", "objects", "routineRecall"];

export function reportTypes() {
  return mindTypes;
}

export function mindSessions(games, engagements) {
  const quizzes = games.filter(item => mindTypes.includes(item.gameType))
    .map(item => ({ ...item, id: item._id, scored: true }));
  const visits = engagements.filter(item => ["rememberTogether", "music", "memoryLane"].includes(item.mode))
    .map(item => ({
      ...item, gameType: item.mode === "rememberTogether" ? "familyFamiliarity" : item.mode,
      id: item._id, scored: false, completed: true,
    }));
  const recall = engagements.filter(item=>["kitchen","objects","routineRecall"].includes(item.gameType))
    .map(item=>({...item,id:item._id,scored:Number.isFinite(item.accuracy),score:item.accuracy,hintsUsed:item.hints}));
  return [...quizzes, ...visits, ...recall].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function outcome(item) {
  if (item.totalQuestions > 0 && item.skippedQuestions >= item.totalQuestions) return 2;
  return item.completed ? 0 : 1;
}

export function elapsed(items) {
  const seconds = items.reduce((sum,item) => sum + (item.durationSeconds || 0),0);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2,"0");
}

export function average(items) {
  const scored = items.filter(item => item.scored && !outcome(item) && Number.isFinite(item.accuracy));
  return scored.length ? Math.round(scored.reduce((sum,item) => sum + item.accuracy,0) / scored.length) + "%" : "—";
}
