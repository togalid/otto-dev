/** @param {string} course */
export function readWebTutorialProgress(course) {
  const entry = window.history.state?.ottoTutorial
  return entry?.course === course ? entry.progress : undefined
}

/** @param {string} course @param {unknown} progress */
export function saveWebTutorialProgress(course, progress) {
  const state = window.history.state
  if (state?.ottoTutorial?.course !== course) return
  try {
    window.history.replaceState({...state, ottoTutorial:{course, progress:JSON.parse(JSON.stringify(progress))}}, '')
  } catch { /* Continuing the lesson does not require browser history storage. */ }
}
