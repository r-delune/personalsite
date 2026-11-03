/** @typedef {{at: number, artist: string, title: string, label?: string, suggested?: boolean}} Chapter */
/** Validate authored chapters without sorting or promoting detected boundaries.
 * @param {Chapter[]} chapters @param {number} duration
 */
export function validateTracklist(chapters, duration) {
  if (!Number.isFinite(duration) || duration <= 0)
    throw new Error("Tracklist requires a positive duration");
  if (!Array.isArray(chapters)) throw new Error("Tracklist must be an array");
  let previous = -1;
  return chapters
    .filter(
      (chapter) =>
        !chapter.suggested && !/TODO/i.test(
          `${chapter.artist} ${chapter.title} ${chapter.label || ""}`,
        ),
    )
    .map((chapter) => {
      if (
        !Number.isFinite(chapter.at) ||
        chapter.at < 0 ||
        chapter.at >= duration ||
        chapter.at <= previous
      )
        throw new Error(
          "Tracklist times must ascend, be unique and fall below the duration",
        );
      if (
        typeof chapter.artist !== "string" ||
        !chapter.artist.trim() ||
        typeof chapter.title !== "string" ||
        !chapter.title.trim()
      )
        throw new Error("Tracklist entries need artist and title");
      previous = chapter.at;
      return {
        at: chapter.at,
        artist: chapter.artist.trim(),
        title: chapter.title.trim(),
        ...(chapter.label ? { label: chapter.label.trim() } : {}),
      };
    });
}
/** @param {string} text @param {number} duration */
export function parseTracklist(text, duration) {
  /** @type {Chapter[]} */ const chapters = [];
  /** @type {number[]} */ const droppedLines = [];
  const suggestions = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    if(line.startsWith("~")) {
      const proposedLine=line.slice(1).replace(/\s+#\s*suggested\s+[\d.]+\s*$/i,"");
      const rawProposal=/^(\d+:\d{2}(?::\d{2})?)\s+(.+?)\s+[-–—]\s+(.+?)(?:\s+\[([^\]]+)\])?$/.exec(proposedLine);
      if(!rawProposal)throw new Error(`Invalid suggested chapter on line ${index+1}`);
      const proposed=parseTracklist(proposedLine.replace(/TODO/gi,"Unidentified"),duration);
      proposed.chapters=proposed.chapters.map(chapter=>({...chapter,artist:rawProposal[2],title:rawProposal[3],...(rawProposal[4]?{label:rawProposal[4]}:{})}));
      const confidence=Number(/#\s*suggested\s+([\d.]+)\s*$/i.exec(line)?.[1] ?? .5);
      if(!Number.isFinite(confidence)||confidence<0||confidence>1)throw new Error(`Invalid suggested confidence on line ${index+1}`);
      suggestions.push(...proposed.chapters.map(chapter=>({...chapter,confidence,suggested:true})));
      droppedLines.push(index+1);return;
    }
    if (/TODO/i.test(line)) {
      droppedLines.push(index + 1);
      return;
    }
    const match =
      /^(\d+:\d{2}(?::\d{2})?)\s+(.+?)\s+[-–—]\s+(.+?)(?:\s+\[([^\]]+)\])?$/.exec(
        line.replace(/\s+#\s*suggested\s+[\d.]+\s*$/i,""),
      );
    if (!match) throw new Error(`Invalid tracklist line ${index + 1}`);
    const parts = match[1].split(":").map(Number);
    if (parts.slice(1).some((n) => n >= 60))
      throw new Error(`Invalid timestamp on line ${index + 1}`);
    const at = parts.reduce((sum, part) => sum * 60 + part, 0);
    chapters.push({
      at,
      artist: match[2],
      title: match[3],
      ...(match[4] ? { label: match[4] } : {}),
    });
  });
  return { chapters: validateTracklist(chapters, duration), droppedLines, suggestions };
}
/** @param {readonly Chapter[]} chapters @param {number} position */
export function chapterAt(chapters, position) {
  let current = null;
  for (const chapter of chapters) {
    if (chapter.at > position) break;
    current = chapter;
  }
  return current;
}

/** Track-count evidence includes unidentified but genuinely timed Mixcloud rows. */
export function tracklistRows(text) {
  return text.split(/\r?\n/).flatMap((raw,index)=>{
    const line=raw.trim();if(!line||line.startsWith('#'))return [];
    const match=/^(~?\d+:\d{2}(?::\d{2})?|TODO)\s+(.+?)\s+[-–—]\s+(.+?)(?:\s+#\s*suggested\s+[\d.]+)?$/.exec(line);
    if(!match)throw new Error(`Invalid tracklist line ${index+1}`);
    const label=match[3].replace(/\s+\[[^\]]+\]$/,'');
    return [{line:index,artist:match[2],title:label,label:/\s+\[([^\]]+)\]$/.exec(match[3])?.[1],confirmed:!match[1].startsWith('~')&&match[1]!=='TODO',
      named:!/TODO|unidentified/i.test(match[2]+' '+label),
      at:match[1]==='TODO'?null:match[1].replace('~','').split(':').reduce((n,v)=>n*60+Number(v),0)}];
  });
}
/** Preserve every authored line; replace only unknown/proposed times with marked suggestions. */
export function suggestTracklist(text,cues) {
  const lines=text.split(/\r?\n/),rows=tracklistRows(text),times=[{at:0,confidence:1},...cues];
  rows.forEach((row,i)=>{
    if(row.confirmed||!times[i])return;
    const {at,confidence}=times[i],s=Math.round(at),h=Math.floor(s/3600),m=Math.floor(s/60)%60;
    const clock=h?`${h}:${String(m).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
    lines[row.line]=`~${clock} ${row.artist} - ${row.title}${row.label?` [${row.label}]`:""}  # suggested ${confidence.toFixed(2)}`;
  });return lines.join('\n');
}
