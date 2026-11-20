export function frameAt(replay, index) {
  if (!replay.frames.length) throw new Error('replay has no frames');
  const safeIndex = Math.max(0, Math.min(index, replay.frames.length - 1));
  return replay.frames[safeIndex];
}

export function nextIndex(replay, index) {
  return Math.min(index + 1, replay.frames.length - 1);
}
