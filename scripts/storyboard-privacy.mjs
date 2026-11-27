/** Allow-listed runtime sections must never carry private card descriptions. */
export function stripStoryboardNotes(input) {
  const story=structuredClone(input);
  for(const section of story.sections||[])for(const key of ['note','label','source'])delete section[key];
  for(const key of ['shotCards','visualNotes','notes','note'])delete story[key];
  return story;
}
