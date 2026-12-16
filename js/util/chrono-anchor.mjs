export const DAY = 86400000;
export const STORAGE_KEY = 'final.chrono-anchor.v2';
export const ITEMS = [
   { id: 'milk', name: 'Milk', position: [-.85, 1.15, -1.8], days: 7, mode: 'expiry' },
   { id: 'filter', name: 'Water filter', position: [-.28, 1.15, -1.8], days: 30, mode: 'usage' },
   { id: 'toothbrush', name: 'Toothbrush', position: [.3, 1.15, -1.8], days: 90, mode: 'usage' },
   { id: 'plant', name: 'Plant', position: [.87, 1.15, -1.8], days: 5, mode: 'expiry' },
];
export function seedTags(now = Date.now()) {
   return ITEMS.map(i => ({ ...i, position: i.position.slice(), started: now }));
}
export function validateTags(raw) {
   if (!Array.isArray(raw)) return null;
   if(raw.length>100 || new Set(raw.map(t=>t?.id)).size!==raw.length)return null;
   const tags = raw.map(t => {
      const item=ITEMS.find(i=>i.id===t?.id);
      return t && typeof t.id==='string' && t.id.length>0 && typeof (t.name || item?.name)==='string'
         && (!t.kind || typeof t.kind==='string')
         && Number.isFinite(t.started) && Number.isFinite(t.days) && t.days > 0 && t.days <= 3650
         && ['expiry','usage'].includes(t.mode) && Array.isArray(t.position) && t.position.length === 3
         && t.position.every(v => Number.isFinite(v) && Math.abs(v) < 20)
         ? {id:t.id,name:(t.name || item?.name).slice(0,40),...(t.kind?{kind:t.kind}:{}),started:t.started,days:t.days,mode:t.mode,position:t.position.slice()} : null;
   });
   return tags.every(Boolean) ? tags : null;
}
export function tagState(tag, now) {
   const age = Math.max(0, (now - tag.started) / DAY), left = tag.days - age;
   const urgency = left <= 0 ? 'overdue' : left <= Math.max(1, tag.days * .25) ? 'soon' : 'fresh';
   return { age, left, urgency, color: urgency === 'overdue' ? [1,.25,.22] : urgency === 'soon' ? [1,.68,.18] : [.28,.88,.67],
      text: `${tag.mode === 'usage' ? `${Math.floor(age)}d used / ` : ''}${left <= 0 ? `${Math.floor(-left)}d overdue` : `${Math.ceil(left)}d left`}` };
}
// Deliberately bounded grammar: ambiguous phrases never silently create a reminder.
export function parseReminder(text, fallback = 'milk') {
   text = text.toLowerCase().trim();
   const aliases = {milk:/milk|牛奶/,filter:/filter|滤芯/,toothbrush:/toothbrush|牙刷/,plant:/plant|植物|浇水/};
   const alias = Object.keys(aliases).find(id => aliases[id].test(text));
   const id = alias || (typeof fallback==='object' ? fallback.id : fallback);
   const item = ITEMS.find(i => i.id === id) || (typeof fallback==='object' ? fallback : null);
   const match = text.match(/(\d+(?:\.\d+)?)\s*(days?|天|weeks?|周|months?|个月)/);
   const opened = /opened|started|启用|打开/.test(text);
   if (!item || (!match && !opened)) throw new Error('请说 “Milk expires in 7 days” 或 “Toothbrush opened today”。');
   const days = match ? Number(match[1]) * (/week|周/.test(match[2]) ? 7 : /month|个月/.test(match[2]) ? 30 : 1) : item.days;
   if (!(days > 0 && days <= 3650)) throw new Error('时间范围为 1–3650 天。');
   const result={id,days,mode:opened || /replace|更换|使用/.test(text)?'usage':'expiry'};
   if(!alias && typeof fallback==='object'){
      const name=text.split(/expires?|opened|started|replace|[,，]|\d|到期|过期|启用|打开|更换/)[0].trim();
      result.name=(name || fallback.name || 'Item').slice(0,40);
   }
   return result;
}
