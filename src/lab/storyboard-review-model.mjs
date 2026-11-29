export const ROLE_BADGES=['break','drop','build','beauty','peak','fadeout','shift'];
export function chooseReviewTrack(tracks,requested,remembered){
 const eligible=t=>!t.short&&!t.missing&&t.sections?.length>0;
 return [requested,remembered].map(id=>tracks.find(t=>t.id===id&&eligible(t))).find(Boolean)?.id??tracks.find(t=>eligible(t)&&t.locators?.length)?.id??tracks.find(eligible)?.id??null;
}
export function reviewSectionAt(sections,time){return Math.max(0,sections.findLastIndex(s=>s.start<=time));}
export function sectionBadges(major={},resolved={}){
 return ROLE_BADGES.filter(word=>major[word]||word==='peak'&&resolved.role==='peak'||word==='beauty'&&resolved.role==='beauty'||word==='break'&&resolved.role==='break'||word==='drop'&&resolved.drop||word==='fadeout'&&resolved.role==='coda');
}
