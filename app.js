/* Ruby House – Inter House Sports Meet 2027 manager
   Works in two modes:
   - DEMO: no backend, data kept in this browser only (localStorage)
   - LIVE: Supabase backend (free) with role logins; see supabase-setup.sql */
{
'use strict';
const CFG = window.RUBY_CONFIG || {};
const LIVE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase && window.supabase.createClient);
const sb = LIVE ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey) : null;
const IN_FRAME = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (id, cls = 'ico') => `<svg class="${cls}"><use href="#i-${id}"/></svg>`;
const nowIso = () => new Date().toISOString();
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function toast(msg, ms = 2600) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
function fmtDate(iso) { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return ''; return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); }
function dobShow(dob) { if (!dob) return ''; const [y, m, d] = dob.split('-'); return `${d}/${m}/${y}`; }

/* ---------------- sports data (from the meet documents) ---------------- */
const EV = {
  T1: { ta: '60மீ', en: '60m', k: 'track' }, T9: { ta: '80மீ', en: '80m', k: 'track' }, T2: { ta: '100மீ', en: '100m', k: 'track' },
  T3: { ta: '200மீ', en: '200m', k: 'track' }, T4: { ta: '400மீ', en: '400m', k: 'track' }, T5: { ta: '800மீ', en: '800m', k: 'track' },
  T6: { ta: '1500மீ', en: '1500m', k: 'track' }, T7: { ta: '3000மீ', en: '3000m', k: 'track' }, T8: { ta: '5000மீ', en: '5000m', k: 'track' },
  F1: { ta: 'நீளம் பாய்தல்', en: 'Long Jump', k: 'field' }, F2: { ta: 'உயரம் பாய்தல்', en: 'High Jump', k: 'field' },
  F3: { ta: 'முப்பாய்ச்சல்', en: 'Triple Jump', k: 'field' }, F4: { ta: 'பரிதிவட்டம் எறிதல்', en: 'Discus', k: 'field' },
  F5: { ta: 'ஈட்டி எறிதல்', en: 'Javelin', k: 'field' }, F6: { ta: 'குண்டு போடுதல்', en: 'Shot Put', k: 'field' },
  R0: { ta: 'அஞ்சலோட்டம் 4×50மீ', en: '4×50m Relay', k: 'relay' }, R1: { ta: 'அஞ்சலோட்டம் 4×100மீ', en: '4×100m Relay', k: 'relay' },
  R3: { ta: 'அஞ்சலோட்டம் 4×200மீ', en: '4×200m Relay', k: 'relay' }, R2: { ta: 'அஞ்சலோட்டம் 4×400மீ', en: '4×400m Relay', k: 'relay' },
  R4: { ta: '', en: 'Medley Relay (100-200-400-100m)', k: 'relay' },
  R5: { ta: '', en: 'Medley Relay (100-100-400-100)', k: 'relay' },
  RR: { ta: 'வீதி ஓட்டம் 8 KM', en: '8 KM Road Race', k: 'road' }
};
Object.values(EV).forEach(v => { v.ta = v.en; });
const EV_ORDER = ['T1', 'T9', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'R0', 'R1', 'R3', 'R2', 'R4', 'R5', 'RR'];
const AGES = ['U12', 'U14', 'U16', 'U18', 'U20'];
const GEN = { B: 'ஆண்கள் (Boys)', G: 'பெண்கள் (Girls)' };
const GEN_S = { B: 'Boys', G: 'Girls' };
const DEF_MATRIX = {
  'U12|B': ['T1', 'T2', 'F2', 'F1', 'R0'], 'U12|G': ['T1', 'T2', 'F2', 'F1', 'R0'],
  'U14|B': ['T1', 'T2', 'F2', 'F1', 'F6', 'R1'], 'U14|G': ['T1', 'T2', 'F2', 'F1', 'F6', 'R1'],
  'U16|B': ['T2', 'T3', 'T4', 'T5', 'R1', 'R2', 'F1', 'F2', 'F6', 'F4', 'F5', 'RR'],
  'U16|G': ['T1', 'T9', 'T2', 'T3', 'T4', 'T5', 'R1', 'R2', 'F1', 'F6', 'F4', 'F5'],
  'U18|B': ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'R1', 'R2', 'R4', 'F1', 'F3', 'F2', 'F6', 'F4', 'F5', 'RR'],
  'U18|G': ['T2', 'T3', 'T4', 'T5', 'R1', 'R2', 'R4', 'F1', 'F6', 'F4', 'F5'],
  'U20|B': ['T2', 'T3', 'T4', 'T5', 'T6', 'T8', 'R1', 'R2', 'R4', 'F1', 'F2', 'F3', 'F6', 'F4', 'F5', 'RR'],
  'U20|G': ['T1', 'T9', 'T2', 'T3', 'T4', 'R1', 'R2', 'R4', 'F1', 'F6', 'F4', 'F5']
};
const GAMES = {
  G1: { ta: 'கிரிக்கெட்', en: 'Cricket', c: '#1d7a46' }, G2: { ta: 'உதைபந்தாட்டம்', en: 'Football', c: '#0f6e8c' },
  G3: { ta: 'எல்லே', en: 'Elle', c: '#b4531a' }, G4: { ta: 'வலைப்பந்தாட்டம்', en: 'Netball', c: '#a0185a' },
  G5: { ta: 'கரம்', en: 'Carrom', c: '#6a3d9a' }, G6: { ta: 'பூப்பந்தாட்டம்', en: 'Badminton', c: '#0e8a7b' },
  G7: { ta: 'கபடி', en: 'Kabaddi', c: '#8c2d19' }, G8: { ta: 'கரப்பந்தாட்டம்', en: 'Volleyball', c: '#2f4fb3' }
};
Object.values(GAMES).forEach(g => { g.ta = g.en; });
const DUTIES = {
  D1: 'March Past', D2: 'Decoration', D3: 'Cheering', D4: 'First Aid', D5: 'Media',
  D6: 'Food & Refreshments', D7: 'Equipment', D8: 'Results & Records', D9: 'Discipline'
};
const AGE_BY_YEAR = { 2016: 'U12', 2017: 'U12', 2014: 'U14', 2015: 'U14', 2012: 'U16', 2013: 'U16', 2010: 'U18', 2011: 'U18', 2008: 'U20', 2009: 'U20' };
const DEF = {
  meet: { title: 'Inter House Sports Meet 2027', date: '', venue: 'School Premises' },
  points: { ind: [5, 3, 2, 1], relay: [10, 6, 4, 2], game: [10, 6, 4, 2] },
  maxInd: 3,
  squad: { G1: 12, G2: 12, G3: 12, G4: 10, G5: 4, G6: 7, G7: 10, G8: 10 },
  gameAges: {
    G1: { B: ['U14', 'U16', 'U18', 'U20'], G: [] },              // Cricket
    G2: { B: ['U12', 'U14', 'U16', 'U18', 'U20'], G: [] },       // Football
    G3: { B: ['U20'], G: [] },                                    // Elle
    G4: { B: [], G: ['U16', 'U18', 'U20'] },                      // Netball
    G5: { B: ['U14', 'U16', 'U18', 'U20'], G: ['U14', 'U16', 'U18', 'U20'] }, // Carrom
    G6: { B: ['U14', 'U16', 'U18', 'U20'], G: ['U14', 'U16', 'U18', 'U20'] }, // Badminton
    G7: { B: ['U14', 'U16', 'U18', 'U20'], G: [] },              // Kabaddi
    G8: { B: ['U16', 'U18', 'U20'], G: ['U16', 'U18', 'U20'] }    // Volleyball
  },
  matrix: DEF_MATRIX, rrGirls: false, minSel: 4, maxSel: 8, publishNumbers: false, startNo: 101,
  march: { lead: '', rows: [Array(8).fill(''), Array(8).fill(''), Array(8).fill('')] }
};
const ROLE_TA = { admin: 'Admin', teacher: 'Teacher', leader: 'A/L Senior Leader' };

/* ---------------- state ---------------- */
const S = {
  role: null, email: '',
  db: { students: {}, priv: {}, interests: {}, trials: {}, entries: {}, squads: {}, results: {}, news: {}, settings: {}, log: [] },
  me: null, // portal data for an index number
  board: null, // public news/results
  sel: { ag: 'U14', g: 'B', ev: null, q: '' }, team: { game: 'G2', g: 'B', ag: 'U14' }, stu: { q: '', grade: '', g: '', ag: '', only: '' },
  res: { tab: 'rec', ag: 'U14', g: 'B', ev: '' }
};
const set = k => (S.db.settings[k] !== undefined ? S.db.settings[k] : DEF[k]);
const isStaff = () => !!S.role;
const can = what => {
  const r = S.role;
  if (!r) return false;
  if (r === 'admin') return true;
  const T = { teacher: ['students', 'private', 'select', 'teams', 'march', 'numbers', 'results', 'official', 'news', 'contacts'], leader: ['select', 'teams', 'march', 'results'] };
  return (T[r] || []).includes(what);
};

/* ---------------- age group ---------------- */
function ageOf(s) {
  if (!s) return { ag: '', est: false };
  let y = s.dob ? +s.dob.slice(0, 4) : 0, est = false, bad = false;
  if (y && (y > 2021 || y < 2000)) { bad = true; y = 0; }
  if (!y) { y = 2021 - (+s.grade || 0); est = true; }
  let ag = AGE_BY_YEAR[y];
  if (!ag) ag = y > 2017 ? 'YOUNG' : 'OVER';
  return { ag, est, bad };
}
const agLabel = a => a === 'YOUNG' ? '12-க்கு கீழ் (Too young)' : a === 'OVER' ? 'வயது அதிகம் (Over age)' : a;
const evKey = (ag, g, c) => `${ag}|${g}|${c}`;
const evParse = k => { const [ag, g, c] = String(k).split('|'); return { ag, g, c }; };
function evName(c) { const e = EV[c] || GAMES[c]; return e ? `${e.ta}` : c; }
function evFull(k) { const { ag, g, c } = evParse(k); if (ag === 'G') { const [gg, a2, gc] = [g, c, String(k).split('|')[3]]; return `${GAMES[gc]?.ta || gc} · ${a2 === 'OPEN' ? 'Open' : a2} ${GEN_S[gg]}`; } return `${evName(c)} · ${ag} ${GEN_S[g]}`; }
function matrix() { return set('matrix') || DEF_MATRIX; }
function eventsFor(ag, g) {
  let list = (matrix()[`${ag}|${g}`] || []).slice();
  if (g === 'G' && set('rrGirls') && ['U16', 'U18', 'U20'].includes(ag) && !list.includes('RR')) list.push('RR');
  if (g === 'G' && !set('rrGirls')) list = list.filter(c => c !== 'RR');
  return EV_ORDER.filter(c => list.includes(c));
}
const isRelay = c => EV[c]?.k === 'relay';
const slotsFor = c => isRelay(c) ? ['L1', 'L2', 'L3', 'L4', 'R1', 'R2'] : Array.from({ length: Math.max(1, +set('maxSel') || 8) }, (_, i) => 'S' + (i + 1));
const slotEn = sl => /^S\d+$/.test(sl) ? 'Selected' : ({ E1: 'Entrant 1', E2: 'Entrant 2', R: 'Reserve', L1: 'Runner 1', L2: 'Runner 2', L3: 'Runner 3', L4: 'Runner 4', R1: 'Reserve 1', R2: 'Reserve 2' }[sl] || sl);
const SLOT_TA = { S1: 'தெரிவு 1', S2: 'தெரிவு 2', S3: 'தெரிவு 3', S4: 'தெரிவு 4', S5: 'தெரிவு 5', S6: 'தெரிவு 6', S7: 'தெரிவு 7', S8: 'தெரிவு 8', S9: 'தெரிவு 9', S10: 'தெரிவு 10', E1: 'Entrant 1', E2: 'Entrant 2', R: 'Reserve', L1: 'Runner 1', L2: 'Runner 2', L3: 'Runner 3', L4: 'Runner 4', R1: 'Reserve 1', R2: 'Reserve 2', E3: 'Runner 3', E4: 'Runner 4', E5: 'Runner 5', E6: 'Runner 6' };
const gameAgesOf = (k, g) => ((set('gameAges') || DEF.gameAges)[k] || {})[g] || [];
const gamesFor = (g, ag) => Object.keys(GAMES).filter(k => ag ? gameAgesOf(k, g).includes(ag) : gameAgesOf(k, g).length);

/* ---------------- student search: name words, Index No, class (9E), competitor no ---------------- */
const normTxt = x => String(x || '').toLowerCase().replace(/[.\-_,]+/g, ' ').replace(/\s+/g, ' ').trim();
function matchStu(s, q) {
  q = normTxt(q); if (!q) return true;
  if (/^\d+$/.test(q)) return s.index_no.startsWith(q) || s.index_no.includes(q) || (s.comp_no || '') === q;
  const cls = normTxt(s.cls).replace(/\s/g, ''), qc = q.replace(/\s/g, '');
  if (cls === qc || (qc.length >= 2 && /^\d/.test(qc) && cls.startsWith(qc))) return true;
  const nm = normTxt(s.name), nmc = nm.replace(/\s/g, '');
  return q.split(' ').every(w => nm.includes(w) || nmc.includes(w));
}
const SEARCH_PH = 'பெயர் / சுட்டெண் / வகுப்பு (உ-ம் 9E)';

/* ---------------- data access (shared by both modes) ---------------- */
const stu = ix => S.db.students[ix];
const entriesOf = ix => Object.values(S.db.entries).filter(e => e.index_no === ix);
const squadsOf = ix => Object.values(S.db.squads).filter(e => e.index_no === ix);
function indivCount(ix) { return entriesOf(ix).filter(e => { const { c } = evParse(e.ev); return EV[c] && ['track', 'field'].includes(EV[c].k); }).length; }
function interestOf(ix) { return S.db.interests[ix]; }
function phoneOf(ix) { return S.db.priv[ix]?.whatsapp || S.db.interests[ix]?.whatsapp || ''; }
function athletes() {
  const set1 = new Set([...Object.values(S.db.entries).map(e => e.index_no), ...Object.values(S.db.squads).map(e => e.index_no)]);
  const m = set('march'); [m.lead, ...m.rows.flat()].forEach(x => x && set1.add(x));
  return [...set1].map(stu).filter(Boolean);
}

/* ---------------- storage: demo ---------------- */
const DKEY = 'ruby_house_2027_v1';
function demoSeed() {
  const db = { students: {}, priv: {}, interests: {}, trials: {}, entries: {}, squads: {}, results: {}, news: {}, schedule: {}, sponsors: {}, settings: {}, log: [] };
  (window.DEMO_ROSTER || []).forEach(r => { db.students[r.index_no] = { index_no: r.index_no, name: r.name, cls: r.cls, grade: r.grade, gender: r.gender, dob: r.dob || null, comp_no: '' }; });
  const id = 'n1';
  db.news[id] = { id, title: 'Ruby House app தொடங்கியது!', body: 'உங்கள் சுட்டெண்ணை இட்டு, விருப்பப் படிவத்தை நிரப்புங்கள். தெரிவுப் போட்டி நேரங்கள் இங்கே அறிவிக்கப்படும்.', at: nowIso(), pinned: true };
  db.sponsors = demoSponsors();
  return db;
}
function demoLoad() {
  try {
    const d = JSON.parse(localStorage.getItem(DKEY));
    if (d && d.students) {
      const byEv = {}; Object.values(d.entries || {}).forEach(e => { const c = evParse(e.ev).c; if (EV[c] && !isRelay(c) && !/^S\d+$/.test(e.slot)) (byEv[e.ev] = byEv[e.ev] || []).push(e); });
      Object.entries(byEv).forEach(([k, l]) => { l.forEach(e => delete d.entries[e.id]); let n = Object.values(d.entries).filter(e => e.ev === k).length; l.forEach(e => { n++; const id = k + '#S' + n; d.entries[id] = { ...e, id, slot: 'S' + n }; }); });
      d.schedule = d.schedule || {}; if (!d.sponsors) d.sponsors = demoSponsors();
      Object.values(d.squads || {}).forEach(q => { if (q.age === 'OPEN') { const st = d.students[q.index_no]; const ag = st ? ageOf(st).ag : 'U14'; delete d.squads[q.id]; const id = `${q.game}|${q.gender}|${ag}#${q.index_no}`; d.squads[id] = { ...q, id, age: ag }; } });
      return d;
    }
  } catch (e) { }
  return demoSeed();
}
function demoSave() { try { localStorage.setItem(DKEY, JSON.stringify(S.db)); } catch (e) { toast('இந்த browser-இல் save செய்ய முடியவில்லை'); } }

/* ---------------- storage: live (Supabase) ---------------- */
const TBL = { sponsors: ['sponsors', 'id'], schedule: ['schedule', 'id'], students: ['students', 'index_no'], priv: ['student_private', 'index_no'], interests: ['interests', 'index_no'], trials: ['trials', 'id'], entries: ['entries', 'id'], squads: ['squads', 'id'], results: ['results', 'id'], news: ['news', 'id'], settings: ['settings', 'key'] };
async function fetchAll(t) {
  let out = [], from = 0; const step = 1000;
  for (; ;) { const { data, error } = await sb.from(t).select('*').range(from, from + step - 1); if (error) throw error; out = out.concat(data || []); if (!data || data.length < step) break; from += step; }
  return out;
}
async function liveLoad() {
  S.loadErr = '';
  try { return await liveLoad0(); } catch (e) { S.loadErr = e.message || String(e); throw e; }
}
async function liveLoad0() {
  const db = { students: {}, priv: {}, interests: {}, trials: {}, entries: {}, squads: {}, results: {}, news: {}, schedule: {}, sponsors: {}, settings: {}, log: [] };
  for (const k of ['students', 'trials', 'entries', 'squads', 'results', 'news', 'schedule', 'settings']) {
    const [t, pk] = TBL[k]; const rows = await fetchAll(t);
    rows.forEach(r => { if (k === 'settings') db.settings[r.key] = r.value; else db[k][r[pk]] = r; });
  }
  if (can('private')) {
    (await fetchAll('student_private')).forEach(r => db.priv[r.index_no] = r);
    (await fetchAll('interests')).forEach(r => db.interests[r.index_no] = r);
    if (S.role === 'admin') { (await fetchAll('sponsors')).forEach(r => db.sponsors[r.id] = r); }
    if (S.role === 'admin') { const { data } = await sb.from('activity_log').select('*').order('at', { ascending: false }).limit(150); db.log = data || []; }
  } else {
    const { data } = await sb.rpc('interest_flags'); (data || []).forEach(r => db.interests[r.index_no] = r);
  }
  S.db = db;
}
async function put(k, row) {
  if (LIVE) { const [t] = TBL[k]; const { error } = await sb.from(t).upsert(k === 'settings' ? { key: row.key, value: row.value } : row); if (error) { toast('Save பிழை: ' + error.message, 4000); throw error; } }
  if (k === 'settings') S.db.settings[row.key] = row.value; else S.db[k][row[TBL[k][1]]] = row;
  if (!LIVE) { logDemo(`${k} save ${row[TBL[k][1]]}`); demoSave(); }
}
async function del(k, id) {
  if (LIVE) { const [t, pk] = TBL[k]; const { error } = await sb.from(t).delete().eq(pk, id); if (error) { toast('Delete பிழை: ' + error.message, 4000); throw error; } }
  delete S.db[k][id];
  if (!LIVE) { logDemo(`${k} delete ${id}`); demoSave(); }
}
const putSetting = (key, value) => put('settings', { key, value });
function logDemo(what) { S.db.log.unshift({ at: nowIso(), who: S.role || 'student', what }); S.db.log = S.db.log.slice(0, 300); }

/* ---------------- portal (index number) ---------------- */
function portalFromDb(ix) {
  const s = stu(ix); if (!s) return null;
  const pub = set('publishNumbers');
  return {
    student: { index_no: s.index_no, name: s.name, cls: s.cls, grade: s.grade, gender: s.gender, dob: s.dob },
    comp_no: pub ? (s.comp_no || '') : '', entries: entriesOf(ix).map(e => ({ ev: e.ev, slot: e.slot })),
    squads: squadsOf(ix).map(q => ({ game: q.game, gender: q.gender, age: q.age, role: q.role })), march: set('march'), has_interest: !!S.db.interests[ix],
    interest: S.db.interests[ix] || null, has_consent: !!S.db.priv[ix]?.consent_online, consent: S.db.priv[ix] || null
  };
}
async function loadPortal(ix) {
  ix = String(ix || '').trim();
  if (!ix) return null;
  if (LIVE) { const { data, error } = await sb.rpc('portal', { p_index: ix }); if (error) { toast(error.message); return null; } return data; }
  return portalFromDb(ix);
}
async function loadBoard() { await loadBoard0(); spRemember(); }
async function loadBoard0() {
  if (LIVE) { const { data } = await sb.rpc('public_board'); S.board = data || { news: [], results: [], settings: {} }; if (S.board.settings) Object.entries(S.board.settings).forEach(([k, v]) => { if (!isStaff()) S.db.settings[k] = v; }); return; }
  S.board = { news: Object.values(S.db.news), results: Object.values(S.db.results).filter(r => r.source === 'official'), schedule: Object.values(S.db.schedule || {}), sponsors: Object.values(S.db.sponsors || {}).filter(spLive) };
}
async function submitConsent(ix, data) {
  if (LIVE) { const { error } = await sb.rpc('submit_consent', { p_index: ix, p_data: data }); if (error) throw error; return; }
  const old = S.db.priv[ix] || {};
  S.db.priv[ix] = { ...old, index_no: ix, parent_name: data.parent_name, relation: data.relation, whatsapp: data.whatsapp, emergency: data.emergency, medical: [...(data.conditions || []), data.medical].filter(Boolean).join(', '), medicine: data.medicine, consent_online: true, consent_name: data.sign_name, consent_at: nowIso() };
  logDemo(`consent form ${ix}`); demoSave();
}
async function submitInterest(ix, data) {
  if (LIVE) { const { error } = await sb.rpc('submit_interest', { p_index: ix, p_data: data }); if (error) throw error; return; }
  S.db.interests[ix] = { index_no: ix, ...data, submitted_at: nowIso() };
  logDemo(`interest form ${ix}`); demoSave();
}

/* ---------------- points ---------------- */
function pointsFor(r) {
  const p = set('points'); const k = String(r.ev);
  let arr = p.ind;
  if (k.startsWith('G|')) arr = p.game; else { const { c } = evParse(k); if (isRelay(c)) arr = p.relay; }
  return +(arr[(+r.place || 0) - 1] || 0);
}
function officialResults() { return (isStaff() ? Object.values(S.db.results) : (S.board?.results || [])).filter(r => r.source === 'official'); }
function totals() {
  const t = { all: 0, by: {} };
  officialResults().forEach(r => { const pt = pointsFor(r); t.all += pt; const k = r.ev.startsWith('G|') ? 'Team Games' : evParse(r.ev).ag + ' ' + GEN_S[evParse(r.ev).g]; t.by[k] = (t.by[k] || 0) + pt; });
  return t;
}

/* ---------------- contacts ---------------- */
function normPhone(p) { let d = String(p || '').replace(/[^\d+]/g, ''); if (/^0\d{9}$/.test(d)) d = '+94' + d.slice(1); else if (/^94\d{9}$/.test(d)) d = '+' + d; else if (/^7\d{8}$/.test(d)) d = '+94' + d; return d; }
function vcf(list, label) {
  const out = list.filter(s => phoneOf(s.index_no)).map(s => ['BEGIN:VCARD', 'VERSION:3.0', `FN:Ruby ${s.name} ${s.cls}`, `N:${s.name};Ruby ${s.cls};;;`, `TEL;TYPE=CELL:${normPhone(phoneOf(s.index_no))}`, `NOTE:Ruby House ${label || ''} · Index ${s.index_no}`, 'END:VCARD'].join('\r\n'));
  if (!out.length) { toast('இந்தப் பட்டியலில் WhatsApp இலக்கம் உள்ள மாணவர்கள் இல்லை'); return; }
  download(`Ruby_${(label || 'contacts').replace(/[^\w]+/g, '_')}.vcf`, out.join('\r\n'), 'text/vcard');
  toast(`${out.length} contacts – phone-இல் திறந்து ஒரே தடவையில் save செய்யலாம்`, 4000);
}
function csv(rows, name) {
  const s = rows.map(r => r.map(v => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n');
  download(name, '﻿' + s, 'text/csv');
}
function download(name, text, type) {
  if (IN_FRAME) { toast('Preview-இல் download வேலை செய்யாது; website-இல் வேலை செய்யும்', 4000); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ---------------- modal ---------------- */
function modal(html, onMount) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); });
  document.body.appendChild(m); onMount && onMount(m.firstElementChild, () => m.remove()); return m;
}
function pickStudent(filterFn, title, onPick) {
  modal(`<h3>${esc(title)}</h3><input id="pq" placeholder="${SEARCH_PH}"><div class="list" id="pl" style="max-height:55vh;overflow:auto;margin-top:8px"></div><div class="row" style="margin-top:10px"><button class="btn line" data-close type="button">மூடு</button><button class="btn ghost" id="pclr" type="button">காலியாக்கு</button></div>`, (b, close) => {
    const draw = () => { const q = $('#pq', b).value.trim().toLowerCase(); const l = Object.values(S.db.students).filter(filterFn).filter(s => matchStu(s, q)).slice(0, 80); $('#pl', b).innerHTML = l.map(s => `<button type="button" class="it" style="width:100%;border:0;background:none;text-align:left" data-ix="${esc(s.index_no)}"><span class="nm">${esc(s.name)}</span><span class="muted small">${esc(s.cls)} · ${esc(s.index_no)}</span></button>`).join('') || '<div class="empty">யாரும் இல்லை</div>'; };
    $('#pq', b).addEventListener('input', draw); draw();
    $('#pl', b).addEventListener('click', e => { const t = e.target.closest('[data-ix]'); if (t) { close(); onPick(t.dataset.ix); } });
    $('#pclr', b).addEventListener('click', () => { close(); onPick(''); });
    setTimeout(() => $('#pq', b).focus(), 50);
  });
}

/* ================= RENDER ================= */
const app = $('#app');
const STAFF_PAGES = [
  ['dash', 'Dashboard', 'home'], ['students', 'Students', 'users'], ['select', 'Selection – தெரிவு', 'stop'], ['teams', 'Team Games', 'G2'], ['march', 'March Past', 'flag'],
  ['numbers', 'Numbers', 'form'], ['results', 'Results & Points', 'medal'], ['schedule', 'Schedule – அட்டவணை', 'cal'], ['formsadmin', 'Forms – படிவங்கள்', 'form'], ['news', 'News', 'news'], ['sponsors', 'Sponsors – அனுசரணை', 'hand'], ['config', 'Settings', 'menu']
];
const pageOk = k => (k === 'config' || k === 'sponsors') ? S.role === 'admin' : k === 'formsadmin' ? can('private') : true;
function route() { return (location.hash || '').replace('#', '') || (isStaff() ? 'dash' : 'home'); }
function go(r) { if (location.hash === '#' + r) render(); else location.hash = r; }
window.addEventListener('hashchange', () => render());

function pendingCount() { let n = 0; AGES.forEach(ag => ['B', 'G'].forEach(g => eventsFor(ag, g).forEach(c => { if (!isFilled(evKey(ag, g, c))) n++; }))); return n; }
function isFilled(k) { const { c } = evParse(k); const es = Object.values(S.db.entries).filter(e => e.ev === k); return isRelay(c) ? es.filter(e => e.slot.startsWith('L')).length >= 4 : es.length >= (+set('minSel') || 4); }

function renderChrome() {
  $('#modeBadge').classList.toggle('hide', LIVE);
  const lb = $('#loginBtn');
  if (isStaff()) { lb.querySelector('span').textContent = 'Logout'; $('#whoChip').className = 'pill'; $('#whoChip').textContent = ROLE_TA[S.role]; }
  else { lb.querySelector('span').textContent = 'Staff Login'; $('#whoChip').className = 'hide'; }
  const nav = $('#staffNav'), bn = $('#botNav');
  if (!isStaff()) { nav.classList.add('hide'); bn.classList.add('hide'); return; }
  nav.classList.remove('hide'); bn.classList.remove('hide');
  {
    const r0 = route(), pc0 = pendingCount();
    const it = (k, t, ic) => `<a href="#${k}" class="${r0 === k ? 'on' : ''}">${ico(ic, '')}<span>${t}</span>${k === 'select' && pc0 ? `<span class="n">${pc0}</span>` : ''}</a>`;
    bn.innerHTML = it('dash', 'Home', 'home') + it('students', 'Students', 'users') + it('select', 'தெரிவு', 'stop') + it('results', 'Results', 'medal') + `<button type="button" id="bnMore" class="${['teams', 'march', 'numbers', 'news', 'config', 'home', 'schedule', 'formsadmin', 'sponsors'].includes(r0) ? 'on' : ''}">${ico('menu', '')}<span>More</span></button>`;
    $('#bnMore').onclick = () => modal(`<h3>Menu</h3><div class="grid g2">${[['home', 'மாணவர் பக்கம்', 'flag'], ...STAFF_PAGES.filter(([k]) => !['dash', 'students', 'select', 'results'].includes(k) && pageOk(k))].map(([k, t, ic]) => `<a class="btn line" style="justify-content:flex-start" href="#${k}">${ico(ic)} ${t}</a>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn line" data-close type="button">மூடு</button></div>`);
  }
  const r = route(); const pc = pendingCount();
  nav.innerHTML = `<a href="#home" class="${r === 'home' ? 'on' : ''}">மாணவர் பக்கம்</a>` + STAFF_PAGES.filter(([k]) => pageOk(k)).map(([k, t]) => `<a href="#${k}" class="${r === k ? 'on' : ''}">${t}${k === 'select' && pc ? ` <span class="n">${pc}</span>` : ''}</a>`).join('');
}

function render() {
  $$('.modal').forEach(m => m.remove());
  renderChrome();
  const r = route();
  if (r === 'forms') S.from = 'forms';
  document.body.classList.toggle('formsmode', !isStaff() && (r === 'forms' || r === 'consent' || (r === 'form' && S.from === 'forms')));
  const staffOnly = STAFF_PAGES.map(x => x[0]);
  if (staffOnly.includes(r) && !isStaff()) { location.hash = 'home'; return; }
  if (staffOnly.includes(r) && !pageOk(r)) { location.hash = 'dash'; return; }
  const fn = { sponsors: pSponsors, forms: pForms, consent: pConsent, schedule: pSchedule, formsadmin: pFormsAdmin, home: pHome, me: pMe, form: pForm, rules: pRules, points: pPoints, dash: pDash, students: pStudents, select: pSelect, teams: pTeams, march: pMarch, numbers: pNumbers, results: pResults, news: pNews, config: pConfig }[r] || pHome;
  clearInterval(S.slT); S.slT = null;
  app.innerHTML = ''; fn();
  spAfterRender();
  window.scrollTo(0, 0);
}

/* ---------- public: home ---------- */
function pHome() {
  S.from = '';
  const news = (S.board?.news || Object.values(S.db.news)).slice().sort((a, b) => (b.pinned - a.pinned) || String(b.at).localeCompare(String(a.at)));
  const t = totals();
  app.innerHTML = installBanner() + `
  <section class="hero">
    <div>
      <h1>Ruby House<span>ரூபி இல்லம் · ஒற்றுமையே எமது பலம்!</span></h1>
            <form class="idbox" id="ixf"><input id="ix" inputmode="numeric" autocomplete="off" placeholder="சுட்டெண்ணை இடவும்" aria-label="சுட்டெண் (Index No)"><button class="btn" type="submit">பார் →</button></form>
    </div>
    <img class="lg" src="logo.png" alt="">
  </section>
  ${spSlider('slider')}
  <div class="tiles">
    <a class="tile t-a" href="#form">${ico('form')}<span>விருப்பப் படிவம்<br><small>Interest form</small></span></a>
    <a class="tile t-b" href="#points">${ico('trophy')}<span>Ruby Points: ${t.all}<br><small>Results</small></span></a>
    <a class="tile t-c" href="#rules">${ico('book')}<span>விதிமுறைகள்<br><small>Rules & Points</small></span></a>
    <a class="tile t-d" href="#me">${ico('flag')}<span>என் போட்டிகள்<br><small>My events</small></span></a>
  </div>
  <section class="card" style="margin-top:16px"><div class="sec-t" style="margin-top:0">${ico('cal')} Selection & Practice அட்டவணை</div>
    ${schUpcoming().slice(0, 8).map(it => schCard(it, false)).join('') || '<div class="empty">வரவிருக்கும் தெரிவுப் போட்டிகள் / பயிற்சிகள் இங்கே அறிவிக்கப்படும்</div>'}
    <div class="row" style="margin-top:8px"><a class="btn sm" href="#forms">${ico('form')} Student Forms – படிவங்கள்</a></div></section>
  <div class="grid g2" style="margin-top:16px">
    <section class="card news"><div class="sec-t" style="margin-top:0">${ico('news')} இல்ல செய்திகள் (News)</div>
      ${news.length ? news.slice(0, 8).map(n => `<div class="n">${n.pinned ? '<div class="pin">📌 முக்கியம்</div>' : ''}<b>${esc(n.title)}</b><div class="muted small">${fmtDate(n.at)}</div><div style="white-space:pre-wrap">${esc(n.body)}</div><a class="btn sm ghost" style="margin-top:6px" href="${esc(waHref(newsText(n)))}" target="_blank" rel="noopener">WhatsApp share</a></div>`).join('') : '<div class="empty">இன்னும் செய்திகள் இல்லை</div>'}
    </section>
    <section class="card"><div class="sec-t" style="margin-top:0">${ico('trophy')} எமது Sports</div>
      <div class="chips">${Object.entries(GAMES).map(([k, g]) => `<span class="chip" style="color:${g.c}">${ico(k)}<span style="color:var(--ink)">${g.ta}</span></span>`).join('')}</div>
      <p class="muted small" style="margin-top:12px">டிசம்பர் விடுமுறை: பயிற்சி & தெரிவுப் போட்டிகள் · ஜனவரி 2027: போட்டிகள் ஆரம்பம் · பெப்ரவரி முதல் வாரம்: இறுதி நிகழ்வு. சரியான திகதிகள் News-இல் அறிவிக்கப்படும்.</p>
    </section>
  </div>`;
  $('#ixf').addEventListener('submit', async e => { e.preventDefault(); await openMe($('#ix').value); });
  bindInstall();
}
async function openMe(ix, next = 'me') {
  ix = String(ix || '').trim();
  if (!/^\d{3,6}$/.test(ix)) { toast('சரியான சுட்டெண்ணை இடவும்'); return; }
  const d = await loadPortal(ix);
  if (!d || !d.student) { toast('இந்தச் சுட்டெண் பட்டியலில் இல்லை. இல்லப் பொறுப்பாசிரியரிடம் தெரிவிக்கவும்.', 4000); return; }
  S.me = d; try { sessionStorage.setItem('ruby_ix', ix); } catch (e) { }
  go(next);
}
function askIndex(next) {
  app.innerHTML = `<div class="card" style="max-width:520px;margin:20px auto"><h2>சுட்டெண் (Index No)</h2><p class="muted">தொடர உங்கள் சுட்டெண்ணை இடவும்.</p><form class="row" id="f2"><input id="ix2" inputmode="numeric" placeholder="சுட்டெண்ணை இடவும்"><button class="btn" type="submit">தொடர்க</button></form></div>`;
  $('#f2').addEventListener('submit', e => { e.preventDefault(); openMe($('#ix2').value, next); });
}

/* ================= SPONSORS ================= */
function spSampleSvg(w, h, bg, t1, t2, t3) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="#22030a"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="${w * .85}" cy="${h * .2}" r="${h * .45}" fill="#ffffff10"/><text x="50%" y="${h * .36}" text-anchor="middle" font-family="Arial" font-weight="700" font-size="${h * .07}" fill="#ffd6dd" letter-spacing="4">${t1}</text><text x="50%" y="${h * .56}" text-anchor="middle" font-family="Arial" font-weight="800" font-size="${h * .15}" fill="#fff">${t2}</text><text x="50%" y="${h * .74}" text-anchor="middle" font-family="Arial" font-size="${h * .065}" fill="#ffffffcc">${t3}</text></svg>`); }
function spSampleLogo(t, c) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120"><rect x="4" y="4" width="232" height="112" rx="18" fill="#fff" stroke="${c}" stroke-width="6"/><text x="120" y="62" text-anchor="middle" font-family="Arial" font-weight="800" font-size="30" fill="${c}">${t}</text><text x="120" y="92" text-anchor="middle" font-family="Arial" font-size="16" fill="#555">SAMPLE</text></svg>`); }
function demoSponsors() {
  return {
    spdemo1: { id: 'spdemo1', name: 'Sample Title Sponsor', tagline: 'இது மாதிரி மட்டும் – Admin மாற்றலாம்', tier: 'title', places: Object.keys(SP_PLACES), targets: [], logo: spSampleLogo('YOUR LOGO', '#9b0f2a'), posters: [spSampleSvg(1280, 720, '#9b0f2a', 'TITLE SPONSOR', 'உங்கள் விளம்பரம்', 'Ruby House App · Sports Meet 2027'), spSampleSvg(1280, 720, '#6d0a1e', 'SAMPLE POSTER', 'Your Poster Here', 'Posters slide every 5 seconds')], link_type: 'none', link: '', approved: true, active: true, ord: 0, views: 0, clicks: 0, notes: 'DEMO sample' },
    spdemo2: { id: 'spdemo2', name: 'Sample Event Sponsor', tagline: '', tier: 'event', places: ['sched', 'me', 'ticker', 'print'], targets: ['100m', 'Football'], logo: spSampleLogo('EVENT', '#5a0a19'), posters: [], link_type: 'none', link: '', approved: true, active: true, ord: 1, views: 0, clicks: 0, notes: 'DEMO sample' }
  };
}

const SP_TIERS = { title: ['Title Sponsor', 'பிரதான அனுசரணையாளர்'], gold: ['Gold Sponsor', 'தங்க அனுசரணை'], silver: ['Silver Sponsor', 'வெள்ளி அனுசரணை'], event: ['Event Sponsor', 'போட்டி அனுசரணை'], kind: ['In-kind Sponsor', 'பொருள் உதவி'] };
const SP_RANK = { title: 0, gold: 1, event: 2, silver: 3, kind: 4 };
const SP_PLACES = { intro: ['Intro screen – "Powered by"', 'App intro screen ("Powered by")'], slider: ['Home poster slider', 'Home page poster slider'], ticker: ['Logo strip (எல்லாப் பக்கமும்)', 'Scrolling logo strip on every page'], me: ['மாணவர் "என் பக்கம்"', 'Student "My page"'], sched: ['Schedule, News & WhatsApp shares', 'Schedule cards, news and WhatsApp shares'], dash: ['Staff Dashboard banner', 'Teachers\' and leaders\' dashboard banner'], print: ['A4 documents (Bibs, sheets)', 'Printed A4 documents (bibs, entry sheets, results)'] };
const SP_DEF_PLACES = { title: Object.keys(SP_PLACES), gold: ['slider', 'ticker', 'sched', 'dash', 'print', 'me'], silver: ['ticker'], event: ['sched', 'me', 'ticker', 'print'], kind: ['ticker'] };
const SP_LINK = { none: 'Link இல்லை', wa: 'WhatsApp', call: 'Phone call', web: 'Website', fb: 'Facebook page', map: 'Google Maps' };
function spLive(x) { const t = today(); return x && x.active !== false && x.approved && (!x.start_date || x.start_date <= t) && (!x.end_date || x.end_date >= t); }
function spAll() { return (S.board?.sponsors || []).filter(spLive).slice().sort((a, b) => (SP_RANK[a.tier] ?? 9) - (SP_RANK[b.tier] ?? 9) || (a.ord || 0) - (b.ord || 0) || String(a.name).localeCompare(String(b.name))); }
const spIn = place => spAll().filter(x => (x.places || []).includes(place));
const spNorm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function spFor(name, place) { const n = spNorm(name); const l = spIn(place); return (n && l.find(x => x.tier === 'event' && (x.targets || []).some(t => spNorm(t) === n))) || l.find(x => x.tier === 'title') || null; }
function spHref(x) {
  const v = String(x.link || '').trim(); if (!v || x.link_type === 'none') return '';
  if (x.link_type === 'wa') { const d = v.replace(/\D/g, '').replace(/^0/, '94'); return 'https://wa.me/' + d; }
  if (x.link_type === 'call') return 'tel:' + v.replace(/[^\d+]/g, '');
  return /^https?:\/\//i.test(v) ? v : 'https://' + v;
}
function spLink(x, inner, cls = '') { const h = spHref(x); return h ? `<a class="${cls}" href="${esc(h)}" target="_blank" rel="noopener sponsored" data-spc="${esc(x.id)}">${inner}</a>` : `<span class="${cls}">${inner}</span>`; }
function spBy(name, place) { const x = spFor(name, place); return x ? `<div class="spby">${spLink(x, `${x.logo ? `<img src="${esc(x.logo)}" alt="">` : ''}<span>Sponsored by <b>${esc(x.name)}</b></span>`)}</div>` : ''; }
function spShare(name) { const x = spFor(name, 'sched'); return x ? `\n🤝 Sponsored by ${x.name}` : ''; }
function spMeBanner() { const x = spIn('me').find(x => x.tier === 'title') || spIn('me')[0]; return x ? `<div class="spme">${spLink(x, `${x.logo ? `<img src="${esc(x.logo)}" alt="">` : ''}<span><small>உங்கள் போட்டிகள் · Proudly supported by</small><b>${esc(x.name)}</b>${x.tagline ? `<small>${esc(x.tagline)}</small>` : ''}</span>`)}</div>` : ''; }
function spSlides(place) { const out = []; spIn(place).forEach(x => { const ps = (x.posters || []).filter(Boolean); if (ps.length) ps.forEach(p => out.push({ x, img: p })); else if (x.logo) out.push({ x, img: '', logo: x.logo }); }); return out; }
function spSlider(place, compact) {
  let sl = spSlides(place);
  if (!sl.length) {
    if (place !== 'slider') return '';
    const c = set('sponsorContact') || '';
    return `<section class="spsl empty${compact ? ' cmp' : ''}"><div class="spad"><div class="small" style="letter-spacing:.12em;text-transform:uppercase;opacity:.8">Sponsorship</div><b>உங்கள் விளம்பரம் இங்கே!</b><span>Ruby House App-இல் உங்கள் வணிகத்தை 548 மாணவர்களுக்கும் பெற்றோருக்கும் காட்டுங்கள்.</span>${c ? `<span class="pill" style="margin-top:6px">${esc(c)}</span>` : ''}</div></section>`;
  }
  return `<section class="spsl${compact ? ' cmp' : ''}" data-sl="${place}"><div class="trk">${sl.map((o, i) => `<button type="button" class="sl" data-spo="${esc(o.x.id)}" data-img="${esc(o.img)}" aria-label="${esc(o.x.name)}">${o.img ? `<span class="bg" style="background-image:url('${esc(o.img)}')"></span><img src="${esc(o.img)}" alt="${esc(o.x.name)}" ${i ? 'loading="lazy"' : ''}>` : `<span class="lgsl"><img src="${esc(o.logo)}" alt=""><b>${esc(o.x.name)}</b>${o.x.tagline ? `<small>${esc(o.x.tagline)}</small>` : ''}</span>`}<span class="cap"><span class="tg">${esc(SP_TIERS[o.x.tier]?.[0] || 'Sponsor')}</span>${esc(o.x.name)}</span></button>`).join('')}</div>${sl.length > 1 ? `<div class="dots">${sl.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</section>`;
}
function spTicker() {
  const l = spIn('ticker').filter(x => x.logo || x.name); if (!l.length) return '';
  let row = l.slice(); while (row.length < 8) row = row.concat(l);
  const item = x => spLink(x, x.logo ? `<img src="${esc(x.logo)}" alt="${esc(x.name)}">` : `<b>${esc(x.name)}</b>`, 'tki');
  return `<section class="sptk" aria-label="Sponsors"><div class="lb">Our Sponsors · எமது அனுசரணையாளர்கள்</div><div class="mq"><div class="rw">${row.map(item).join('')}${row.map(item).join('')}</div></div></section>`;
}
function spFooter() { const l = spIn('print').filter(x => x.logo); if (!l.length) return ''; return `<div class="spf"><span>Sponsored by</span>${l.slice(0, 6).map(x => `<img src="${esc(x.logo)}" alt="${esc(x.name)}">`).join('')}</div>`; }
function spRemember() { try { const t = spIn('intro')[0]; if (t && t.logo) localStorage.setItem('ruby_title', JSON.stringify({ name: t.name, logo: t.logo })); else localStorage.removeItem('ruby_title'); } catch (e) { } }
function spHit(id, kind) {
  if (!id) return;
  if (kind === 'view') { const k = 'ruby_sv_' + id; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { } }
  if (LIVE) { sb.rpc('sponsor_hit', { p_id: id, p_kind: kind }).then(() => { }, () => { }); return; }
  const x = S.db.sponsors?.[id]; if (x) { x[kind === 'click' ? 'clicks' : 'views'] = (x[kind === 'click' ? 'clicks' : 'views'] || 0) + 1; demoSave(); }
}
function spBindSliders() {
  $$('.spsl[data-sl]', app).forEach(box => {
    if (box.dataset.b) return; box.dataset.b = 1;
    const trk = $('.trk', box), dots = $$('.dots i', box), n = trk.children.length;
    const cur = () => Math.round(trk.scrollLeft / Math.max(1, trk.clientWidth));
    trk.addEventListener('scroll', () => { const i = cur(); dots.forEach((d, j) => d.classList.toggle('on', j === i)); }, { passive: true });
    let hold = 0; ['pointerdown', 'touchstart'].forEach(ev => trk.addEventListener(ev, () => hold = Date.now(), { passive: true }));
    if (n > 1) { const t = setInterval(() => { if (!document.body.contains(box)) return clearInterval(t); if (Date.now() - hold < 8000 || document.hidden) return; trk.scrollTo({ left: ((cur() + 1) % n) * trk.clientWidth, behavior: 'smooth' }); }, 5000); S.slTs = (S.slTs || []).concat(t); }
    $$('.sl', box).forEach(b => b.addEventListener('click', () => spOpen(b.dataset.spo, b.dataset.img)));
  });
}
function spOpen(id, img) {
  const x = spAll().find(y => y.id === id); if (!x) return; const h = spHref(x);
  modal(`<div class="spbig">${img ? `<img src="${esc(img)}" alt="${esc(x.name)}">` : x.logo ? `<img src="${esc(x.logo)}" alt="" style="max-height:180px;background:#fff">` : ''}</div>
   <h3 style="margin:10px 0 2px">${esc(x.name)}</h3><div class="small muted">${esc(SP_TIERS[x.tier]?.[0] || '')}${x.tagline ? ' · ' + esc(x.tagline) : ''}</div>
   <div class="row" style="margin-top:12px">${h ? `<a class="btn" href="${esc(h)}" target="_blank" rel="noopener sponsored" data-spc="${esc(x.id)}">${x.link_type === 'wa' ? 'WhatsApp-இல் தொடர்புகொள்' : x.link_type === 'call' ? 'அழைக்கவும்' : x.link_type === 'map' ? 'இடத்தைப் பார்' : 'மேலும் பார்'} →</a>` : ''}<button class="btn line" data-close type="button">மூடு</button></div>`, b => $$('[data-spc]', b).forEach(a => a.addEventListener('click', () => spHit(a.dataset.spc, 'click'))));
}
function spAfterRender() {
  (S.slTs || []).forEach(clearInterval); S.slTs = [];
  if (route() !== 'sponsors') app.insertAdjacentHTML('beforeend', spTicker());
  spBindSliders();
  $$('[data-spc]', app).forEach(a => { if (a.dataset.b) return; a.dataset.b = 1; a.addEventListener('click', () => spHit(a.dataset.spc, 'click')); });
  new Set($$('[data-spo],[data-spc]', app).map(e => e.dataset.spo || e.dataset.spc)).forEach(id => spHit(id, 'view'));
}
// shrink an uploaded picture so phones load it fast
function spShrink(file, max, type) {
  return new Promise((ok, bad) => {
    const fr = new FileReader(); fr.onerror = bad;
    fr.onload = () => { const im = new Image(); im.onerror = () => bad(new Error('படத்தைத் திறக்க முடியவில்லை')); im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const g = c.getContext('2d'); if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(im, 0, 0, c.width, c.height);
      c.toBlob(b => b ? ok(b) : bad(new Error('படம் சுருக்க முடியவில்லை')), type, 0.84);
    }; im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}
async function spUpload(file, id, kind) {
  if (!/^image\//.test(file.type)) throw new Error('படக் file (JPG/PNG) மட்டும்');
  const type = kind === 'logo' ? 'image/png' : 'image/jpeg';
  const blob = await spShrink(file, kind === 'logo' ? 480 : 1280, type);
  if (!LIVE) return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  const path = `${id}/${kind}-${Date.now()}.${type === 'image/png' ? 'png' : 'jpg'}`;
  const { error } = await sb.storage.from('sponsors').upload(path, blob, { contentType: type, cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return sb.storage.from('sponsors').getPublicUrl(path).data.publicUrl;
}
function pSponsors() {
  const all = Object.values(S.db.sponsors || {}).sort((a, b) => (SP_RANK[a.tier] ?? 9) - (SP_RANK[b.tier] ?? 9) || (a.ord || 0) - (b.ord || 0));
  const live = all.filter(spLive);
  const st = x => !x.approved ? '<span class="tag warn">அனுமதி இல்லை</span>' : x.active === false ? '<span class="tag grey">நிறுத்தப்பட்டது</span>' : x.end_date && x.end_date < today() ? '<span class="tag grey">காலம் முடிந்தது</span>' : x.start_date && x.start_date > today() ? '<span class="tag grey">ஆரம்பிக்கவில்லை</span>' : '<span class="tag ok">● காட்டப்படுகிறது</span>';
  app.innerHTML = `<div class="h"><h2>Sponsors – அனுசரணை</h2><button class="btn sm" id="nsp" type="button">+ புதிய Sponsor</button></div>
  <p class="muted small" style="margin-top:-6px">Admin மட்டும். பாடசாலை அனுமதி ✓ இட்டு "Active" ஆக உள்ள sponsors மட்டுமே app-இல் தெரியும்.</p>
  <div class="grid g4"><div class="kpi alt"><span>Sponsors</span><b>${all.length}</b></div><div class="kpi alt"><span>இப்போது காட்டப்படுபவை</span><b>${live.length}</b></div>
   <div class="kpi alt"><span>மொத்தப் பார்வைகள்</span><b>${all.reduce((a, x) => a + (+x.views || 0), 0)}</b><span class="small muted">sessions</span></div><div class="kpi alt"><span>மொத்த clicks</span><b>${all.reduce((a, x) => a + (+x.clicks || 0), 0)}</b></div></div>
  <div class="card" style="margin-top:12px">${all.map(x => `<div class="spr"><div class="lg">${x.logo ? `<img src="${esc(x.logo)}" alt="">` : ico('hand')}</div>
     <div style="flex:1;min-width:0"><div class="nm">${esc(x.name)} ${st(x)}</div><div class="small muted">${esc(SP_TIERS[x.tier]?.[0] || '')}${x.tier === 'event' && (x.targets || []).length ? ' · ' + esc(x.targets.join(', ')) : ''} · ${(x.posters || []).length} posters · ${x.start_date ? esc(fmtDay(x.start_date)) : 'இன்று'} → ${x.end_date ? esc(fmtDay(x.end_date)) : 'முடிவில்லை'}</div>
     <div class="small">👁 ${+x.views || 0} பார்வை · 👆 ${+x.clicks || 0} clicks · ${(x.places || []).length} இடங்கள்</div></div>
     <div class="row"><button type="button" class="btn sm line" data-ed="${esc(x.id)}">திருத்து</button><button type="button" class="btn sm ghost" data-rp="${esc(x.id)}">Report (A4)</button><button type="button" class="btn sm danger" data-rm="${esc(x.id)}">நீக்கு</button></div></div>`).join('') || '<div class="empty">இன்னும் sponsors இல்லை. "+ புதிய Sponsor" இடவும்.</div>'}</div>
  <div class="card" style="margin-top:12px"><div class="sec-t" style="margin-top:0">${ico('hand')} Sponsor இல்லாத போது காட்டப்படும் தொடர்பு</div>
   <p class="small muted" style="margin-top:0">Home slider-இல் "உங்கள் விளம்பரம் இங்கே" அட்டையில் இது தெரியும்.</p>
   <div class="row"><input id="spc" style="flex:1;min-width:200px" placeholder="உ-ம் Sponsorship: House Master – 07X XXX XXXX" value="${esc(set('sponsorContact') || '')}"><button type="button" class="btn sm" id="spcs">Save</button></div></div>
  <div class="card" style="margin-top:12px"><div class="sec-t" style="margin-top:0">விளம்பர விதிமுறைகள்</div><ul class="small" style="margin:0;padding-left:18px">
   <li>அதிபர் / பாடசாலை அனுமதி பெற்ற பின்னரே "அனுமதி ✓" இடவும்.</li><li>Energy drinks, junk food, betting, புகையிலை, மது போன்றவற்றின் விளம்பரங்கள் ஏற்கப்படாது.</li><li>Popup விளம்பரங்கள் இல்லை; slider, logo strip, "Sponsored by" மட்டும்.</li><li>பணம் app மூலம் பெறப்படாது; பற்றுச்சீட்டு (receipt) மூலம் இல்லப் பொறுப்பாசிரியர் பெறுவார்.</li></ul></div>`;
  $('#nsp').addEventListener('click', () => spEdit(null));
  $('#spcs').addEventListener('click', async () => { await put('settings', { key: 'sponsorContact', value: $('#spc').value.trim() }); toast('Save ✓'); });
  $$('[data-ed]', app).forEach(b => b.addEventListener('click', () => spEdit(S.db.sponsors[b.dataset.ed])));
  $$('[data-rp]', app).forEach(b => b.addEventListener('click', () => printDoc('sponsor', [b.dataset.rp])));
  $$('[data-rm]', app).forEach(b => b.addEventListener('click', () => confirmBox(`"${S.db.sponsors[b.dataset.rm].name}" sponsor-ஐ நீக்கவா?`, async () => { await del('sponsors', b.dataset.rm); await loadBoard(); render(); })));
}
function spEdit(x) {
  const id = x?.id || ('sp' + Date.now().toString(36));
  const w = { posters: [], places: [], targets: [], tier: 'gold', link_type: 'wa', active: true, approved: false, ord: 0, views: 0, clicks: 0, ...(x || {}) };
  w.places = (x ? w.places : SP_DEF_PLACES.gold).slice(); w.posters = (w.posters || []).slice(); w.targets = (w.targets || []).slice();
  const names = [...EV_ORDER.map(c => EV[c].en), ...Object.values(GAMES).map(g => g.en)].filter((v, i, a) => a.indexOf(v) === i);
  modal(`<h3>${x ? 'Sponsor-ஐத் திருத்து' : 'புதிய Sponsor'}</h3>
   <label class="f">நிறுவனம் / நபர் பெயர் *</label><input id="sn" value="${esc(w.name || '')}">
   <label class="f">ஒரு வரி விளம்பரம் (Tagline)</label><input id="stg" maxlength="80" value="${esc(w.tagline || '')}" placeholder="உ-ம் Mawanella-வின் சிறந்த sports shop">
   <label class="f">Package</label><select id="stier">${Object.entries(SP_TIERS).map(([k, t]) => `<option value="${k}" ${w.tier === k ? 'selected' : ''}>${t[0]} – ${t[1]}</option>`).join('')}</select>
   <div id="stw" class="${w.tier === 'event' ? '' : 'hide'}"><label class="f">எந்தப் போட்டிகள் / விளையாட்டுகள்?</label><div class="chips" id="stg2">${names.map(n => `<button type="button" class="chip ${w.targets.includes(n) ? 'on' : ''}" data-t="${esc(n)}" style="min-height:34px;padding:3px 10px">${esc(n)}</button>`).join('')}</div></div>
   <label class="f">எங்கெல்லாம் காட்ட வேண்டும்</label><div class="chips" id="spl">${Object.entries(SP_PLACES).map(([k, t]) => `<button type="button" class="chip ${w.places.includes(k) ? 'on' : ''}" data-p="${k}" style="min-height:36px;padding:4px 10px">${esc(t[0])}</button>`).join('')}</div>
   <label class="f">Logo (PNG, வெள்ளை / transparent பின்னணி சிறந்தது)</label><div class="row"><div class="splogo" id="slg">${w.logo ? `<img src="${esc(w.logo)}" alt="">` : '—'}</div><input type="file" id="slf" accept="image/*" style="flex:1"></div>
   <label class="f">Posters / விளம்பரப் படங்கள் (slider-இல் ஓடும்)</label><div class="sppos" id="spp"></div><input type="file" id="spf" accept="image/*" multiple>
   <label class="f">Click செய்தால் திறப்பது</label><div class="grid g2"><select id="slt">${Object.entries(SP_LINK).map(([k, t]) => `<option value="${k}" ${w.link_type === k ? 'selected' : ''}>${t}</option>`).join('')}</select><input id="sli" value="${esc(w.link || '')}" placeholder="இலக்கம் அல்லது link"></div>
   <div class="grid g2"><div><label class="f">ஆரம்பம்</label><input type="date" id="ssd" value="${esc(w.start_date || '')}"></div><div><label class="f">முடிவு</label><input type="date" id="sed" value="${esc(w.end_date || '')}"></div></div>
   <label class="f">வரிசை (சிறிய எண் முதலில்)</label><input id="sor" type="number" value="${+w.ord || 0}" style="max-width:120px">
   <label class="f">Admin குறிப்பு (தொடர்பாளர், தொகை, receipt இல. – Admin-க்கு மட்டும்)</label><textarea id="snt">${esc(w.notes || '')}</textarea>
   <label class="row" style="gap:8px;margin-top:10px"><input type="checkbox" id="sap" ${w.approved ? 'checked' : ''} style="width:22px;min-height:22px"> அதிபர் / பாடசாலை அனுமதி பெறப்பட்டது ✓</label>
   <label class="row" style="gap:8px;margin-top:6px"><input type="checkbox" id="sac" ${w.active !== false ? 'checked' : ''} style="width:22px;min-height:22px"> Active – app-இல் காட்டு</label>
   <div class="row" style="margin-top:12px"><button class="btn" id="ssv" type="button">Save</button><button class="btn line" data-close type="button">மூடு</button></div>`, (b, close) => {
    const drawP = () => { $('#spp', b).innerHTML = w.posters.map((p, i) => `<div class="pp"><img src="${esc(p)}" alt=""><button type="button" data-x="${i}" aria-label="நீக்கு">✕</button>${i ? `<button type="button" class="up" data-u="${i}" aria-label="முன்னே">◀</button>` : ''}</div>`).join('') || '<span class="small muted">இன்னும் posters இல்லை</span>'; };
    drawP();
    $('#spp', b).addEventListener('click', e => { const xb = e.target.closest('[data-x]'), ub = e.target.closest('[data-u]'); if (xb) { w.posters.splice(+xb.dataset.x, 1); drawP(); } if (ub) { const i = +ub.dataset.u; [w.posters[i - 1], w.posters[i]] = [w.posters[i], w.posters[i - 1]]; drawP(); } });
    $('#stier', b).addEventListener('change', e => { $('#stw', b).classList.toggle('hide', e.target.value !== 'event'); if (!x) { w.places = SP_DEF_PLACES[e.target.value].slice(); $$('#spl .chip', b).forEach(c => c.classList.toggle('on', w.places.includes(c.dataset.p))); } });
    $('#spl', b).addEventListener('click', e => { const c = e.target.closest('[data-p]'); if (c) c.classList.toggle('on'); });
    $('#stg2', b).addEventListener('click', e => { const c = e.target.closest('[data-t]'); if (c) c.classList.toggle('on'); });
    $('#slf', b).addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; toast('Logo upload ஆகிறது…'); try { w.logo = await spUpload(f, id, 'logo'); $('#slg', b).innerHTML = `<img src="${esc(w.logo)}" alt="">`; toast('Logo ✓'); } catch (err) { toast('Upload பிழை: ' + (err.message || err), 4000); } e.target.value = ''; });
    $('#spf', b).addEventListener('change', async e => { const fs = [...e.target.files]; for (const f of fs) { toast('Poster upload ஆகிறது…'); try { w.posters.push(await spUpload(f, id, 'poster')); drawP(); } catch (err) { toast('Upload பிழை: ' + (err.message || err), 4000); } } if (fs.length) toast('Posters ✓'); e.target.value = ''; });
    $('#ssv', b).addEventListener('click', async () => {
      const row = { id, name: $('#sn', b).value.trim(), tagline: $('#stg', b).value.trim(), tier: $('#stier', b).value, targets: $$('#stg2 .on', b).map(c => c.dataset.t), places: $$('#spl .on', b).map(c => c.dataset.p), logo: w.logo || '', posters: w.posters, link_type: $('#slt', b).value, link: $('#sli', b).value.trim(), start_date: $('#ssd', b).value || null, end_date: $('#sed', b).value || null, ord: +$('#sor', b).value || 0, notes: $('#snt', b).value.trim(), approved: $('#sap', b).checked, active: $('#sac', b).checked, views: +w.views || 0, clicks: +w.clicks || 0, at: nowIso() };
      if (!row.name) return toast('பெயரை இடவும்');
      if (row.tier !== 'event') row.targets = [];
      if (row.tier === 'event' && !row.targets.length) return toast('Event sponsor-க்குப் போட்டியைத் தெரிவு செய்யவும்');
      if (row.link_type !== 'none' && !row.link) return toast('தொடர்பு இலக்கம் / link-ஐ இடவும்');
      if (!row.logo && !row.posters.length) return toast('Logo அல்லது ஒரு poster ஆவது upload செய்யவும்');
      if (row.end_date && row.start_date && row.end_date < row.start_date) return toast('முடிவுத் திகதி ஆரம்பத்துக்கு முன் உள்ளது');
      try { await put('sponsors', row); } catch (e) { return; }
      await loadBoard(); close(); toast(row.approved && row.active ? 'Save ✓ – app-இல் தெரிகிறது' : 'Save ✓ (அனுமதி / Active இல்லாததால் இன்னும் காட்டப்படாது)', 3500); render();
    });
  });
}
function spReportPage(x) {
  if (!x) return '';
  return `<div class="page">${ph('Sponsor Acknowledgement')}
   <p style="text-align:right">Date: ${esc(fmtDate(nowIso()))}</p>
   <div style="display:flex;gap:16px;align-items:center;margin:8px 0 14px">${x.logo ? `<img src="${esc(x.logo)}" style="height:26mm;max-width:60mm;object-fit:contain" alt="">` : ''}<div><div style="font-size:18pt;font-weight:700">${esc(x.name)}</div><div>${esc(SP_TIERS[x.tier]?.[0] || '')}${x.tier === 'event' && (x.targets || []).length ? ' – ' + esc(x.targets.join(', ')) : ''}</div></div></div>
   <p>Dear Sponsor,</p>
   <p>On behalf of Ruby House, Baduriya Central College – Mawanella, we sincerely thank you for supporting our Inter House Sports Meet 2027. Your support helps our students train, compete and grow.</p>
   <h3 style="margin:14px 0 6px">Where your brand appears in the Ruby House App</h3>
   <table><tr><th>#</th><th>Placement</th></tr>${(x.places || []).map((p, i) => `<tr><td>${i + 1}</td><td>${esc(SP_PLACES[p]?.[1] || p)}</td></tr>`).join('') || '<tr><td colspan="2">—</td></tr>'}</table>
   <h3 style="margin:14px 0 6px">Reach so far</h3>
   <table><tr><th>Period</th><th>App views (sessions)</th><th>Clicks to you</th><th>Posters</th></tr><tr><td>${x.start_date ? esc(fmtDate(x.start_date)) : 'Start'} – ${x.end_date ? esc(fmtDate(x.end_date)) : 'Ongoing'}</td><td><b>${+x.views || 0}</b></td><td><b>${+x.clicks || 0}</b></td><td>${(x.posters || []).length}</td></tr></table>
   <p style="font-size:9.5pt;color:#555">Views count each phone or browser session that showed your logo or poster once. Clicks count taps that opened your ${esc(SP_LINK[x.link_type] || 'link')}.</p>
   <p>We look forward to your continued partnership.</p>
   <div class="sig"><div>House Master / Mistress</div><div>Sports Coordinator</div><div>Principal</div></div></div>`;
}

/* ---------- sharing ---------- */
const waHref = text => 'https://wa.me/?text=' + encodeURIComponent(text);
function copyText(text) { try { navigator.clipboard.writeText(text).then(() => toast('Copy செய்யப்பட்டது ✓'), () => toast('Copy செய்ய முடியவில்லை')); } catch (e) { toast('Copy செய்ய முடியவில்லை'); } }
const formsLink = () => location.href.split('#')[0] + '#forms';
const appLink = () => location.href.split('#')[0];
function newsText(n) { return `🏆 Ruby House\n*${n.title}*\n${n.body || ''}${/Sponsored by/.test(n.body || '') ? '' : spShare('')}\n\n${appLink()}`; }

/* ---------- schedule (selection trials, practice, meetings) ---------- */
const SCH_KINDS = { trial: 'Selection Trial – தெரிவுப் போட்டி', practice: 'Practice – பயிற்சி', meeting: 'Meeting – கூட்டம்', match: 'Match / Event – போட்டி' };
const SCH_ICON = { trial: 'stop', practice: 'run', meeting: 'users', match: 'trophy' };
const fmtDay = d => { const x = new Date(d + 'T00:00:00'); return isNaN(x) ? d : x.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }); };
const fmtTime = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const schWho = it => `${(it.ages || []).length ? it.ages.join(', ') : 'எல்லா வயதும்'} · ${it.gender === 'B' ? 'Boys' : it.gender === 'G' ? 'Girls' : 'Boys & Girls'}`;
function schText(it) { return `🏆 Ruby House – ${SCH_KINDS[it.kind] || it.kind}\n*${it.sport}*\n👥 ${schWho(it)}\n📅 ${fmtDay(it.date)}${it.time ? ' · ' + fmtTime(it.time) : ''}\n📍 ${it.venue || 'School Ground'}${it.note ? '\n📝 ' + it.note : ''}${spShare(it.sport)}\n\n${appLink()}`; }
function schCard(it, staff) {
  const d = new Date(it.date + 'T00:00:00'); const past = it.date < today();
  return `<div class="sch ${past ? 'past' : ''}"><div class="dt"><b>${isNaN(d) ? '?' : d.getDate()}</b><span>${isNaN(d) ? '' : d.toLocaleDateString('en-GB', { month: 'short' })}</span></div>
   <div style="flex:1;min-width:0"><div class="small" style="color:var(--ruby);font-weight:700">${ico(SCH_ICON[it.kind] || 'cal', 'ico')} ${esc(SCH_KINDS[it.kind] || it.kind)}</div><div class="nm" style="font-size:17px">${esc(it.sport)}</div>
   <div class="small muted">${esc(schWho(it))} · ${esc(fmtDay(it.date))}${it.time ? ' · ' + esc(fmtTime(it.time)) : ''} · 📍 ${esc(it.venue || 'School Ground')}</div>${it.note ? `<div class="small">${esc(it.note)}</div>` : ''}${spBy(it.sport, 'sched')}
   <div class="row" style="margin-top:6px"><a class="btn sm ghost" href="${esc(waHref(schText(it)))}" target="_blank" rel="noopener">WhatsApp share</a>${staff ? `<button type="button" class="btn sm line" data-cp="${esc(it.id)}">Copy</button>${can('news') ? `<button type="button" class="btn sm line" data-tonews="${esc(it.id)}">News ஆக்கு</button>` : ''}<button type="button" class="btn sm line" data-ed="${esc(it.id)}">திருத்து</button><button type="button" class="btn sm danger" data-rm="${esc(it.id)}">நீக்கு</button>` : ''}</div></div></div>`;
}
function schUpcoming() { return (isStaff() ? Object.values(S.db.schedule || {}) : (S.board?.schedule || [])).filter(it => it.date >= today()).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))); }
function pSchedule() {
  const all = Object.values(S.db.schedule || {}).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const up = all.filter(it => it.date >= today()), past = all.filter(it => it.date < today()).reverse();
  app.innerHTML = `<div class="h"><h2>Schedule – அட்டவணை</h2><button class="btn sm" id="nsch" type="button">+ புதிய நிகழ்வு</button></div>
  <p class="muted small" style="margin-top:-6px">தெரிவுப் போட்டி, பயிற்சி, கூட்டங்களை இங்கே இடுங்கள். இவை எல்லா மாணவர்களுக்கும் முகப்புப் பக்கத்தில் தெரியும். "WhatsApp share" மூலம் groups-க்கு அனுப்பலாம்.</p>
  <div class="card"><div class="sec-t" style="margin-top:0">${ico('cal')} வரவிருப்பவை <span class="tag grey">${up.length}</span></div>${up.map(it => schCard(it, true)).join('') || '<div class="empty">வரவிருக்கும் நிகழ்வுகள் இல்லை</div>'}</div>
  ${past.length ? `<div class="card" style="margin-top:12px"><div class="sec-t" style="margin-top:0">முடிந்தவை</div>${past.slice(0, 30).map(it => schCard(it, true)).join('')}</div>` : ''}`;
  $('#nsch').addEventListener('click', () => schEdit(null));
  $$('[data-ed]', app).forEach(b => b.addEventListener('click', () => schEdit(S.db.schedule[b.dataset.ed])));
  $$('[data-rm]', app).forEach(b => b.addEventListener('click', () => confirmBox('இந்த நிகழ்வை நீக்கவா?', async () => { await del('schedule', b.dataset.rm); render(); })));
  $$('[data-cp]', app).forEach(b => b.addEventListener('click', () => copyText(schText(S.db.schedule[b.dataset.cp]))));
  $$('[data-tonews]', app).forEach(b => b.addEventListener('click', async () => { const it = S.db.schedule[b.dataset.tonews]; await put('news', { id: 'n' + Date.now(), title: `${(SCH_KINDS[it.kind] || '').split(' – ')[0]}: ${it.sport} – ${fmtDay(it.date)}`, body: schText(it).replace(/\n\n\S+$/, '').replace(/\*/g, ''), pinned: false, at: nowIso() }); toast('News ஆக வெளியிடப்பட்டது ✓'); }));
}
function schEdit(it) {
  const names = [...EV_ORDER.map(c => EV[c].en), ...Object.values(GAMES).map(g => g.en), 'Athletics – எல்லா போட்டிகளும்', 'March Past', 'Team Games – எல்லாம்'];
  const ages = new Set(it?.ages || []);
  modal(`<h3>${it ? 'நிகழ்வைத் திருத்து' : 'புதிய நிகழ்வு'}</h3>
   <label class="f">வகை</label><select id="sk">${Object.entries(SCH_KINDS).map(([k, t]) => `<option value="${k}" ${it?.kind === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
   <label class="f">விளையாட்டு / போட்டி</label><input id="ssp" list="sspl" value="${esc(it?.sport || '')}" placeholder="உ-ம் 100m, Football, Long Jump"><datalist id="sspl">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
   <label class="f">வயதுப் பிரிவு (எதுவும் தெரிவு செய்யாவிட்டால் எல்லோரும்)</label><div class="chips" id="sag">${AGES.map(a => `<button type="button" class="chip ${ages.has(a) ? 'on' : ''}" data-a="${a}" style="min-height:38px;padding:4px 12px">${a}</button>`).join('')}</div>
   <label class="f">யாருக்கு</label><select id="sg"><option value="BG">Boys & Girls</option><option value="B" ${it?.gender === 'B' ? 'selected' : ''}>Boys</option><option value="G" ${it?.gender === 'G' ? 'selected' : ''}>Girls</option></select>
   <div class="grid g2"><div><label class="f">திகதி</label><input id="sd" type="date" value="${esc(it?.date || today())}"></div><div><label class="f">நேரம்</label><input id="st" type="time" value="${esc(it?.time || '14:30')}"></div></div>
   <label class="f">இடம்</label><input id="sv" value="${esc(it?.venue || 'School Ground')}">
   <label class="f">குறிப்பு (கொண்டுவர வேண்டியவை போன்றவை)</label><textarea id="sn">${esc(it?.note || '')}</textarea>
   <div class="row" style="margin-top:12px"><button class="btn" id="ssv" type="button">Save</button><button class="btn line" data-close type="button">மூடு</button></div>`, (b, close) => {
    $('#sag', b).addEventListener('click', e => { const c = e.target.closest('[data-a]'); if (c) c.classList.toggle('on'); });
    $('#ssv', b).addEventListener('click', async () => {
      const row = { id: it?.id || ('s' + Date.now()), kind: $('#sk', b).value, sport: $('#ssp', b).value.trim(), ages: $$('#sag .on', b).map(x => x.dataset.a), gender: $('#sg', b).value, date: $('#sd', b).value, time: $('#st', b).value, venue: $('#sv', b).value.trim(), note: $('#sn', b).value.trim(), rec_by: S.role, at: nowIso() };
      if (!row.sport) return toast('விளையாட்டை இடவும்'); if (!row.date) return toast('திகதியை இடவும்');
      await put('schedule', row); close(); toast('Save ✓ – மாணவர்களுக்கு இப்போது தெரியும்'); render();
    });
  });
}

/* ---------- public: separate student forms link (#forms) ---------- */
function pForms() {
  S.from = 'forms';
  const d = S.me;
  const head = `<section class="formhero"><img src="${$('.top img').getAttribute('src')}" alt=""><div><h1>Student Forms</h1><div>மாணவர் படிவங்கள் · Ruby House 2027</div></div></section>`;
  if (!d) {
    app.innerHTML = head + `<div class="card" style="max-width:560px;margin:14px auto"><h2 style="font-size:22px">உங்கள் சுட்டெண்</h2><p class="muted" style="margin-top:4px">விருப்பப் படிவம், பெற்றோர் அனுமதிப் படிவம் இரண்டையும் இங்கே நிரப்பலாம்.</p><form class="idbox" id="fx" style="border:1px solid var(--line)"><input id="fix" inputmode="numeric" autocomplete="off" placeholder="சுட்டெண்ணை இடவும்" aria-label="சுட்டெண்"><button class="btn" type="submit">தொடர்க →</button></form></div>`;
    $('#fx').addEventListener('submit', e => { e.preventDefault(); openMe($('#fix').value, 'forms'); });
    return;
  }
  const s = d.student, a = ageOf(s);
  const step = (n, title, sub, done, href, ic) => `<a class="fstep ${done ? 'done' : ''}" href="#${href}"><span class="num">${done ? '✓' : n}</span><span style="flex:1"><b>${title}</b><span class="small muted" style="display:block">${sub}</span></span>${done ? '<span class="tag ok">அனுப்பப்பட்டது</span>' : '<span class="tag warn">நிரப்பவும்</span>'}${ico(ic)}</a>`;
  app.innerHTML = head + `<div style="max-width:640px;margin:14px auto">
   <div class="card"><div class="row" style="justify-content:space-between"><div><b style="font-size:18px">${esc(s.name)}</b><div class="small muted">சுட்டெண் ${esc(s.index_no)} · ${esc(s.cls)} · ${GEN_S[s.gender]} · ${esc(agLabel(a.ag))}</div></div><button type="button" class="btn line sm" id="fsw">வேறு சுட்டெண்</button></div></div>
   <div class="grid" style="margin-top:12px">
    ${step(1, 'விருப்பப் படிவம் (Interest Form)', 'விரும்பும் போட்டிகள், Team Games, பணிக்குழு', d.has_interest, 'form', 'trophy')}
    ${step(2, 'பெற்றோர் அனுமதிப் படிவம் (Parent Consent)', 'பெற்றோர் / பாதுகாவலர் நிரப்ப வேண்டும்', d.has_consent, 'consent', 'form')}
   </div>
   <p class="small muted" style="margin-top:12px">இரண்டையும் மீண்டும் திறந்து மாற்றலாம். கேள்விகள் இருந்தால் இல்லப் பொறுப்பாசிரியரைத் தொடர்புகொள்ளவும்.</p></div>`;
  $('#fsw').addEventListener('click', () => { S.me = null; try { sessionStorage.removeItem('ruby_ix'); } catch (e) { } render(); });
}
function pConsent() {
  const d = S.me; if (!d) { S.from = 'forms'; return pForms(); }
  const s = d.student, p = d.consent || {};
  const CONDS = ['Asthma – ஆஸ்துமா', 'Heart condition – இதய நோய்', 'Fits / Epilepsy – வலிப்பு', 'Allergy – ஒவ்வாமை', 'Recent injury / surgery – அண்மைய காயம்', 'Diabetes – நீரிழிவு'];
  app.innerHTML = `<div class="h"><div><h2>பெற்றோர் அனுமதிப் படிவம்</h2><div class="muted">Parent Consent & Medical · ${esc(s.name)} · ${esc(s.cls)}</div></div></div>
  <div class="card" style="max-width:720px">
   <p class="small muted" style="margin-top:0">இந்தப் படிவத்தைப் <b>பெற்றோர் அல்லது பாதுகாவலர்</b> நிரப்ப வேண்டும். தகவல்கள் ஆசிரியர்களுக்கு மட்டுமே தெரியும்.</p>
   <div class="grid g2"><div><label class="f" for="cpn">பெற்றோர் / பாதுகாவலர் பெயர் *</label><input id="cpn" value="${esc(p.parent_name || '')}"></div>
   <div><label class="f" for="crl">உறவுமுறை *</label><select id="crl">${['Father – தந்தை', 'Mother – தாய்', 'Guardian – பாதுகாவலர்'].map(x => `<option ${p.relation === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
   <div><label class="f" for="cwa">WhatsApp இலக்கம் *</label><input id="cwa" inputmode="tel" placeholder="07X XXX XXXX" value="${esc(p.whatsapp || d.interest?.whatsapp || '')}"></div>
   <div><label class="f" for="cem">அவசரத் தொடர்பு (பெயர் & இலக்கம்)</label><input id="cem" value="${esc(p.emergency || '')}"></div></div>
   <div class="sec-t">உடல்நிலை (Medical)</div><div class="chips" id="ccd">${CONDS.map(x => `<button type="button" class="chip" data-c="${esc(x.split(' – ')[0])}">${esc(x)}</button>`).join('')}</div>
   <label class="f" for="cmd">விபரம் / வேறு நோய்கள்</label><textarea id="cmd" placeholder="இல்லையெனில் 'இல்லை' என்று இடவும்">${esc(p.medical || '')}</textarea>
   <label class="f" for="cmi">தொடர்ந்து பயன்படுத்தும் மருந்துகள்</label><input id="cmi" value="${esc(p.medicine || '')}">
   <div class="box2" style="margin-top:14px;border-color:var(--ruby);border-radius:12px"><label class="row" style="align-items:flex-start;gap:10px"><input type="checkbox" id="cag" style="width:24px;min-height:24px;margin-top:3px"><span>என் பிள்ளை <b>${esc(s.name)}</b> Ruby House பயிற்சிகள், தெரிவுப் போட்டிகள், இல்ல விளையாட்டுப் போட்டி 2027 ஆகியவற்றில் பங்குபற்ற அனுமதிக்கிறேன். தேவைப்படின் பாடசாலை முதலுதவி வழங்கவும், அவசர நிலையில் என்னைத் தொடர்புகொள்ளவும் சம்மதிக்கிறேன்.</span></label>
   <label class="f" for="csg">பெற்றோர் / பாதுகாவலர் பெயர் (கையொப்பத்துக்குப் பதிலாக) *</label><input id="csg" value="${esc(p.consent_name || '')}"></div>
   <p class="small muted">பாடசாலை கேட்டால், கையொப்பமிட்ட அச்சுப் படிவத்தையும் இல்லப் பொறுப்பாசிரியரிடம் கையளிக்கவும்.</p>
   <div class="row"><button class="btn" id="csb" type="button">அனுப்பு (Submit)</button><a class="btn line" href="#forms">பின்</a></div></div>`;
  $('#ccd').addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) c.classList.toggle('on'); });
  $('#csb').addEventListener('click', async () => {
    const wa = $('#cwa').value.replace(/[\s-]/g, '');
    if (!$('#cpn').value.trim()) return toast('பெற்றோர் பெயரை இடவும்');
    if (!/^(\+?94|0)?7\d{8}$/.test(wa)) return toast('சரியான WhatsApp இலக்கத்தை இடவும் (07XXXXXXXX)');
    if (!$('#cag').checked) return toast('அனுமதிப் பெட்டியை tick செய்யவும்');
    if (!$('#csg').value.trim()) return toast('பெற்றோர் பெயரை (கையொப்பம்) இடவும்');
    const data = { parent_name: $('#cpn').value.trim(), relation: $('#crl').value, whatsapp: wa, emergency: $('#cem').value.trim(), conditions: $$('#ccd .on').map(x => x.dataset.c), medical: $('#cmd').value.trim(), medicine: $('#cmi').value.trim(), agree: true, sign_name: $('#csg').value.trim() };
    $('#csb').disabled = true;
    try { await submitConsent(s.index_no, data); S.me.has_consent = true; toast('நன்றி! அனுமதிப் படிவம் கிடைத்தது ✓', 3500); go('forms'); }
    catch (err) { toast('அனுப்ப முடியவில்லை: ' + (err.message || err), 4000); $('#csb').disabled = false; }
  });
}

/* ---------- staff: forms management ---------- */
function pFormsAdmin() {
  const F = S.fa || (S.fa = { grade: '', st: '' });
  const st = Object.values(S.db.students);
  const hasI = s => !!S.db.interests[s.index_no], hasC = s => !!S.db.priv[s.index_no]?.consent_online, hasP = s => !!S.db.priv[s.index_no]?.consent;
  const l = st.filter(s => (!F.grade || String(s.grade) === F.grade) && (!F.st || (F.st === 'noi' ? !hasI(s) : F.st === 'noc' ? !hasC(s) : F.st === 'nop' ? !hasP(s) : F.st === 'done' ? hasI(s) && hasC(s) : true)))
    .sort((a, b) => a.grade - b.grade || a.cls.localeCompare(b.cls) || a.name.localeCompare(b.name));
  const msg = `🏆 Ruby House மாணவர்களே!\nவிருப்பப் படிவம் & பெற்றோர் அனுமதிப் படிவத்தை இங்கே நிரப்புங்கள்:\n${formsLink()}\nஉங்கள் சுட்டெண்ணை (Index No) இட்டுத் தொடங்குங்கள்.`;
  app.innerHTML = `<div class="h"><h2>Forms – படிவங்கள்</h2></div>
  <div class="card formlink"><div class="small muted">மாணவர்களுக்கான தனி link</div><div class="lk">${esc(formsLink())}</div>
   <div class="row" style="margin-top:8px"><button type="button" class="btn sm" id="fcp">Link-ஐ copy செய்</button><a class="btn sm ghost" href="${esc(waHref(msg))}" target="_blank" rel="noopener">WhatsApp groups-க்கு அனுப்பு</a><a class="btn sm line" href="#forms">படிவத்தைப் பார்</a></div></div>
  <div class="grid g4" style="margin-top:12px">
   <div class="kpi alt"><span>விருப்பப் படிவம்</span><b>${st.filter(hasI).length}</b><span class="small muted">/ ${st.length}</span></div>
   <div class="kpi alt"><span>Online அனுமதி</span><b>${st.filter(hasC).length}</b><span class="small muted">பெற்றோர் நிரப்பியது</span></div>
   <div class="kpi alt"><span>கையொப்பப் படிவம்</span><b>${st.filter(hasP).length}</b><span class="small muted">அச்சுப் பிரதி கிடைத்தது</span></div>
   <div class="kpi alt"><span>இரண்டும் முடிந்தது</span><b>${st.filter(s => hasI(s) && hasC(s)).length}</b></div>
  </div>
  <div class="card" style="margin-top:12px"><div class="grid g4">
    <select id="fgr"><option value="">எல்லா தரங்களும்</option>${Array.from({ length: 13 }, (_, i) => `<option ${F.grade == i + 1 ? 'selected' : ''} value="${i + 1}">தரம் ${i + 1}</option>`).join('')}</select>
    <select id="fst"><option value="">அனைவரும்</option><option value="noi" ${F.st === 'noi' ? 'selected' : ''}>விருப்பப் படிவம் அனுப்பாதவர்</option><option value="noc" ${F.st === 'noc' ? 'selected' : ''}>அனுமதிப் படிவம் அனுப்பாதவர்</option><option value="nop" ${F.st === 'nop' ? 'selected' : ''}>அச்சுப் பிரதி இல்லாதவர்</option><option value="done" ${F.st === 'done' ? 'selected' : ''}>இரண்டும் முடிந்தவர்</option></select>
    <button type="button" class="btn ghost sm" id="fcsv">இந்தப் பட்டியல் (CSV)</button><button type="button" class="btn ghost sm" id="fvcf">Contacts (.vcf)</button></div>
   <div class="muted small" style="margin:8px 0">${l.length} மாணவர்கள் · "அச்சு" பொத்தான் = கையொப்பமிட்ட படிவம் கிடைத்ததாகக் குறி</div>
   <div class="list">${l.slice(0, 400).map(s => { const p = S.db.priv[s.index_no] || {}; return `<div class="it"><div style="flex:1;min-width:140px"><div class="nm">${esc(s.name)}</div><div class="muted small">${esc(s.cls)} · ${esc(s.index_no)}${p.consent_online ? ` · பெற்றோர்: ${esc(p.consent_name || p.parent_name || '')}` : ''}</div></div>
     <span class="tag ${hasI(s) ? 'ok' : 'grey'}">${hasI(s) ? '✓' : '✗'} விருப்பம்</span><span class="tag ${hasC(s) ? 'ok' : 'grey'}">${hasC(s) ? '✓' : '✗'} அனுமதி</span>
     <button type="button" class="btn sm ${hasP(s) ? '' : 'line'}" data-pp="${esc(s.index_no)}">${hasP(s) ? '✓ அச்சு' : 'அச்சு'}</button></div>`; }).join('') || '<div class="empty">யாரும் இல்லை</div>'}</div></div>`;
  $('#fcp').addEventListener('click', () => copyText(formsLink()));
  $('#fgr').addEventListener('change', e => { F.grade = e.target.value; render(); });
  $('#fst').addEventListener('change', e => { F.st = e.target.value; render(); });
  $$('[data-pp]', app).forEach(b => b.addEventListener('click', async () => { const ix = b.dataset.pp, p = S.db.priv[ix] || {}; await put('priv', { ...p, index_no: ix, consent: !p.consent }); render(); }));
  $('#fcsv').addEventListener('click', () => csv([['Index No', 'Name', 'Class', 'Interest form', 'Online consent', 'Signed paper', 'Parent', 'WhatsApp']].concat(l.map(s => { const p = S.db.priv[s.index_no] || {}; return [s.index_no, s.name, s.cls, hasI(s) ? 'Yes' : 'No', hasC(s) ? 'Yes' : 'No', hasP(s) ? 'Yes' : 'No', p.parent_name || '', phoneOf(s.index_no)]; })), 'Ruby_forms_status.csv'));
  $('#fvcf').addEventListener('click', () => vcf(l, 'forms'));
}

/* ---------- public: my page ---------- */
function pMe() {
  const d = S.me; if (!d) return askIndex('me');
  const s = d.student, a = ageOf(s);
  const march = d.march || DEF.march; let mpos = '';
  if (march.lead === s.index_no) mpos = 'அணிநடை தலைவர் (Leader)'; else march.rows.forEach((r, i) => { const j = r.indexOf(s.index_no); if (j >= 0) mpos = `அணிநடை வரிசை ${i + 1}, இடம் ${j + 1}`; });
  app.innerHTML = `
  <div class="h"><h2>வணக்கம், ${esc(s.name)}!</h2><button class="btn line sm" id="sw" type="button">வேறு சுட்டெண்</button></div>
  <div class="me">
    <div class="idcard"><img src="logo.png" alt="">
      <div class="small" style="opacity:.85">போட்டியாளர் இலக்கம் · Competitor No</div>
      <div class="num">${d.comp_no ? esc(d.comp_no) : '—'}</div>
      ${d.comp_no ? '' : '<div class="small" style="opacity:.85">இலக்கங்கள் வெளியிடப்பட்டதும் இங்கே தெரியும்</div>'}
      <div style="margin-top:14px;font-weight:700;font-size:18px">${esc(s.name)}</div>
      <div class="small">சுட்டெண் ${esc(s.index_no)} · ${esc(s.cls)} · ${GEN_S[s.gender]} · ${esc(agLabel(a.ag))}${a.est ? ' (ஊகம்)' : ''}</div><div class="small" style="opacity:.85">பிறந்த வருடம்: ${s.dob ? esc(s.dob.slice(0, 4)) : 'பதியப்படவில்லை'} · தவறு இருந்தால் வகுப்பாசிரியரிடம் தெரிவிக்கவும்</div>
    </div>
    <div class="card">
      <div class="sec-t" style="margin-top:0">${ico('flag')} நான் தெரிவான போட்டிகள்</div>${spMeBanner()}
      ${d.entries.length || d.squads.length || mpos ? `<div class="list">${d.entries.map(e => `<div class="it">${ico(isRelay(evParse(e.ev).c) ? 'relay' : EV[evParse(e.ev).c]?.k === 'field' ? 'field' : 'run')}<div><div class="nm">${esc(evFull(e.ev))}</div><div class="muted small">${esc(SLOT_TA[e.slot] || e.slot)}</div>${spBy(EV[evParse(e.ev).c]?.en, 'me')}</div></div>`).join('')}
        ${d.squads.map(q => `<div class="it" style="color:${GAMES[q.game]?.c}">${ico(q.game)}<div style="color:var(--ink)"><div class="nm">${esc(GAMES[q.game]?.en)}</div><div class="muted small">${{ C: 'Captain', VC: 'Vice Captain', P: 'Player', R: 'Reserve' }[q.role] || ''} · ${q.age === 'OPEN' ? 'Open' : esc(q.age)}</div></div></div>`).join('')}
        ${mpos ? `<div class="it">${ico('flag')}<div class="nm">${esc(mpos)}</div></div>` : ''}</div>`
      : '<div class="empty">இன்னும் தெரிவு நடக்கவில்லை. தெரிவுப் போட்டிகளில் கலந்துகொள்ளுங்கள்!</div>'}
      <div class="row" style="margin-top:12px"><a class="btn" href="#form">${d.has_interest ? 'விருப்பப் படிவத்தை மாற்று' : 'விருப்பப் படிவம் நிரப்பு'}</a>${d.has_interest ? '<span class="tag ok">✓ படிவம் கிடைத்தது</span>' : '<span class="tag warn">படிவம் இன்னும் இல்லை</span>'}</div>
    </div>
  </div>`;
  $('#sw').addEventListener('click', () => { S.me = null; try { sessionStorage.removeItem('ruby_ix'); } catch (e) { } go('home'); });
}

/* ---------- public: interest form ---------- */
function pForm() {
  const d = S.me; if (!d) return askIndex('form');
  const s = d.student, a = ageOf(s), g = s.gender;
  const prev = d.interest || {};
  const evs = AGES.includes(a.ag) ? eventsFor(a.ag, g) : [];
  const rrOk = g === 'B' ? ['U16', 'U18', 'U20'].includes(a.ag) : set('rrGirls') && ['U16', 'U18', 'U20'].includes(a.ag);
  const groups = [['track', 'Track – ஓட்டப் போட்டிகள்', 'run'], ['field', 'Field – மைதான நிகழ்ச்சிகள்', 'field'], ['relay', 'Relay – அஞ்சல் ஓட்டம்', 'relay'], ['road', 'Road Race – வீதி ஓட்டம்', 'road']];
  const on = new Set([...(prev.events || []), ...(prev.games || []), ...(prev.duties || [])]);
  app.innerHTML = `
  <div class="h"><div><h2>விருப்பப் படிவம் 2027</h2><div class="muted">${esc(s.name)} · ${esc(s.cls)} · ${GEN_S[g]} · ${esc(agLabel(a.ag))}${a.est ? ' (ஊகம்)' : ''}</div></div></div>
  <div class="card">
    <p class="muted small" style="margin-top:0">உங்களுக்கு விருப்பமானவற்றைத் தொடுங்கள். இது தெரிவு அல்ல; தெரிவுப் போட்டிக்கு (trials) உங்களை அழைக்க உதவும். ${GEN_S[g] === 'Boys' ? 'Boys' : 'Girls'}-க்கான போட்டிகள் மட்டும் காட்டப்படுகின்றன.</p>
    ${evs.length ? groups.map(([k, t, ic]) => { const l = evs.filter(c => EV[c].k === k && (c !== 'RR' || rrOk)); return l.length ? `<div class="sec-t">${ico(ic)} ${t}</div><div class="chips">${l.map(c => `<button type="button" class="chip ${on.has(c) ? 'on' : ''}" data-v="${c}" data-t="ev">${esc(EV[c].ta)}</button>`).join('')}</div>` : ''; }).join('') : `<div class="tag warn" style="margin:8px 0">உங்கள் வயதுப் பிரிவுக்கு மெய்வல்லுநர் போட்டிகள் இல்லை; குழு விளையாட்டு, பணிக்குழுக்களைத் தெரிவு செய்யலாம்.</div>`}
    <div class="sec-t">${ico('trophy')} Team Games – குழு விளையாட்டுகள்</div>
    <div class="chips">${(gamesFor(g, a.ag).length ? '' : '<span class="muted small">உங்கள் வயதுப் பிரிவுக்கு குழு விளையாட்டுகள் இல்லை</span>')}${gamesFor(g, a.ag).map(k => `<button type="button" class="chip ${on.has(k) ? 'on' : ''}" data-v="${k}" data-t="game" style="color:${GAMES[k].c}">${ico(k)}<span style="color:var(--ink)">${GAMES[k].ta}</span></button>`).join('')}</div>
    <div class="sec-t">${ico('flag')} Duty Team – நீங்கள் உதவ விரும்பும் குழு</div>
    <div class="chips">${Object.entries(DUTIES).map(([k, t]) => `<button type="button" class="chip ${on.has(k) ? 'on' : ''}" data-v="${k}" data-t="duty">${esc(t)}</button>`).join('')}</div>
    <div class="grid g2" style="margin-top:8px">
      <div><label class="f" for="wa">WhatsApp இலக்கம் (மாணவர் / பெற்றோர்) *</label><input id="wa" inputmode="tel" placeholder="07X XXX XXXX" value="${esc(prev.whatsapp || '')}"></div>
      <div><label class="f" for="pn">பெற்றோர் / பாதுகாவலர் பெயர்</label><input id="pn" value="${esc(prev.parent_name || '')}"></div>
    </div>
    <label class="f" for="ex">முன்னைய அனுபவம் / சாதனைகள்</label><textarea id="ex">${esc(prev.experience || '')}</textarea>
    <label class="f" for="md">உடல்நலக் குறிப்பு (ஆஸ்துமா, இதய நோய், ஒவ்வாமை, காயம்) – ஆசிரியர்கள் மட்டும் பார்ப்பார்கள்</label><textarea id="md">${esc(prev.medical || '')}</textarea>
    <p class="small muted">பெற்றோர் அனுமதிப் படிவம் (Parent Consent): கையொப்பத்துடன் இல்லத் தலைவரிடம் கையளிக்கவும்.</p>
    <div class="row"><button class="btn" id="sub" type="button">அனுப்பு (Submit)</button><a class="btn line" href="#${S.from === 'forms' ? 'forms' : 'me'}">பின்</a></div>
  </div>`;
  $('.card', app).addEventListener('click', e => { const c = e.target.closest('.chip[data-v]'); if (c) c.classList.toggle('on'); });
  $('#sub').addEventListener('click', async () => {
    const wa = $('#wa').value.trim();
    if (!/^(\+?94|0)?7\d{8}$/.test(wa.replace(/[\s-]/g, ''))) { toast('சரியான WhatsApp இலக்கத்தை இடவும் (07XXXXXXXX)'); $('#wa').focus(); return; }
    const pick = t => $$(`.chip.on[data-t="${t}"]`).map(x => x.dataset.v);
    const data = { events: pick('ev'), games: pick('game'), duties: pick('duty'), whatsapp: wa.replace(/[\s-]/g, ''), parent_name: $('#pn').value.trim(), experience: $('#ex').value.trim(), medical: $('#md').value.trim() };
    if (!data.events.length && !data.games.length && !data.duties.length) { toast('குறைந்தது ஒன்றைத் தெரிவு செய்யவும்'); return; }
    $('#sub').disabled = true;
    try { await submitInterest(s.index_no, data); S.me.has_interest = true; S.me.interest = data; toast('நன்றி! உங்கள் படிவம் கிடைத்தது ✓', 3500); go(S.from === 'forms' ? 'forms' : 'me'); }
    catch (err) { toast('அனுப்ப முடியவில்லை: ' + (err.message || err), 4000); $('#sub').disabled = false; }
  });
}

/* ---------- public: points & rules ---------- */
function pPoints() {
  const t = totals(); const res = officialResults().slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const max = Math.max(1, ...Object.values(t.by));
  app.innerHTML = `<div class="h"><h2>Ruby House Points</h2><a class="btn line sm" href="#rules">Points எப்படி?</a></div>
  <div class="grid g2"><div class="kpi"><span>மொத்தப் புள்ளிகள்</span><b>${t.all}</b><span class="small">உறுதிப்படுத்தப்பட்ட (Official) முடிவுகள் மட்டும்</span></div>
  <div class="card">${Object.keys(t.by).length ? Object.entries(t.by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div style="margin:6px 0"><div class="row" style="justify-content:space-between"><span>${esc(k)}</span><b>${v}</b></div><div class="bar"><i style="width:${v / max * 100}%"></i></div></div>`).join('') : '<div class="empty">இன்னும் முடிவுகள் இல்லை</div>'}</div></div>
  <div class="card" style="margin-top:12px"><div class="sec-t" style="margin-top:0">${ico('trophy')} சமீபத்திய முடிவுகள்</div><div class="scroll"><table><tr><th>போட்டி</th><th>இடம்</th><th>மாணவர்</th><th>பெறுபேறு</th><th>Points</th></tr>
  ${res.map(r => `<tr><td>${esc(evFull(r.ev))}</td><td>${r.place}</td><td>${esc(r.names)}</td><td>${esc(r.perf || '')}</td><td><b>${pointsFor(r)}</b></td></tr>`).join('') || '<tr><td colspan="5" class="muted">—</td></tr>'}</table></div></div>`;
}
function pRules() {
  const p = set('points');
  app.innerHTML = `<div class="h"><h2>விதிமுறைகள் & Points</h2></div>
  <div class="grid g2">
  <section class="card"><div class="sec-t" style="margin-top:0">${ico('trophy')} Points எப்படி கணக்கிடப்படுகிறது?</div>
    <table><tr><th></th><th>1st</th><th>2nd</th><th>3rd</th><th>4th</th></tr>
    <tr><td>தனிநபர் போட்டி</td>${[0, 1, 2, 3].map(i => `<td>${p.ind[i] ?? 0}</td>`).join('')}</tr>
    <tr><td>அஞ்சலோட்டம்</td>${[0, 1, 2, 3].map(i => `<td>${p.relay[i] ?? 0}</td>`).join('')}</tr>
    <tr><td>குழு விளையாட்டு</td>${[0, 1, 2, 3].map(i => `<td>${p.game[i] ?? 0}</td>`).join('')}</tr></table>
    <p class="small muted">இந்த அட்டவணையை விளையாட்டுக் குழு அறிவித்ததும் Admin மாற்றுவார். ஆசிரியர் உறுதிப்படுத்திய (Official) முடிவுகள் மட்டுமே கணக்கில் சேரும்.</p>
    <div class="sec-t">${ico('form')} பங்கேற்பு விதிகள் (எமது இல்லம்)</div>
    <ul><li>ஒரு மாணவர் தனிநபர் போட்டிகளில் அதிகபட்சம் <b>${set('maxInd')}</b>.</li><li>அஞ்சலோட்டம், வீதி ஓட்டம், குழு விளையாட்டுகளுக்கு எல்லை இல்லை.</li><li>ஒவ்வொரு தனிநபர் போட்டிக்கும் இல்லம் குறைந்தது ${set('minSel')}, அதிகபட்சம் ${set('maxSel')} மாணவர்களைத் தெரிவு செய்து வைத்திருக்கும்.</li><li>வயதுப் பிரிவு பிறந்த வருடத்தின்படி: U12 2016/2017 · U14 2014/2015 · U16 2012/2013 · U18 2010/2011 · U20 2008/2009.</li><li>தெரிவு: தெரிவுப் போட்டி பெறுபேறு, பயிற்சி வரவு, ஒழுக்கம். பொறுப்பாசிரியரின் தீர்மானமே இறுதியானது.</li></ul>
  </section>
  <section class="card"><div class="sec-t" style="margin-top:0">${ico('book')} போட்டி விதிகள் – அடிப்படை (Athletics)</div>
    <p class="small muted" style="margin-top:0">World Athletics விதிகளை அடிப்படையாகக் கொண்ட பொதுச் சுருக்கம். பாடசாலை / வலய விளையாட்டுக் குழுவின் சுற்றறிக்கையே இறுதியானது.</p>
    <ul>
      <li><b>ஓட்டம்:</b> ஒதுக்கப்பட்ட lane-இலேயே ஓட வேண்டும் (lane ஓட்டங்களில்). பிழையான ஆரம்பம் (false start) தகுதி நீக்கத்துக்கு வழிவகுக்கலாம்.</li>
      <li><b>முடிவு:</b> உடலின் மார்புப் பகுதி (torso) முடிவுக் கோட்டைக் கடக்கும் நேரமே கணக்கிடப்படும்.</li>
      <li><b>அஞ்சலோட்டம்:</b> baton கைமாற்றம் changeover zone-க்குள் நடக்க வேண்டும். Baton விழுந்தால் அதைப் போட்டவரே எடுக்க வேண்டும்.</li>
      <li><b>நீளம் / முப்பாய்ச்சல்:</b> take-off பலகையைத் தாண்டினால் foul. அளவீடு மணலில் பதிந்த மிக அருகிலுள்ள அடையாளம் வரை.</li>
      <li><b>உயரம் பாய்தல்:</b> ஒரு காலால் take-off. ஒரே உயரத்தில் தொடர்ந்து 3 தோல்விகள் = வெளியேற்றம்.</li>
      <li><b>எறிதல்:</b> எறிந்த பொருள் sector-க்குள் விழ வேண்டும். எறிந்த பின் வட்டம் / runway-ஐ பின்புறமாக விட்டு வெளியேற வேண்டும்.</li>
    </ul>
    <p class="small">மேலதிக விபரம்: <a href="https://worldathletics.org/about-iaaf/documents/book-of-rules" target="_blank" rel="noopener">World Athletics – Book of Rules</a></p>
    <div class="sec-t">${ico('flag')} பாதுகாப்பு</div>
    <ul><li>பயிற்சிக்கு முன் Warm-up, பின் Cool-down.</li><li>எறிதல், பாய்தல் பயிற்சிகள் ஆசிரியர் மேற்பார்வையில் மட்டும்.</li><li>காயம், தலைச்சுற்று என்றால் உடனே ஆசிரியருக்குச் சொல்லவும். அவசர அம்புலன்ஸ்: 1990 (Suwa Seriya).</li></ul>
  </section></div>`;
}

/* ---------- staff: dashboard ---------- */
function pDash() {
  setTimeout(() => { if (route() !== 'dash') return; app.insertAdjacentHTML('afterbegin', spSlider('dash', true)); spBindSliders(); $$('.spsl [data-spo]', app).forEach(e => spHit(e.dataset.spo, 'view')); }, 0);
  const st = Object.values(S.db.students), ints = Object.keys(S.db.interests).length;
  const cons = Object.values(S.db.priv).filter(p => p.consent).length;
  const ath = athletes(), withNo = ath.filter(s => s.comp_no).length;
  const t = totals();
  const pend = []; AGES.forEach(ag => ['B', 'G'].forEach(g => { const l = eventsFor(ag, g).filter(c => !isFilled(evKey(ag, g, c))); if (l.length) pend.push([ag, g, l]); }));
  const evInt = {}; Object.values(S.db.interests).forEach(i => (i.events || []).concat(i.games || []).forEach(c => evInt[c] = (evInt[c] || 0) + 1));
  const top = Object.entries(evInt).sort((a, b) => b[1] - a[1]).slice(0, 8); const mx = Math.max(1, ...top.map(x => x[1]));
  const dq = st.filter(s => ageOf(s).bad || !/^\d{5}$/.test(s.index_no));
  app.innerHTML = `<div class="h"><h2>Dashboard</h2>${LIVE ? '<button class="btn line sm" id="rf" type="button">↻ புதுப்பி</button>' : '<span class="tag warn">DEMO mode: data இந்த device-இல் மட்டும்</span>'}</div>
  ${LIVE && !st.length ? `<div class="card" style="border:2px solid var(--bad);margin-bottom:12px"><b style="color:var(--bad)">மாணவர் பட்டியல் load ஆகவில்லை.</b>${S.loadErr ? `<div class="small" style="font-family:monospace;color:var(--bad)">பிழை: ${esc(S.loadErr)}</div>` : ''}<div class="small">Supabase-இல் students-seed.sql run செய்யப்பட்டதா என்றும், இந்த login (${esc(ROLE_TA[S.role])}) Authentication → Users-இல் சரியான email-உடன் உள்ளதா என்றும் சரிபார்க்கவும். பின் ↻ புதுப்பி அழுத்தவும்.</div></div>` : ''}
  <div class="grid g4">
    <div class="kpi"><span>Ruby Points</span><b>${t.all}</b></div>
    <div class="kpi alt"><span>மாணவர்கள்</span><b>${st.length}</b><span class="small muted">Boys ${st.filter(s => s.gender === 'B').length} · Girls ${st.filter(s => s.gender === 'G').length}</span></div>
    <a class="kpi alt" href="#formsadmin" style="text-decoration:none;color:inherit"><span>விருப்பப் படிவங்கள்</span><b>${ints}</b><span class="small muted">Online அனுமதி ${Object.values(S.db.priv).filter(p => p.consent_online).length}</span></a>
    ${can('private') ? `<div class="kpi alt"><span>Consent கிடைத்தது</span><b>${cons}</b></div>` : ''}
    <div class="kpi alt"><span>DOB சரிபார்ப்பு</span><b>${st.filter(s => s.dob_ok).length}</b><span class="small muted">DOB உள்ளவை ${st.filter(s => s.dob && !ageOf(s).bad).length} / ${st.length}</span></div>
    <div class="kpi alt"><span>தெரிவான வீரர்கள்</span><b>${ath.length}</b><span class="small muted">Number உள்ளவர்கள் ${withNo}</span></div>
  </div>
  <div class="grid g2" style="margin-top:12px">
    <section class="card"><div class="sec-t" style="margin-top:0">⚠ இன்னும் தெரிவு செய்யப்படாதவை <span class="tag bad">${pendingCount()}</span></div>
      ${pend.length ? pend.map(([ag, g, l]) => `<div style="margin:8px 0"><b>${ag} ${GEN_S[g]}</b> <span class="muted small">(${l.length})</span><div class="chips" style="margin-top:4px">${l.map(c => `<a class="tag warn" href="#select" data-ag="${ag}" data-g="${g}" data-c="${c}">${esc(EV[c].ta)}</a>`).join('')}</div></div>`).join('') : '<div class="empty">எல்லா போட்டிகளுக்கும் தெரிவு முடிந்தது ✓</div>'}
    </section>
    <section class="card"><div class="sec-t" style="margin-top:0">அதிக விருப்பம் உள்ளவை</div>
      ${top.length ? top.map(([c, v]) => `<div style="margin:6px 0"><div class="row" style="justify-content:space-between"><span>${esc(EV[c]?.ta || GAMES[c]?.ta || c)}</span><b>${v}</b></div><div class="bar"><i style="width:${v / mx * 100}%"></i></div></div>`).join('') : '<div class="empty">இன்னும் படிவங்கள் வரவில்லை. மாணவர்களிடம் app link-ஐப் பகிருங்கள்.</div>'}
      ${dq.length ? `<div class="sec-t">தரவுச் சிக்கல்கள் <span class="tag bad">${dq.length}</span></div><div class="small">${dq.map(s => `<div>${esc(s.index_no)} · ${esc(s.name)} · ${esc(s.cls)} – ${ageOf(s).bad ? 'பிறந்த திகதி தவறு (' + dobShow(s.dob) + ')' : 'Index No சரிபார்க்கவும்'}</div>`).join('')}</div>` : ''}
    </section>
  </div>`;
  $$('[data-ag]', app).forEach(a => a.addEventListener('click', e => { e.preventDefault(); S.sel = { ...S.sel, ag: a.dataset.ag, g: a.dataset.g, ev: evKey(a.dataset.ag, a.dataset.g, a.dataset.c) }; go('select'); }));
  $('#rf')?.addEventListener('click', async () => { try { await liveLoad(); } catch (e) { } render(); toast('புதுப்பிக்கப்பட்டது'); });
}

/* ---------- staff: students ---------- */
function filteredStudents() {
  const f = S.stu, q = f.q.toLowerCase();
  return Object.values(S.db.students).filter(s => matchStu(s, f.q) && (!f.grade || String(s.grade) === f.grade) && (!f.g || s.gender === f.g) && (!f.ag || ageOf(s).ag === f.ag) && (!f.only || (f.only === 'int' ? S.db.interests[s.index_no] : f.only === 'noint' ? !S.db.interests[s.index_no] : f.only === 'sel' ? (entriesOf(s.index_no).length || squadsOf(s.index_no).length) : f.only === 'nocons' ? !S.db.priv[s.index_no]?.consent : f.only === 'dobno' ? (!s.dob || ageOf(s).bad) : f.only === 'dobunv' ? !s.dob_ok : true)))
    .sort((a, b) => a.grade - b.grade || a.cls.localeCompare(b.cls) || a.name.localeCompare(b.name));
}
function pStudents() {
  const f = S.stu;
  app.innerHTML = `<div class="h"><h2>மாணவர்கள்</h2><div class="row">${can('students') ? '<button class="btn sm" id="add" type="button">+ புதிய மாணவர்</button>' : ''}${can('students') ? `<button class="btn ${S.stu.dobMode ? '' : 'ghost'} sm" id="dobm" type="button">${S.stu.dobMode ? '✓ DOB சரிபார்ப்பு mode' : 'DOB சரிபார்ப்பு'}</button>` : ''}${S.role === 'admin' ? '<button class="btn ghost sm" id="imp" type="button">CSV Import</button>' : ''}${can('contacts') ? '<button class="btn ghost sm" id="vc" type="button">WhatsApp Contacts (.vcf)</button><button class="btn ghost sm" id="cs" type="button">Excel (CSV)</button>' : ''}</div></div>
  <div class="card"><div class="grid g4">
    <input id="q" placeholder="${SEARCH_PH}" value="${esc(f.q)}">
    <select id="gr"><option value="">எல்லா தரங்களும்</option>${Array.from({ length: 13 }, (_, i) => `<option ${f.grade == i + 1 ? 'selected' : ''} value="${i + 1}">தரம் ${i + 1}</option>`).join('')}</select>
    <select id="gn"><option value="">Boys + Girls</option><option value="B" ${f.g === 'B' ? 'selected' : ''}>Boys</option><option value="G" ${f.g === 'G' ? 'selected' : ''}>Girls</option></select>
    <select id="agf"><option value="">எல்லா வயதுப் பிரிவும்</option>${[...AGES, 'YOUNG', 'OVER'].map(a => `<option ${f.ag === a ? 'selected' : ''} value="${a}">${agLabel(a)}</option>`).join('')}</select>
    <select id="on"><option value="">அனைவரும்</option><option value="int" ${f.only === 'int' ? 'selected' : ''}>படிவம் அனுப்பியவர்கள்</option><option value="noint" ${f.only === 'noint' ? 'selected' : ''}>படிவம் அனுப்பாதவர்கள்</option><option value="sel" ${f.only === 'sel' ? 'selected' : ''}>தெரிவானவர்கள்</option><option value="dobunv" ${f.only === 'dobunv' ? 'selected' : ''}>DOB சரிபார்க்காதவர்கள்</option><option value="dobno" ${f.only === 'dobno' ? 'selected' : ''}>DOB இல்லை / தவறு</option>${can('private') ? `<option value="nocons" ${f.only === 'nocons' ? 'selected' : ''}>Consent இல்லாதவர்கள்</option>` : ''}</select>
  </div><div id="cnt" class="muted small" style="margin-top:8px"></div><div class="list" id="sl"></div></div>`;
  const draw = () => {
    const l = filteredStudents(); $('#cnt').textContent = `${l.length} மாணவர்கள்`;
    $('#sl').innerHTML = l.slice(0, 400).map(s => {
      const a = ageOf(s), i = S.db.interests[s.index_no], n = entriesOf(s.index_no).length + squadsOf(s.index_no).length;
      const dob = s.dob ? `DOB ${dobShow(s.dob)}` : 'DOB இல்லை';
      if (S.stu.dobMode) return `<div class="it dobrow" data-dob="${esc(s.index_no)}"><div style="flex:1;min-width:150px"><div class="nm">${esc(s.name)}</div><div class="muted small">${esc(s.index_no)} · ${esc(s.cls)} · ${esc(a.ag)}${a.est ? '?' : ''}${a.bad ? ' · <b style="color:var(--bad)">தவறான திகதி</b>' : ''}</div></div><input type="date" value="${esc(s.dob || '')}" style="max-width:170px" aria-label="Date of birth"><button type="button" class="btn sm ${s.dob_ok ? '' : 'line'}" data-ok>${s.dob_ok ? '✓ சரி' : 'சரி என உறுதி'}</button></div>`;
      return `<button type="button" class="it" data-ix="${esc(s.index_no)}" style="width:100%;border:0;border-bottom:1px solid var(--line);background:none;text-align:left"><div style="flex:1"><div class="nm">${esc(s.name)}</div><div class="muted small">${esc(s.index_no)} · ${esc(s.cls)} · ${GEN_S[s.gender]} · ${dob}${s.dob_ok ? ' <b style="color:var(--ok)">✓</b>' : ''}</div></div><span class="tag ${a.est ? 'grey' : a.bad ? 'bad' : ''}">${esc(a.ag)}${a.est ? '?' : ''}</span>${i ? '<span class="tag ok">படிவம்</span>' : ''}${n ? `<span class="tag">${n} தெரிவு</span>` : ''}${s.comp_no ? `<span class="tag bad">#${esc(s.comp_no)}</span>` : ''}</button>`;
    }).join('') + (l.length > 400 ? '<div class="empty">முதல் 400 மட்டும் — தேடலைக் குறைக்கவும்</div>' : '') || '<div class="empty">யாரும் இல்லை</div>';
    $$('.dobrow', $('#sl')).forEach(r => {
      const st = stu(r.dataset.dob);
      $('[data-ok]', r).addEventListener('click', async () => { const v = $('input', r).value || null; if (!v) return toast('முதலில் பிறந்த திகதியை இடவும்'); const ok = !(st.dob_ok && v === st.dob); await put('students', { ...st, dob: v, dob_ok: ok }); toast(ok ? `${st.name}: DOB உறுதிப்படுத்தப்பட்டது ✓` : 'உறுதிப்படுத்தல் நீக்கப்பட்டது'); draw(); });
      $('input', r).addEventListener('change', async e => { const v = e.target.value || null; if (v === st.dob) return; await put('students', { ...st, dob: v, dob_ok: false }); toast('DOB மாற்றப்பட்டது; இப்போது "சரி என உறுதி" அழுத்தவும்'); draw(); });
    });
  };
  const bind = (id, k) => $(id).addEventListener('input', e => { S.stu[k] = e.target.value; draw(); });
  bind('#q', 'q'); bind('#gr', 'grade'); bind('#gn', 'g'); bind('#agf', 'ag'); bind('#on', 'only'); draw();
  $('#sl').addEventListener('click', e => { const t = e.target.closest('[data-ix]'); if (t) studentModal(t.dataset.ix); });
  $('#add')?.addEventListener('click', () => studentModal(null));
  $('#dobm')?.addEventListener('click', () => { S.stu.dobMode = !S.stu.dobMode; render(); });
  $('#vc')?.addEventListener('click', () => vcf(filteredStudents(), 'students'));
  $('#cs')?.addEventListener('click', () => csv([['Index No', 'Name', 'Class', 'Grade', 'Gender', 'DOB', 'DOB Verified', 'Age Group', 'Competitor No', 'WhatsApp', 'Parent', 'Consent', 'Interests', 'Selected']].concat(filteredStudents().map(s => { const i = S.db.interests[s.index_no] || {}; return [s.index_no, s.name, s.cls, s.grade, GEN_S[s.gender], dobShow(s.dob), s.dob_ok ? 'Yes' : '', ageOf(s).ag, s.comp_no, phoneOf(s.index_no), S.db.priv[s.index_no]?.parent_name || i.parent_name || '', S.db.priv[s.index_no]?.consent ? 'Yes' : '', [...(i.events || []), ...(i.games || [])].map(c => EV[c]?.en || GAMES[c]?.en).join('; '), entriesOf(s.index_no).map(e => evFull(e.ev)).join('; ')]; })), 'Ruby_students.csv'));
  $('#imp')?.addEventListener('click', importCsv);
}
function studentModal(ix) {
  const s = ix ? stu(ix) : { index_no: '', name: '', cls: '', grade: '', gender: 'B', dob: '', comp_no: '' };
  const p = (ix && S.db.priv[ix]) || {}; const i = (ix && S.db.interests[ix]) || null; const a = ageOf(s);
  const edit = can('students'), priv = can('private');
  modal(`<h3>${ix ? esc(s.name) : 'புதிய மாணவர்'}</h3>${ix ? `<div class="muted small">Index ${esc(ix)} · ${esc(agLabel(a.ag))}${a.est ? ' (தரத்திலிருந்து ஊகம் – DOB சேர்க்கவும்)' : ''}${a.bad ? ' · <b style="color:var(--bad)">பிறந்த திகதி தவறு</b>' : ''}</div>` : ''}
  <div class="grid g2">
    <div><label class="f">Index No</label><input id="m_ix" value="${esc(s.index_no)}" ${ix ? 'disabled' : ''}></div>
    <div><label class="f">பெயர்</label><input id="m_nm" value="${esc(s.name)}" ${edit ? '' : 'disabled'}></div>
    <div><label class="f">வகுப்பு</label><input id="m_cl" value="${esc(s.cls)}" ${edit ? '' : 'disabled'}></div>
    <div><label class="f">தரம்</label><input id="m_gr" type="number" min="1" max="13" value="${esc(s.grade)}" ${edit ? '' : 'disabled'}></div>
    <div><label class="f">பால்</label><select id="m_g" ${edit ? '' : 'disabled'}><option value="B" ${s.gender === 'B' ? 'selected' : ''}>Boys</option><option value="G" ${s.gender === 'G' ? 'selected' : ''}>Girls</option></select></div>
    <div><label class="f">பிறந்த திகதி</label><input id="m_dob" type="date" value="${esc(s.dob || '')}" ${edit ? '' : 'disabled'}></div>
    ${edit ? `<div><label class="f">DOB சரிபார்ப்பு</label><select id="m_dok"><option value="">இன்னும் இல்லை</option><option value="1" ${s.dob_ok ? 'selected' : ''}>✓ சரிபார்க்கப்பட்டது</option></select></div>` : ''}
    <div><label class="f">Competitor No</label><input id="m_no" value="${esc(s.comp_no || '')}" ${can('numbers') ? '' : 'disabled'}></div>
    ${priv ? `<div><label class="f">WhatsApp</label><input id="m_wa" value="${esc(p.whatsapp || i?.whatsapp || '')}"></div><div><label class="f">பெற்றோர் பெயர்</label><input id="m_pn" value="${esc(p.parent_name || i?.parent_name || '')}"></div><div><label class="f">Consent</label><select id="m_cs"><option value="">இல்லை</option><option value="1" ${p.consent ? 'selected' : ''}>✓ கையொப்பமிட்ட படிவம் கிடைத்தது</option></select></div>` : ''}
  </div>
  ${priv && p.consent_online ? `<div class="tag ok" style="margin-top:10px">✓ பெற்றோர் online அனுமதி: ${esc(p.consent_name || '')} (${esc(p.relation || '')}) · ${fmtDate(p.consent_at)}</div>${p.emergency ? `<div class="small" style="margin-top:6px"><b>அவசரத் தொடர்பு:</b> ${esc(p.emergency)}</div>` : ''}${p.medicine ? `<div class="small"><b>மருந்துகள்:</b> ${esc(p.medicine)}</div>` : ''}` : ''}
  ${priv ? `<label class="f">Medical / Allergy</label><textarea id="m_md">${esc(p.medical || i?.medical || '')}</textarea>` : ''}
  ${i ? `<div class="sec-t">விருப்பங்கள்</div><div class="chips">${[...(i.events || []).map(c => EV[c]?.ta), ...(i.games || []).map(c => GAMES[c]?.ta), ...(i.duties || []).map(c => DUTIES[c])].filter(Boolean).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>${i.experience ? `<p class="small"><b>அனுபவம்:</b> ${esc(i.experience)}</p>` : ''}` : ix ? '<p class="small muted">விருப்பப் படிவம் இன்னும் இல்லை</p>' : ''}
  ${ix && can('select') ? '<div id="m_sel"></div>' : ''}
  ${ix && !can('select') ? `<div class="sec-t">தெரிவுகள்</div>${entriesOf(ix).map(e => `<span class="tag" style="margin:2px">${esc(evFull(e.ev))} · ${esc(e.slot)}</span>`).join('') || ''}${squadsOf(ix).map(q => `<span class="tag" style="margin:2px">${esc(GAMES[q.game]?.ta)} · ${esc(q.role)}</span>`).join('')}${!entriesOf(ix).length && !squadsOf(ix).length ? '<span class="muted small">இல்லை</span>' : ''}` : ''}
  <div class="row" style="margin-top:16px">${edit || can('numbers') ? '<button class="btn" id="m_sv" type="button">Save</button>' : ''}${ix ? `<button class="btn ghost" id="m_card" type="button">Athlete Card (A4)</button><button class="btn ghost" id="m_cons" type="button">Consent Form (A4)</button>${s.comp_no ? '<button class="btn ghost" id="m_bib" type="button">Bib (A4)</button>' : ''}` : ''}${ix && S.role === 'admin' ? '<button class="btn danger" id="m_del" type="button">நீக்கு</button>' : ''}<button class="btn line" data-close type="button">மூடு</button></div>`, (b, close) => {
    if (ix && can('select')) drawStudentSel(ix, $('#m_sel', b));
    $('#m_sv', b)?.addEventListener('click', async () => {
      const nix = ix || $('#m_ix', b).value.trim();
      if (!/^\d{3,6}$/.test(nix)) return toast('Index No சரியில்லை');
      if (!ix && stu(nix)) return toast('இந்த Index No ஏற்கனவே உள்ளது');
      const no = $('#m_no', b).value.trim();
      if (no && Object.values(S.db.students).some(x => x.comp_no === no && x.index_no !== nix)) return toast(`Number ${no} வேறொருவருக்கு ஏற்கனவே உள்ளது`, 3500);
      const row = { ...s, index_no: nix, name: $('#m_nm', b).value.trim(), cls: $('#m_cl', b).value.trim(), grade: +$('#m_gr', b).value || null, gender: $('#m_g', b).value, dob: $('#m_dob', b).value || null, comp_no: no, dob_ok: edit ? !!$('#m_dok', b).value : !!s.dob_ok };
      if (!row.name) return toast('பெயர் தேவை');
      try {
        await put('students', row);
        if (priv) await put('priv', { ...p, index_no: nix, whatsapp: $('#m_wa', b).value.trim(), parent_name: $('#m_pn', b).value.trim(), consent: !!$('#m_cs', b).value, medical: $('#m_md', b).value.trim() });
        toast('Save செய்யப்பட்டது ✓'); close(); render();
      } catch (e) { }
    });
    $('#m_card', b)?.addEventListener('click', () => printDoc('card', [ix]));
    $('#m_cons', b)?.addEventListener('click', () => printDoc('consent', [ix]));
    $('#m_bib', b)?.addEventListener('click', () => printDoc('bib', [ix]));
    $('#m_del', b)?.addEventListener('click', () => confirmBox(`${s.name} (${ix})-ஐ நீக்கவா? அவரின் தெரிவுகளும் நீக்கப்படும். இதை மீட்க முடியாது.`, async () => {
      for (const e of entriesOf(ix)) await del('entries', e.id);
      for (const q of squadsOf(ix)) await del('squads', q.id);
      await del('students', ix); close(); render(); toast('நீக்கப்பட்டது');
    }));
  });
}
function drawStudentSel(ix, box) {
  if (!box) return;
  const s = stu(ix), a = ageOf(s), g = s.gender, it = S.db.interests[ix] || {};
  const evs = AGES.includes(a.ag) ? eventsFor(a.ag, g) : [];
  const mine = new Set(entriesOf(ix).map(e => e.ev)); const sq = new Set(squadsOf(ix).map(q => q.game));
  const chip = (k, label, on, star, data) => `<button type="button" class="chip ${on ? 'on' : ''}" ${data}="${esc(k)}" style="min-height:40px;padding:6px 10px">${on ? '✓ ' : ''}${esc(label)}${star ? ' <span class="star">★</span>' : ''}</button>`;
  box.innerHTML = `<div class="sec-t">${ico('stop')} தெரிவு செய் (Select) <span class="tag ${indivCount(ix) >= set('maxInd') ? 'bad' : 'grey'}">தனிநபர் ${indivCount(ix)}/${set('maxInd')}</span></div>
   ${evs.length ? SEL_GROUPS.map(([id, t, ic, fn]) => { const l = evs.filter(fn); return l.length ? `<div class="small muted" style="margin:8px 0 4px">${t}</div><div class="chips">${l.map(c => chip(evKey(a.ag, g, c), EV[c].en, mine.has(evKey(a.ag, g, c)), (it.events || []).includes(c), 'data-sev')).join('')}</div>` : ''; }).join('') : `<div class="small muted">${esc(agLabel(a.ag))}: இவருக்கு athletics போட்டிகள் இல்லை${a.est ? ' (வயது ஊகம்; DOB சேர்க்கவும்)' : ''}.</div>`}
   <div class="small muted" style="margin:8px 0 4px">Team Games (${esc(a.ag)})</div><div class="chips">${gamesFor(g, a.ag).map(k => chip(k, GAMES[k].en, sq.has(k), (it.games || []).includes(k), 'data-sgm')).join('') || '<span class="muted small">இந்த வயதுக்கு இல்லை</span>'}</div>
   <p class="small muted">தொட்டால் தெரிவு / நீக்கம். ★ = மாணவர் விரும்பியது.</p>`;
  $$('[data-sev]', box).forEach(b => b.addEventListener('click', async () => { b.disabled = true; const k = b.dataset.sev; if (mine.has(k)) await unselect(ix, k); else await selectInto(ix, k); drawStudentSel(ix, box); renderChrome(); }));
  $$('[data-sgm]', box).forEach(b => b.addEventListener('click', async () => { b.disabled = true; await toggleSquad(ix, b.dataset.sgm, g, a.ag); drawStudentSel(ix, box); }));
}
function confirmBox(msg, yes) { modal(`<h3>உறுதிப்படுத்தவும்</h3><p>${esc(msg)}</p><div class="row"><button class="btn danger" id="cy" type="button">ஆம்</button><button class="btn line" data-close type="button">இல்லை</button></div>`, (b, close) => $('#cy', b).addEventListener('click', () => { close(); yes(); })); }
function importCsv() {
  modal(`<h3>CSV Import</h3><p class="small muted">Columns: index_no, name, class, grade, gender (B/G), dob (YYYY-MM-DD). Excel-இல் "Save as CSV". உள்ள Index No-கள் update ஆகும்.</p><input type="file" id="cf" accept=".csv,text/csv"><div id="cp" class="small" style="margin:8px 0"></div><div class="row"><button class="btn" id="cgo" type="button" disabled>Import</button><button class="btn line" data-close type="button">மூடு</button></div>`, (b, close) => {
    let rows = [];
    $('#cf', b).addEventListener('change', async e => {
      const t = await e.target.files[0].text(); const lines = t.replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
      const parse = l => { const o = []; let c = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"' && l[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; } else if (ch === '"') q = true; else if (ch === ',') { o.push(c); c = ''; } else c += ch; } o.push(c); return o.map(x => x.trim()); };
      const hd = parse(lines[0]).map(h => h.toLowerCase());
      const ix = n => hd.indexOf(n);
      rows = lines.slice(1).map(parse).map(r => ({ index_no: r[ix('index_no')], name: r[ix('name')], cls: r[ix('class')] || '', grade: +r[ix('grade')] || null, gender: (r[ix('gender')] || '').toUpperCase().startsWith('G') ? 'G' : 'B', dob: r[ix('dob')] || null })).filter(r => /^\d{3,6}$/.test(r.index_no || '') && r.name);
      $('#cp', b).textContent = `${rows.length} சரியான வரிசைகள் கண்டுபிடிக்கப்பட்டன`; $('#cgo', b).disabled = !rows.length;
    });
    $('#cgo', b).addEventListener('click', async () => {
      $('#cgo', b).disabled = true;
      if (LIVE) { const up = rows.map(r => ({ ...r, comp_no: stu(r.index_no)?.comp_no || '' })); for (let i = 0; i < up.length; i += 300) { const { error } = await sb.from('students').upsert(up.slice(i, i + 300)); if (error) { toast(error.message); return; } } up.forEach(r => S.db.students[r.index_no] = r); }
      else { rows.forEach(r => S.db.students[r.index_no] = { ...stu(r.index_no), ...r, comp_no: stu(r.index_no)?.comp_no || '' }); logDemo(`import ${rows.length}`); demoSave(); }
      toast(`${rows.length} மாணவர்கள் import செய்யப்பட்டனர்`); close(); render();
    });
  });
}

/* ---------- staff: selection ---------- */
function perfNum(v, kind) {
  v = String(v || '').trim(); if (!v) return null;
  if (kind === 'field') { const n = parseFloat(v.replace(',', '.')); return isNaN(n) ? null : n; }
  const p = v.split(':').map(x => parseFloat(x.replace(',', '.'))); if (p.some(isNaN)) return null;
  return p.reduce((a, x) => a * 60 + x, 0);
}
const SEL_GROUPS = [
  ['track', 'Track – ஓட்டம்', 'run', c => EV[c].k === 'track'],
  ['jump', 'Jumps – பாய்தல்', 'field', c => ['F1', 'F2', 'F3'].includes(c)],
  ['throw', 'Throws – எறிதல்', 'field', c => ['F4', 'F5', 'F6'].includes(c)],
  ['relay', 'Relay – அஞ்சல் ஓட்டம்', 'relay', c => EV[c].k === 'relay'],
  ['road', 'Road Race – வீதி ஓட்டம்', 'road', c => EV[c].k === 'road']
];
function pSelect() {
  const sel = S.sel;
  const evs = eventsFor(sel.ag, sel.g);
  if (sel.ev && (!evs.includes(evParse(sel.ev).c) || evParse(sel.ev).ag !== sel.ag || evParse(sel.ev).g !== sel.g)) sel.ev = null;
  const nInt = c => Object.values(S.db.interests).filter(i => (i.events || []).includes(c) && stu(i.index_no) && stu(i.index_no).gender === sel.g && (c === 'RR' ? ['U16', 'U18', 'U20'].includes(ageOf(stu(i.index_no)).ag) : ageOf(stu(i.index_no)).ag === sel.ag)).length;
  const card = c => { const k = evKey(sel.ag, sel.g, c); const n = Object.values(S.db.entries).filter(e => e.ev === k).length; const f = isFilled(k); const mx = isRelay(c) ? 6 : slotsFor(c).length;
    return `<button type="button" class="ev ${k === sel.ev ? 'sel' : ''}" data-ev="${k}"><span class="nm">${esc(EV[c].en)}</span><span>${f ? '<span class="tag ok">✓ ' + n + '/' + mx + '</span>' : '<span class="tag warn">' + n + '/' + mx + '</span>'} <span class="tag grey">★ ${nInt(c)}</span></span></button>`; };
  const games = gamesFor(sel.g, sel.ag);
  const gameCard = g => { const sq = Object.values(S.db.squads).filter(q => q.game === g && q.gender === sel.g && q.age === sel.ag); const size = set('squad')[g] || 12; const ni = Object.values(S.db.interests).filter(i => (i.games || []).includes(g) && stu(i.index_no)?.gender === sel.g && ageOf(stu(i.index_no)).ag === sel.ag).length;
    return `<button type="button" class="ev" data-game="${g}" style="border-left:5px solid ${GAMES[g].c}"><span class="nm" style="display:flex;gap:6px;align-items:center"><span style="color:${GAMES[g].c}">${ico(g)}</span>${esc(GAMES[g].en)}</span><span><span class="tag ${sq.length >= size ? 'ok' : 'warn'}">${sq.length}/${size}</span> <span class="tag grey">★ ${ni}</span></span></button>`; };
  const total = evs.length, done = evs.filter(c => isFilled(evKey(sel.ag, sel.g, c))).length;
  app.innerHTML = `<div class="h"><h2>தெரிவு (Selection)</h2><div class="row"><button class="btn ghost sm" id="pe" type="button">Entry Sheet (A4)</button></div></div>
  <div class="card selhead"><div class="row">${AGES.map(a => `<button type="button" class="btn sm ${a === sel.ag ? '' : 'line'}" data-ag="${a}">${a}</button>`).join('')}<span style="width:6px"></span>${['B', 'G'].map(g => `<button type="button" class="btn sm ${g === sel.g ? '' : 'line'}" data-g="${g}">${GEN_S[g]}</button>`).join('')}</div>
  <div class="muted small" style="margin-top:8px"><b>${sel.ag} ${GEN_S[sel.g]}</b>: ${done}/${total} போட்டிகளுக்குத் தெரிவு முடிந்தது · ★ = விருப்பப் படிவத்தில் தெரிவித்தோர் · போட்டியைத் தொட்டால் மாணவர் பட்டியல் திறக்கும்</div></div>
  ${SEL_GROUPS.map(([id, t, ic, fn]) => { const l = evs.filter(fn); return l.length ? `<div class="sec-t">${ico(ic)} ${t} <span class="tag grey">${l.length}</span></div><div class="evgrid">${l.map(card).join('')}</div>${sel.ev && l.includes(evParse(sel.ev).c) ? '<div id="evp"></div>' : ''}` : ''; }).join('')}
  <div class="sec-t">${ico('trophy')} Team Games – குழு விளையாட்டுகள் <span class="tag grey">${games.length}</span></div>
  <div class="evgrid">${games.map(gameCard).join('') || `<div class="muted small">${sel.ag} ${GEN_S[sel.g]}-க்கு குழு விளையாட்டுகள் இல்லை</div>`}</div>`;
  $$('[data-ag]', app).forEach(b => b.addEventListener('click', () => { sel.ag = b.dataset.ag; sel.ev = null; render(); }));
  $$('[data-g]', app).forEach(b => b.addEventListener('click', () => { sel.g = b.dataset.g; sel.ev = null; render(); }));
  $$('[data-ev]', app).forEach(b => b.addEventListener('click', () => { sel.ev = sel.ev === b.dataset.ev ? null : b.dataset.ev; S.sel.q = ''; render(); const p = $('#evp'); if (p) setTimeout(() => p.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }));
  $$('[data-game]', app).forEach(b => b.addEventListener('click', () => { S.team = { game: b.dataset.game, g: sel.g, ag: sel.ag }; go('teams'); }));
  $('#pe').addEventListener('click', () => printDoc('entry', [sel.ag, sel.g]));
  if (sel.ev && $('#evp')) drawEventPanel();
}
/* select / unselect one student for one event (used by the student window) */
async function selectInto(ix, k) {
  const { c } = evParse(k), slots = slotsFor(c);
  const ents = Object.values(S.db.entries).filter(e => e.ev === k);
  if (ents.some(e => e.index_no === ix)) return true;
  if (!isRelay(c) && c !== 'RR' && indivCount(ix) >= set('maxInd')) { toast(`ஏற்கனவே ${set('maxInd')} தனிநபர் போட்டிகளில் உள்ளார்`, 3500); return false; }
  const used = new Set(ents.map(e => e.slot)); const free = slots.find(sl => !used.has(sl));
  if (!free) { toast(`${EV[c].en}: ${slots.length} இடங்களும் நிரம்பிவிட்டன`, 3500); return false; }
  await put('entries', { id: k + '#' + free, ev: k, slot: free, index_no: ix, rec_by: S.role, at: nowIso() }); return true;
}
async function unselect(ix, k) { const e = Object.values(S.db.entries).find(x => x.ev === k && x.index_no === ix); if (e) await del('entries', e.id); }
async function toggleSquad(ix, game, g, ag) {
  const q = Object.values(S.db.squads).find(x => x.index_no === ix && x.game === game && x.gender === g);
  if (q) return del('squads', q.id);
  return put('squads', { id: `${game}|${g}|${ag}#${ix}`, game, gender: g, age: ag, index_no: ix, role: 'P', rec_by: S.role, at: nowIso() });
}
function poolFor(k) {
  const { ag, g, c } = evParse(k);
  return Object.values(S.db.students).filter(s => s.gender === g && (c === 'RR' ? ['U16', 'U18', 'U20'].includes(ageOf(s).ag) : ageOf(s).ag === ag));
}
function drawEventPanel() {
  const k = S.sel.ev, { c } = evParse(k), kind = EV[c].k, slots = slotsFor(c);
  const ents = Object.values(S.db.entries).filter(e => e.ev === k);
  const bySlot = Object.fromEntries(ents.map(e => [e.slot, e.index_no]));
  const pool = poolFor(k);
  const tr = ix => S.db.trials[k + '#' + ix];
  const best = ix => tr(ix)?.best ?? null;
  const interested = ix => (S.db.interests[ix]?.events || []).includes(c);
  const lower = kind !== 'field';
  const ranked = pool.filter(s => best(s.index_no) != null).sort((a, b) => lower ? best(a.index_no) - best(b.index_no) : best(b.index_no) - best(a.index_no));
  const rank = Object.fromEntries(ranked.map((s, i) => [s.index_no, i + 1]));
  const q = S.sel.q.toLowerCase();
  const list = pool.filter(s => matchStu(s, q)).sort((a, b) => (rank[a.index_no] || 999) - (rank[b.index_no] || 999) || (interested(b.index_no) - interested(a.index_no)) || a.name.localeCompare(b.name));
  const ph = kind === 'field' ? 'மீ' : 'sec / m:ss';
  $('#evp').innerHTML = `<div class="card" style="margin-top:12px">
    <div class="h" style="margin-top:0"><div><h2 style="font-size:22px">${esc(evFull(k))}</h2><div class="muted small">${kind === 'field' ? 'அதிக தூரம் சிறந்தது' : 'குறைந்த நேரம் சிறந்தது'} · Pool ${pool.length} · விருப்பம் ★ ${pool.filter(s => interested(s.index_no)).length}</div></div>
    <div class="row"><button class="btn ghost sm" id="pt" type="button">Trial Sheet (A4)</button>${can('contacts') ? '<button class="btn ghost sm" id="inv" type="button">★ விருப்பமுள்ளோர் Contacts (.vcf)</button>' : ''}</div></div>
    ${!isRelay(c) ? (() => { const mn = +set('minSel') || 4, mx = slots.length, sel = ents.slice().sort((a, b) => (rank[a.index_no] || 999) - (rank[b.index_no] || 999)); return `<div class="row" style="justify-content:space-between;margin-bottom:6px"><div><b>தெரிவானோர்</b> <span class="tag ${ents.length < mn ? 'warn' : 'ok'}">${ents.length}/${mx}</span> <span class="muted small">குறைந்தது ${mn}, அதிகபட்சம் ${mx}</span></div><button class="btn sm" id="auto" type="button">Trial rank-படி தெரிவு செய் (${mx} வரை)</button></div>
    <div class="chips">${sel.map(e => { const st = stu(e.index_no); return st ? `<span class="chip on" style="min-height:38px">${rank[e.index_no] ? '#' + rank[e.index_no] + ' ' : ''}${esc(st.name)} <span class="muted small">${esc(st.cls)}</span></span>` : ''; }).join('') || '<span class="muted">இன்னும் யாரும் இல்லை</span>'}</div>
    <p class="small muted">விருப்பப் படிவம் அனுப்பாதவர்களையும் தெரிவு செய்யலாம். ★ = படிவத்தில் இந்தப் போட்டியை விரும்பியவர்.</p>`; })() : `<div class="slots">${slots.map(sl => { const s = stu(bySlot[sl]); return `<div class="slot ${s ? 'f' : ''}"><div class="k">${SLOT_TA[sl]}</div><div>${s ? esc(s.name) + ` <span class="muted small">${esc(s.cls)}</span>` : '<span class="muted">—</span>'}</div></div>`; }).join('')}</div>`}
    <div class="row" style="margin:12px 0 4px"><input id="pq" placeholder="${SEARCH_PH}" value="${esc(S.sel.q)}" style="max-width:340px" enterkeyhint="done"><span class="muted small">சுட்டெண்ணை இட்டு Enter = நேரடியாகத் தெரிவு · Trial: ${ph} · ${isRelay(c) ? 'Slot-ஐத் தொட்டுத் தெரிவு செய்யவும்' : '"தெரிவு" பொத்தானைத் தொடவும்'}</span></div>
    <div class="list pool">${list.slice(0, 150).map(s => { const t = tr(s.index_no) || {}; const cnt = indivCount(s.index_no); return `<div class="it" data-ix="${esc(s.index_no)}">
      <div style="flex:1;min-width:150px"><div class="nm">${rank[s.index_no] ? `<span class="tag bad">#${rank[s.index_no]}</span> ` : ''}${esc(s.name)} ${interested(s.index_no) ? '<span class="star">★</span>' : ''}</div><div class="muted small">${esc(s.cls)} · ${esc(s.index_no)} · ${s.dob ? 'DOB ' + dobShow(s.dob) + (s.dob_ok ? ' ✓' : '') : 'DOB இல்லை'}${!isRelay(c) && c !== 'RR' ? ` · தனிநபர் ${cnt}/${set('maxInd')}` : ''}</div></div>
      <div class="tri">${['t1', 't2', 't3'].map(f => `<input data-f="${f}" value="${esc(t[f] || '')}" placeholder="${f.toUpperCase()}" aria-label="Trial ${f}">`).join('')}</div>
      <div style="min-width:62px;text-align:right"><b>${best(s.index_no) != null ? esc(t.best_text || best(s.index_no)) : ''}</b></div>
      <div class="row" style="gap:4px">${isRelay(c) ? slots.map(sl => `<button type="button" class="sbtn ${bySlot[sl] === s.index_no ? 'on' : ''}" data-slot="${sl}">${sl}</button>`).join('') : `<button type="button" class="sbtn ${ents.some(e => e.index_no === s.index_no) ? 'on' : ''}" data-tog style="min-width:96px">${ents.some(e => e.index_no === s.index_no) ? '✓ தெரிவு' : '+ தெரிவு'}</button>`}</div></div>`; }).join('') || '<div class="empty">இந்தப் பிரிவில் மாணவர்கள் இல்லை</div>'}</div>
    ${list.length > 150 ? '<div class="muted small">முதல் 150 காட்டப்படுகிறது; தேடலைப் பயன்படுத்தவும்.</div>' : ''}</div>`;
  $('#pq').addEventListener('input', e => { S.sel.q = e.target.value; const pos = e.target.selectionStart; drawEventPanel(); const n = $('#pq'); n.focus(); n.setSelectionRange(pos, pos); });
  $('#pq').addEventListener('keydown', async e => {
    if (e.key !== 'Enter') return; e.preventDefault();
    const v = e.target.value.trim(); const hit = /^\d{3,6}$/.test(v) ? stu(v) : (list.length === 1 ? list[0] : null);
    if (!hit) return toast(/^\d+$/.test(v) ? 'இந்தச் சுட்டெண் பட்டியலில் இல்லை' : 'ஒருவரை மட்டும் காட்டும் வரை தேடவும்');
    if (!pool.includes(hit)) return toast(`${hit.name}: இந்தப் போட்டியின் வயது / பால் பிரிவில் இல்லை (${ageOf(hit).ag} ${GEN_S[hit.gender]})`, 4000);
    if (isRelay(c)) { S.sel.q = hit.index_no; drawEventPanel(); return toast('Relay: runner இடத்தைத் தொட்டுத் தெரிவு செய்யவும்'); }
    if (ents.some(x => x.index_no === hit.index_no)) return toast(`${hit.name} ஏற்கனவே தெரிவாகியுள்ளார்`);
    if (await selectInto(hit.index_no, k)) toast(`✓ ${hit.name} தெரிவு செய்யப்பட்டார்`);
    S.sel.q = ''; drawEventPanel(); renderChrome(); const n = $('#pq'); n && n.focus();
  });
  $('#pt').addEventListener('click', () => printDoc('trial', [k]));
  $('#auto')?.addEventListener('click', async () => {
    if (!ranked.length) return toast('முதலில் trial பெறுபேறுகளை இடவும்');
    let added = 0, skipped = 0; const taken = new Set(ents.map(e => e.index_no)); const used = new Set(ents.map(e => e.slot));
    for (const s2 of ranked) {
      if (taken.has(s2.index_no)) continue;
      const free = slots.find(sl => !used.has(sl)); if (!free) break;
      if (c !== 'RR' && indivCount(s2.index_no) >= set('maxInd')) { skipped++; continue; }
      await put('entries', { id: k + '#' + free, ev: k, slot: free, index_no: s2.index_no, rec_by: S.role, at: nowIso() });
      used.add(free); taken.add(s2.index_no); added++;
    }
    toast(`${added} பேர் தெரிவு செய்யப்பட்டனர்${skipped ? ` · ${skipped} பேர் ஏற்கனவே ${set('maxInd')} போட்டிகளில் உள்ளதால் விடப்பட்டனர்` : ''}`, 4000);
    drawEventPanel(); renderChrome();
  });
  $('#inv')?.addEventListener('click', () => vcf(pool.filter(s => interested(s.index_no)), `${EV[c].en} ${evParse(k).ag} ${GEN_S[evParse(k).g]} trials`));
  $$('.pool .it').forEach(row => {
    const ix = row.dataset.ix;
    $$('input[data-f]', row).forEach(inp => inp.addEventListener('change', async () => {
      const old = tr(ix) || {}; const t = { ...old, id: k + '#' + ix, ev: k, index_no: ix };
      $$('input[data-f]', row).forEach(x => t[x.dataset.f] = x.value.trim());
      const nums = ['t1', 't2', 't3'].map(f => ({ v: t[f], n: perfNum(t[f], kind) })).filter(x => x.n != null);
      const b = nums.length ? nums.reduce((a, x) => (lower ? x.n < a.n : x.n > a.n) ? x : a) : null;
      t.best = b ? b.n : null; t.best_text = b ? b.v : ''; t.rec_by = S.role; t.at = nowIso();
      try { if (!t.t1 && !t.t2 && !t.t3) await del('trials', t.id); else await put('trials', t); drawEventPanel(); } catch (e) { }
    }));
    $('[data-tog]', row)?.addEventListener('click', async () => {
      const mine = ents.find(e => e.index_no === ix);
      if (mine) { await del('entries', mine.id); return drawEventPanel(); }
      const free = slots.find(sl => !bySlot[sl]);
      if (!free) return toast(`அதிகபட்சம் ${slots.length} பேர் ஏற்கனவே தெரிவாகிவிட்டனர்`);
      if (c !== 'RR' && indivCount(ix) >= set('maxInd')) return toast(`${stu(ix).name} ஏற்கனவே ${set('maxInd')} தனிநபர் போட்டிகளில் உள்ளார்`, 3500);
      await put('entries', { id: k + '#' + free, ev: k, slot: free, index_no: ix, rec_by: S.role, at: nowIso() });
      drawEventPanel(); renderChrome();
    });
    $$('[data-slot]', row).forEach(btn => btn.addEventListener('click', async () => {
      const sl = btn.dataset.slot, id = k + '#' + sl;
      if (bySlot[sl] === ix) { await del('entries', id); return drawEventPanel(); }
      const already = ents.find(e => e.index_no === ix);
      if (!isRelay(c) && c !== 'RR' && !already && sl !== 'R' && indivCount(ix) >= set('maxInd')) return toast(`${stu(ix).name} ஏற்கனவே ${set('maxInd')} தனிநபர் போட்டிகளில் உள்ளார்`, 3500);
      if (already) await del('entries', already.id);
      await put('entries', { id, ev: k, slot: sl, index_no: ix, rec_by: S.role, at: nowIso() });
      drawEventPanel(); renderChrome();
    }));
  });
}

/* ---------- staff: team games ---------- */
function pTeams() {
  const T = S.team; const avail = gamesFor(T.g);
  if (!avail.includes(T.game)) T.game = avail[0];
  const ages = gameAgesOf(T.game, T.g); if (!ages.includes(T.ag)) T.ag = ages[0];
  const G = GAMES[T.game], size = set('squad')[T.game] || 12;
  const key = `${T.game}|${T.g}|${T.ag}`;
  const sq = Object.values(S.db.squads).filter(q => q.game === T.game && q.gender === T.g && q.age === T.ag);
  const inSq = new Set(sq.map(q => q.index_no));
  const pool = Object.values(S.db.students).filter(s => s.gender === T.g && ageOf(s).ag === T.ag && !inSq.has(s.index_no));
  const intd = s => (S.db.interests[s.index_no]?.games || []).includes(T.game);
  pool.sort((a, b) => intd(b) - intd(a) || b.grade - a.grade || a.name.localeCompare(b.name));
  app.innerHTML = `<div class="h"><h2>Team Games</h2><div class="row"><button class="btn ghost sm" id="ps" type="button">Squad Sheet (A4)</button>${can('contacts') ? '<button class="btn ghost sm" id="sv" type="button">Squad Contacts (.vcf)</button><button class="btn ghost sm" id="iv" type="button">★ விருப்பமுள்ளோர் (.vcf)</button>' : ''}</div></div>
  <div class="card"><div class="row">${['B', 'G'].map(g => `<button type="button" class="btn sm ${g === T.g ? '' : 'line'}" data-g="${g}">${GEN_S[g]}</button>`).join('')}${ages.map(a => `<button type="button" class="btn sm ${a === T.ag ? '' : 'line'}" data-tg="${a}">${a}</button>`).join('')}</div>
  <div class="chips" style="margin-top:12px">${avail.map(k => `<button type="button" class="chip ${k === T.game ? 'on' : ''}" data-game="${k}" style="color:${GAMES[k].c}">${ico(k)}<span style="color:var(--ink)">${GAMES[k].ta}</span></button>`).join('')}</div></div>
  <div class="grid g2" style="margin-top:12px">
   <section class="card"><div class="sec-t" style="margin-top:0;color:${G.c}">${ico(T.game)} <span style="color:var(--ink)">${G.en} · ${T.ag} ${GEN_S[T.g]}</span> <span class="tag ${sq.length > size ? 'bad' : sq.length === size ? 'ok' : 'warn'}">${sq.length}/${size}</span></div>
     <div class="list">${sq.sort((a, b) => ({ C: 0, VC: 1, P: 2, R: 3 }[a.role] - { C: 0, VC: 1, P: 2, R: 3 }[b.role])).map(q => { const s = stu(q.index_no); return s ? `<div class="it" data-id="${esc(q.id)}"><div style="flex:1"><div class="nm">${esc(s.name)}</div><div class="muted small">${esc(s.cls)} · ${esc(s.index_no)}</div></div><select data-role style="max-width:150px"><option value="P" ${q.role === 'P' ? 'selected' : ''}>Player</option><option value="C" ${q.role === 'C' ? 'selected' : ''}>Captain</option><option value="VC" ${q.role === 'VC' ? 'selected' : ''}>Vice Captain</option><option value="R" ${q.role === 'R' ? 'selected' : ''}>Reserve</option></select><button type="button" class="btn danger sm" data-rm>✕</button></div>` : ''; }).join('') || '<div class="empty">இன்னும் யாரும் இல்லை → வலது பக்கத்திலிருந்து சேர்க்கவும்</div>'}</div></section>
   <section class="card"><div class="sec-t" style="margin-top:0">சேர்க்க (★ = விருப்பம்)</div><input id="tq" placeholder="${SEARCH_PH}" enterkeyhint="done"><div class="muted small" style="margin:4px 0">சுட்டெண்ணை இட்டு Enter = நேரடியாகச் சேர்</div><div class="list" id="tp" style="max-height:60vh;overflow:auto"></div></section>
  </div>`;
  const drawPool = () => { const q = $('#tq').value; $('#tp').innerHTML = pool.filter(s => matchStu(s, q)).slice(0, 120).map(s => `<div class="it"><div style="flex:1"><div class="nm">${esc(s.name)} ${intd(s) ? '<span class="star">★</span>' : ''}</div><div class="muted small">${esc(s.cls)} · ${esc(ageOf(s).ag)}</div></div><button type="button" class="btn sm" data-add="${esc(s.index_no)}">+ சேர்</button></div>`).join('') || '<div class="empty">யாரும் இல்லை</div>'; };
  $('#tq').addEventListener('input', drawPool); drawPool();
  $('#tq').addEventListener('keydown', async e => {
    if (e.key !== 'Enter') return; e.preventDefault();
    const v = e.target.value.trim(); const l = pool.filter(s => matchStu(s, v)); const hit = /^\d{3,6}$/.test(v) ? stu(v) : (l.length === 1 ? l[0] : null);
    if (!hit) return toast('ஒருவரை மட்டும் காட்டும் வரை தேடவும்');
    if (inSq.has(hit.index_no)) return toast(`${hit.name} ஏற்கனவே squad-இல் உள்ளார்`);
    if (hit.gender !== T.g || ageOf(hit).ag !== T.ag) return toast(`${hit.name}: ${ageOf(hit).ag} ${GEN_S[hit.gender]} – இந்த squad-க்குப் பொருந்தாது`, 4000);
    await put('squads', { id: key + '#' + hit.index_no, game: T.game, gender: T.g, age: T.ag, index_no: hit.index_no, role: 'P', rec_by: S.role, at: nowIso() });
    toast(`✓ ${hit.name} சேர்க்கப்பட்டார்`); render(); setTimeout(() => $('#tq')?.focus(), 50);
  });
  $$('[data-g]', app).forEach(b => b.addEventListener('click', () => { T.g = b.dataset.g; render(); }));
  $$('[data-game]', app).forEach(b => b.addEventListener('click', () => { T.game = b.dataset.game; render(); }));
  $$('[data-tg]', app).forEach(b => b.addEventListener('click', () => { T.ag = b.dataset.tg; render(); }));
  $('#tp').addEventListener('click', async e => { const b = e.target.closest('[data-add]'); if (!b) return; if (sq.length >= size) toast(`குறிப்பு: squad அளவு ${size} தாண்டுகிறது`); await put('squads', { id: key + '#' + b.dataset.add, game: T.game, gender: T.g, age: T.ag, index_no: b.dataset.add, role: 'P', rec_by: S.role, at: nowIso() }); render(); });
  $$('[data-id]', app).forEach(r => { const q = S.db.squads[r.dataset.id]; $('[data-role]', r).addEventListener('change', async e => { await put('squads', { ...q, role: e.target.value }); }); $('[data-rm]', r).addEventListener('click', async () => { await del('squads', q.id); render(); }); });
  $('#ps').addEventListener('click', () => printDoc('squad', [T.game, T.g, T.ag]));
  $('#sv')?.addEventListener('click', () => vcf(sq.map(q => stu(q.index_no)).filter(Boolean), `${G.en} ${T.ag} ${GEN_S[T.g]} squad`));
  $('#iv')?.addEventListener('click', () => vcf(Object.values(S.db.students).filter(s => s.gender === T.g && ageOf(s).ag === T.ag && intd(s)), `${G.en} ${T.ag} ${GEN_S[T.g]} interested`));
}

/* ---------- staff: march past ---------- */
function pMarch() {
  const m = JSON.parse(JSON.stringify(set('march')));
  const used = new Set([m.lead, ...m.rows.flat()].filter(Boolean));
  const slot = (ix, i, j) => { const s = stu(ix); return `<button type="button" class="pslot ${s ? 'f' : ''}" data-i="${i}" data-j="${j}">${s ? `${esc(s.name)}<span class="muted small">${esc(s.cls)}</span>` : `<span class="muted">${i < 0 ? 'தலைவர்' : 'வரிசை ' + (i + 1) + '·' + (j + 1)}</span>`}</button>`; };
  app.innerHTML = `<div class="h"><h2>அணிநடை (March Past)</h2><div class="row"><span class="tag ${used.size === 25 ? 'ok' : 'warn'}">${used.size}/25</span><button class="btn ghost sm" id="pm" type="button">Formation (A4)</button>${can('contacts') ? '<button class="btn ghost sm" id="mv" type="button">Contacts (.vcf)</button>' : ''}</div></div>
  <div class="card"><p class="muted small" style="margin-top:0">1 தலைவர் + 3 நேர் வரிசைகள் × 8 = 25 பேர். முன் பக்கம் மேலே. ஒவ்வொரு இடத்தையும் தொட்டு மாணவரைத் தெரிவு செய்யவும்.</p>
  <div class="lead">${slot(m.lead, -1, 0)}</div>
  <div class="parade">${m.rows.map((r, i) => `<div class="prow">${r.map((ix, j) => slot(ix, i, j)).join('')}</div>`).join('')}</div></div>`;
  $$('.pslot', app).forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.i, j = +b.dataset.j;
    pickStudent(s => !used.has(s.index_no) && s.grade >= 6, i < 0 ? 'அணிநடை தலைவர்' : `வரிசை ${i + 1}, இடம் ${j + 1}`, async ix => { if (i < 0) m.lead = ix; else m.rows[i][j] = ix; await putSetting('march', m); render(); });
  }));
  $('#pm').addEventListener('click', () => printDoc('march', []));
  $('#mv')?.addEventListener('click', () => vcf([...used].map(stu).filter(Boolean), 'March Past'));
}

/* ---------- staff: numbers ---------- */
function pNumbers() {
  const ath = athletes().sort((a, b) => (AGES.indexOf(ageOf(a).ag) - AGES.indexOf(ageOf(b).ag)) || a.gender.localeCompare(b.gender) || a.name.localeCompare(b.name));
  const cnt = {}; ath.forEach(s => s.comp_no && (cnt[s.comp_no] = (cnt[s.comp_no] || 0) + 1));
  Object.values(S.db.students).forEach(s => { if (s.comp_no && !ath.includes(s)) cnt[s.comp_no] = (cnt[s.comp_no] || 0) + 1; });
  const ed = can('numbers');
  app.innerHTML = `<div class="h"><h2>போட்டியாளர் இலக்கங்கள்</h2><div class="row"><button class="btn ghost sm" id="pb" type="button">எல்லா Bibs (A4)</button><button class="btn ghost sm" id="pl" type="button">Number List (A4)</button></div></div>
  <div class="card"><div class="row">${ed ? `<label class="small">தொடக்க இலக்கம் <input id="sn" type="number" value="${esc(set('startNo'))}" style="width:110px;display:inline-block"></label><button class="btn sm" id="aa" type="button">இலக்கம் இல்லாதோருக்கு Auto-assign</button>` : ''}
  ${S.role === 'admin' ? `<label class="row small"><input type="checkbox" id="pubn" style="width:22px;min-height:22px" ${set('publishNumbers') ? 'checked' : ''}> மாணவர் பக்கத்தில் இலக்கங்களை வெளியிடு (Publish)</label>` : `<span class="tag ${set('publishNumbers') ? 'ok' : 'grey'}">${set('publishNumbers') ? 'வெளியிடப்பட்டது' : 'இன்னும் வெளியிடவில்லை'}</span>`}</div>
  <p class="muted small">தெரிவான எல்லா வீரர்களும் (athletics, team games, march past) ஒருவருக்கு ஒரு இலக்கம். பாடசாலை வழங்கும் இலக்கங்களையும் நேரடியாக இடலாம்.</p>
  <div class="list">${ath.map(s => `<div class="it"><div style="flex:1"><div class="nm">${esc(s.name)}</div><div class="muted small">${esc(s.cls)} · ${esc(ageOf(s).ag)} ${GEN_S[s.gender]} · ${entriesOf(s.index_no).length + squadsOf(s.index_no).length} தெரிவுகள்</div></div><input data-ix="${esc(s.index_no)}" value="${esc(s.comp_no || '')}" style="max-width:110px;${cnt[s.comp_no] > 1 ? 'border-color:var(--bad);background:var(--badbg)' : ''}" ${ed ? '' : 'disabled'} aria-label="Competitor number">${cnt[s.comp_no] > 1 ? '<span class="tag bad">இரட்டை!</span>' : ''}</div>`).join('') || '<div class="empty">இன்னும் தெரிவான வீரர்கள் இல்லை</div>'}</div></div>`;
  $$('input[data-ix]', app).forEach(inp => inp.addEventListener('change', async () => { const s = stu(inp.dataset.ix); await put('students', { ...s, comp_no: inp.value.trim() }); render(); }));
  $('#aa')?.addEventListener('click', async () => {
    let n = +$('#sn').value || 101; await putSetting('startNo', n);
    const usedN = new Set(Object.values(S.db.students).map(s => s.comp_no).filter(Boolean));
    let c = 0; for (const s of ath) { if (s.comp_no) continue; while (usedN.has(String(n))) n++; usedN.add(String(n)); await put('students', { ...s, comp_no: String(n) }); c++; }
    toast(`${c} பேருக்கு இலக்கம் வழங்கப்பட்டது`); render();
  });
  $('#pubn')?.addEventListener('change', async e => { await putSetting('publishNumbers', e.target.checked); toast(e.target.checked ? 'மாணவர்கள் இப்போது தங்கள் இலக்கத்தைப் பார்க்கலாம்' : 'மறைக்கப்பட்டது'); });
  $('#pb').addEventListener('click', () => printDoc('bib', ath.filter(s => s.comp_no).map(s => s.index_no)));
  $('#pl').addEventListener('click', () => printDoc('numlist', []));
}

/* ---------- staff: results ---------- */
function allEventKeys() { const out = []; AGES.forEach(ag => ['B', 'G'].forEach(g => eventsFor(ag, g).forEach(c => out.push(evKey(ag, g, c))))); return out; }
function pResults() {
  const R = S.res;
  app.innerHTML = `<div class="h"><h2>Results & Points</h2><div class="row"><button class="btn ghost sm" id="pr" type="button">Results Sheet (A4)</button></div></div>
  <div class="row" style="margin-bottom:12px">${[['rec', 'பதிவு செய் (Record)'], ['cmp', 'ஒப்பீடு (Teacher vs Student)'], ['pts', 'Points']].map(([k, t]) => `<button type="button" class="btn sm ${R.tab === k ? '' : 'line'}" data-tab="${k}">${t}</button>`).join('')}</div><div id="rp"></div>`;
  $$('[data-tab]', app).forEach(b => b.addEventListener('click', () => { R.tab = b.dataset.tab; render(); }));
  $('#pr').addEventListener('click', () => printDoc('results', []));
  if (R.tab === 'rec') recPanel(); else if (R.tab === 'cmp') cmpPanel(); else pPointsStaff();
}
function recPanel() {
  const R = S.res, src = can('official') ? 'official' : 'leader';
  const isGame = R.ag === 'GAMES';
  const opts = isGame ? Object.keys(GAMES).flatMap(k => ['B', 'G'].flatMap(g => gameAgesOf(k, g).map(a => `G|${g}|${a}|${k}`))) : eventsFor(R.ag, R.g).map(c => evKey(R.ag, R.g, c));
  if (!opts.includes(R.ev)) R.ev = opts[0] || '';
  const ents = isGame ? [] : Object.values(S.db.entries).filter(e => e.ev === R.ev).map(e => stu(e.index_no)).filter(Boolean);
  const mine = p => S.db.results[`${R.ev}#${src}#${p}`];
  $('#rp').innerHTML = `<div class="card"><p class="small muted" style="margin-top:0">நீங்கள் பதிவு செய்வது: <b>${src === 'official' ? 'Official (ஆசிரியர்) – Points-க்கு கணக்கிடப்படும்' : 'Student record – ஒப்பீட்டுக்கு மட்டும்'}</b>. Ruby House மாணவர் பெற்ற இடத்தை மட்டும் பதியவும்.</p>
  <div class="row">${[...AGES, 'GAMES'].map(a => `<button type="button" class="btn sm ${R.ag === a ? '' : 'line'}" data-rag="${a}">${a === 'GAMES' ? 'Team Games' : a}</button>`).join('')}${isGame ? '' : ['B', 'G'].map(g => `<button type="button" class="btn sm ${R.g === g ? '' : 'line'}" data-rg="${g}">${GEN_S[g]}</button>`).join('')}</div>
  <select id="rev" style="margin-top:10px">${opts.map(k => `<option value="${esc(k)}" ${k === R.ev ? 'selected' : ''}>${esc(evFull(k))}</option>`).join('')}</select>
  <table style="margin-top:10px"><tr><th>இடம்</th><th>மாணவர்(கள்)</th><th>நேரம் / தூரம்</th><th></th></tr>
  ${[1, 2, 3, 4].map(p => { const r = mine(p) || {}; return `<tr data-p="${p}"><td><b>${p}</b></td><td><input list="rl" data-n value="${esc(r.names || '')}" placeholder="${isGame ? 'Ruby team' : 'பெயர்'}"></td><td><input data-v value="${esc(r.perf || '')}" style="max-width:130px"></td><td><button type="button" class="btn sm" data-s>Save</button> ${r.names ? '<button type="button" class="btn danger sm" data-d>✕</button>' : ''}</td></tr>`; }).join('')}</table>
  <datalist id="rl">${ents.map(s => `<option value="${esc(s.name)}">`).join('')}${isGame ? '<option value="Ruby House">' : ''}</datalist></div>`;
  $$('[data-rag]').forEach(b => b.addEventListener('click', () => { R.ag = b.dataset.rag; R.ev = ''; recPanel(); }));
  $$('[data-rg]').forEach(b => b.addEventListener('click', () => { R.g = b.dataset.rg; R.ev = ''; recPanel(); }));
  $('#rev').addEventListener('change', e => { R.ev = e.target.value; recPanel(); });
  $$('#rp tr[data-p]').forEach(tr => {
    const p = +tr.dataset.p, id = `${R.ev}#${src}#${p}`;
    $('[data-s]', tr).addEventListener('click', async () => { const names = $('[data-n]', tr).value.trim(); if (!names) return toast('பெயரை இடவும்'); await put('results', { id, ev: R.ev, place: p, names, perf: $('[data-v]', tr).value.trim(), source: src, rec_by: S.role, at: nowIso() }); toast('Save ✓'); recPanel(); });
    $('[data-d]', tr)?.addEventListener('click', async () => { await del('results', id); recPanel(); });
  });
}
function cmpPanel() {
  const by = {}; Object.values(S.db.results).forEach(r => { const k = r.ev + '#' + r.place; (by[k] = by[k] || {})[r.source] = r; });
  const keys = Object.keys(by).sort();
  const norm = v => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim();
  let bad = 0;
  const rows = keys.map(k => { const o = by[k].official, l = by[k].leader; const okN = o && l ? norm(o.names) === norm(l.names) : null; const okP = o && l ? norm(o.perf) === norm(l.perf) : null; if (okN === false || okP === false || !o || !l) bad++; const r = o || l; return `<tr><td>${esc(evFull(r.ev))}</td><td>${r.place}</td><td class="${okN === false ? 'x' : okN ? 'v' : ''}">${esc(o?.names || '—')}</td><td class="${okN === false ? 'x' : okN ? 'v' : ''}">${esc(l?.names || '—')}</td><td class="${okP === false ? 'x' : ''}">${esc(o?.perf || '')}</td><td class="${okP === false ? 'x' : ''}">${esc(l?.perf || '')}</td><td>${!o ? '<span class="tag warn">Official இல்லை</span>' : !l ? '<span class="tag grey">Student இல்லை</span>' : okN && okP ? '<span class="tag ok">✓ சரி</span>' : '<span class="tag bad">வேறுபாடு</span>'}</td></tr>`; }).join('');
  $('#rp').innerHTML = `<div class="card"><p class="small muted" style="margin-top:0">ஆசிரியர் பதிவு (Official) மற்றும் மாணவர் பதிவு (Student) அருகருகே. சிவப்பு = வேறுபாடு; ஆசிரியர் சரிபார்த்து Official-ஐ உறுதி செய்யவும். <b>${bad}</b> சரிபார்க்க வேண்டியவை.</p>
  <div class="scroll"><table class="cmp"><tr><th>போட்டி</th><th>இடம்</th><th>Official பெயர்</th><th>Student பெயர்</th><th>Official perf</th><th>Student perf</th><th>நிலை</th></tr>${rows || '<tr><td colspan="7" class="muted">இன்னும் பதிவுகள் இல்லை</td></tr>'}</table></div></div>`;
}
function pPointsStaff() {
  const t = totals(); const max = Math.max(1, ...Object.values(t.by));
  $('#rp').innerHTML = `<div class="grid g2"><div class="kpi"><span>Ruby House மொத்தம்</span><b>${t.all}</b><span class="small">Official மட்டும்</span></div><div class="card">${Object.entries(t.by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div style="margin:6px 0"><div class="row" style="justify-content:space-between"><span>${esc(k)}</span><b>${v}</b></div><div class="bar"><i style="width:${v / max * 100}%"></i></div></div>`).join('') || '<div class="empty">இன்னும் இல்லை</div>'}</div></div>`;
}

/* ---------- staff: news ---------- */
function pNews() {
  const l = Object.values(S.db.news).sort((a, b) => (b.pinned - a.pinned) || String(b.at).localeCompare(String(a.at)));
  const ed = can('news');
  app.innerHTML = `<div class="h"><h2>News & Updates</h2>${ed ? '<button class="btn sm" id="nn" type="button">+ புதிய செய்தி</button>' : ''}</div>
  <div class="card news">${l.map(n => `<div class="n">${n.pinned ? '<div class="pin">📌 முக்கியம்</div>' : ''}<b>${esc(n.title)}</b><div class="muted small">${fmtDate(n.at)}</div><div style="white-space:pre-wrap">${esc(n.body)}</div><div class="row" style="margin-top:6px"><a class="btn sm ghost" href="${esc(waHref(newsText(n)))}" target="_blank" rel="noopener">WhatsApp share</a><button type="button" class="btn line sm" data-ncp="${esc(n.id)}">Copy</button></div>${ed ? `<div class="row" style="margin-top:6px"><button type="button" class="btn line sm" data-e="${esc(n.id)}">திருத்து</button><button type="button" class="btn danger sm" data-x="${esc(n.id)}">நீக்கு</button></div>` : ''}</div>`).join('') || '<div class="empty">செய்திகள் இல்லை</div>'}</div>`;
  const edit = n => modal(`<h3>${n ? 'திருத்து' : 'புதிய செய்தி'}</h3><label class="f">தலைப்பு</label><input id="nt" value="${esc(n?.title || '')}"><label class="f">விபரம்</label><textarea id="nb" style="min-height:150px">${esc(n?.body || '')}</textarea><label class="row small" style="margin-top:8px"><input type="checkbox" id="np" style="width:22px;min-height:22px" ${n?.pinned ? 'checked' : ''}> மேலே pin செய் (முக்கியம்)</label><div class="row" style="margin-top:12px"><button class="btn" id="ns" type="button">வெளியிடு</button><button class="btn line" data-close type="button">மூடு</button></div>`, (b, close) => $('#ns', b).addEventListener('click', async () => { const t = $('#nt', b).value.trim(); if (!t) return toast('தலைப்பு தேவை'); await put('news', { id: n?.id || ('n' + Date.now()), title: t, body: $('#nb', b).value.trim(), pinned: $('#np', b).checked, at: n?.at || nowIso() }); close(); render(); }));
  $('#nn')?.addEventListener('click', () => edit(null));
  $$('[data-ncp]', app).forEach(b => b.addEventListener('click', () => copyText(newsText(S.db.news[b.dataset.ncp]))));
  $$('[data-e]', app).forEach(b => b.addEventListener('click', () => edit(S.db.news[b.dataset.e])));
  $$('[data-x]', app).forEach(b => b.addEventListener('click', () => confirmBox('இந்தச் செய்தியை நீக்கவா?', async () => { await del('news', b.dataset.x); render(); })));
}

/* ---------- admin: settings ---------- */
function pConfig() {
  const p = set('points'), sq = set('squad'), gA = set('gameAges') || DEF.gameAges, mtx = matrix(), meet = set('meet');
  app.innerHTML = `<div class="h"><h2>Settings (Admin)</h2></div>
  <div class="grid g2">
   <section class="card"><div class="sec-t" style="margin-top:0">போட்டி விபரம்</div>
    <label class="f">திகதி</label><input id="md" value="${esc(meet.date)}" placeholder="உ-ம் 2027 பெப்ரவரி 5"><label class="f">இடம்</label><input id="mv" value="${esc(meet.venue)}">
    <div class="sec-t">Points (1st, 2nd, 3rd, 4th)</div>
    ${[['ind', 'தனிநபர்'], ['relay', 'அஞ்சலோட்டம்'], ['game', 'குழு விளையாட்டு']].map(([k, t]) => `<label class="f">${t}</label><div class="row">${[0, 1, 2, 3].map(i => `<input type="number" data-pk="${k}" data-pi="${i}" value="${p[k][i] ?? 0}" style="width:70px">`).join('')}</div>`).join('')}
    <label class="f">ஒரு மாணவருக்கு அதிகபட்ச தனிநபர் போட்டிகள்</label><input id="mx" type="number" value="${set('maxInd')}" style="width:90px">
    <label class="f">ஒவ்வொரு தனிநபர் போட்டிக்கும் தெரிவு செய்ய வேண்டியோர் (குறைந்தது – அதிகபட்சம்)</label><div class="row"><input id="mns" type="number" min="1" value="${set('minSel')}" style="width:80px"> – <input id="mxs2" type="number" min="1" max="10" value="${set('maxSel')}" style="width:80px"></div>
    <label class="row small" style="margin-top:10px"><input type="checkbox" id="rrg" style="width:22px;min-height:22px" ${set('rrGirls') ? 'checked' : ''}> Road Race-இல் Girls-உம் (U16–U20)</label>
    <div class="row" style="margin-top:12px"><button class="btn" id="sv1" type="button">Save</button></div>
   </section>
   <section class="card" id="gas"><div class="sec-t" style="margin-top:0">Team Games: squad அளவு & வயதுப் பிரிவுகள்</div>
    ${Object.entries(GAMES).map(([k, g]) => `<div style="margin:10px 0;padding-bottom:8px;border-bottom:1px solid var(--line)"><div class="row"><span style="color:${g.c}">${ico(k)}</span><b style="flex:1">${g.en}</b><label class="small">Squad <input type="number" data-sq="${k}" value="${sq[k] || 12}" style="width:70px;display:inline-block"></label></div>${['B', 'G'].map(gg => `<div class="row small" style="margin-top:4px"><span style="width:44px">${GEN_S[gg]}</span>${AGES.map(a => `<button type="button" class="chip ${(gA[k]?.[gg] || []).includes(a) ? 'on' : ''}" data-ga="${k}|${gg}|${a}" style="min-height:32px;padding:2px 8px;font-size:12.5px">${a}</button>`).join('')}</div>`).join('')}</div>`).join('')}
    <div class="row" style="margin-top:12px"><button class="btn" id="sv2" type="button">Save</button></div>
   </section>
  </div>
  <section class="card" id="mxs" style="margin-top:12px"><div class="sec-t" style="margin-top:0">போட்டி அட்டவணை (Events per age group)</div><p class="small muted" style="margin-top:0">Document-இன்படி அமைக்கப்பட்டுள்ளது. விளையாட்டுக் குழு மாற்றினால் இங்கே தொட்டு மாற்றவும்.</p>
   ${AGES.flatMap(ag => ['B', 'G'].map(g => `<div style="margin:10px 0"><b>${ag} ${GEN_S[g]}</b><div class="chips" style="margin-top:4px">${EV_ORDER.map(c => `<button type="button" class="chip ${(mtx[ag + '|' + g] || []).includes(c) ? 'on' : ''}" data-mx="${ag}|${g}" data-c="${c}" style="min-height:36px;padding:4px 10px;font-size:13px">${esc(EV[c].ta)}</button>`).join('')}</div></div>`)).join('')}
   <div class="row"><button class="btn" id="sv3" type="button">Save அட்டவணை</button><button class="btn line" id="rs3" type="button">Document-படி மீட்டமை</button></div></section>
  <div class="grid g2" style="margin-top:12px">
   <section class="card"><div class="sec-t" style="margin-top:0">${ico('form')} Passwords</div>
   ${LIVE ? `<p class="small muted" style="margin-top:0">ஒவ்வொரு login-க்கும் புதிய password (குறைந்தது 10 எழுத்து). இது server-இல் encrypt செய்யப்படும்.</p>${['admin', 'teacher', 'leader'].map(r => `<label class="f">${ROLE_TA[r]}</label><div class="row"><input type="password" data-pw="${r}" autocomplete="new-password" style="max-width:260px"><button type="button" class="btn sm" data-pws="${r}">மாற்று</button></div>`).join('')}` : '<p class="small muted">DEMO mode-இல் passwords இல்லை. Supabase இணைத்த பின் இங்கே மாற்றலாம்.</p>'}</section>
   <section class="card"><div class="sec-t" style="margin-top:0">Backup</div><p class="small muted" style="margin-top:0">எல்லா data-வையும் ஒரு file-ஆக சேமிக்கவும் (வாரம் ஒருமுறை பரிந்துரை).</p><div class="row"><button class="btn ghost" id="bk" type="button">Backup (.json)</button>${!LIVE ? '<button class="btn danger" id="rst" type="button">Demo data-வை மீட்டமை</button>' : ''}</div>
   <div class="sec-t">Activity Log</div><div class="small" style="max-height:260px;overflow:auto">${(S.db.log || []).slice(0, 120).map(l => `<div>${fmtDate(l.at)} ${new Date(l.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} · <b>${esc(l.who)}</b> · ${esc(l.what || (l.tbl + ' ' + l.op + ' ' + (l.row_id || '')))}</div>`).join('') || '<span class="muted">இல்லை</span>'}</div></section>
  </div>`;
  $('#sv1').addEventListener('click', async () => {
    const np = { ind: [], relay: [], game: [] }; $$('[data-pk]').forEach(i => np[i.dataset.pk][+i.dataset.pi] = +i.value || 0);
    await putSetting('points', np); await putSetting('maxInd', +$('#mx').value || 3); await putSetting('minSel', +$('#mns').value || 4); await putSetting('maxSel', Math.min(10, +$('#mxs2').value || 8)); await putSetting('rrGirls', $('#rrg').checked);
    await putSetting('meet', { ...meet, date: $('#md').value.trim(), venue: $('#mv').value.trim() }); toast('Save ✓');
  });
  $('#gas').addEventListener('click', e => { const c = e.target.closest('[data-ga]'); if (c) c.classList.toggle('on'); });
  $('#sv2').addEventListener('click', async () => { const s2 = {}, g2 = {}; $$('[data-sq]').forEach(i => s2[i.dataset.sq] = +i.value || 0); Object.keys(GAMES).forEach(k => g2[k] = { B: [], G: [] }); $$('[data-ga].on').forEach(c => { const [k, gg, a] = c.dataset.ga.split('|'); g2[k][gg].push(a); }); await putSetting('squad', s2); await putSetting('gameAges', g2); toast('Save ✓'); });
  $('#mxs').addEventListener('click', e => { const c = e.target.closest('[data-mx]'); if (c) c.classList.toggle('on'); });
  $('#sv3').addEventListener('click', async () => { const m = {}; AGES.forEach(ag => ['B', 'G'].forEach(g => m[ag + '|' + g] = [])); $$('[data-mx].on').forEach(c => m[c.dataset.mx].push(c.dataset.c)); await putSetting('matrix', m); toast('அட்டவணை Save ✓'); });
  $('#rs3').addEventListener('click', () => confirmBox('Document-இல் உள்ள அட்டவணைக்கு மீட்டமைக்கவா?', async () => { await putSetting('matrix', DEF_MATRIX); render(); }));
  $$('[data-pws]').forEach(b => b.addEventListener('click', async () => { const r = b.dataset.pws, v = $(`[data-pw="${r}"]`).value; if (v.length < 10) return toast('குறைந்தது 10 எழுத்துகள் தேவை'); const { error } = await sb.rpc('admin_set_password', { p_role: r, p_password: v }); if (error) return toast(error.message, 4000); $(`[data-pw="${r}"]`).value = ''; toast(`${ROLE_TA[r]} password மாற்றப்பட்டது ✓`); }));
  $('#bk').addEventListener('click', () => download(`Ruby_backup_${today()}.json`, JSON.stringify(S.db, null, 1), 'application/json'));
  $('#rst')?.addEventListener('click', () => confirmBox('Demo-வில் செய்த எல்லா மாற்றங்களும் அழியும். தொடரவா?', () => { localStorage.removeItem(DKEY); S.db = demoSeed(); demoSave(); render(); }));
}

/* ================= PRINT (A4) ================= */
const LOGO = 'logo.png';
function ph(title) { return `<div class="ph"><img src="${LOGO}" alt=""><div><div class="a">Ruby House · ${esc(title)}</div><div class="b">Baduriya Central College – Mawanella · ${esc(set('meet').title)}${set('meet').date ? ' · ' + esc(set('meet').date) : ''}</div></div></div>`; }
function printDoc(type, args) {
  let pages = [], land = false, title = 'A4';
  if (type === 'card') { title = 'Athlete Card'; pages = args.map(ix => { const s = stu(ix), a = ageOf(s); return `<div class="page">${ph('Athlete Card')}<div style="display:flex;gap:16px;align-items:center"><div style="flex:1"><div style="font-size:20pt;font-weight:700">${esc(s.name)}</div><div>Index No: <b>${esc(s.index_no)}</b> · Class: <b>${esc(s.cls)}</b> · ${GEN_S[s.gender]} · Age group: <b>${esc(a.ag)}</b>${a.est ? ' (est.)' : ''}</div><div>Date of birth: ${dobShow(s.dob) || '__________'}</div></div><div style="border:3px solid #c8102e;border-radius:10px;padding:8px 18px;text-align:center"><div style="font-size:9pt">Competitor No</div><div style="font-family:'Baloo Thambi 2';font-weight:800;font-size:40pt;line-height:1">${esc(s.comp_no || '—')}</div></div></div>
      <h3 style="margin:16px 0 6px">Events</h3><table><tr><th>#</th><th>Event</th><th>Age / Gender</th><th>Position</th><th>Result</th></tr>${entriesOf(ix).map((e, i) => { const p = evParse(e.ev); return `<tr><td>${i + 1}</td><td>${esc(EV[p.c]?.en)}</td><td>${p.ag} ${GEN_S[p.g]}</td><td>${esc(slotEn(e.slot))}</td><td></td></tr>`; }).join('') || '<tr><td colspan="5">—</td></tr>'}</table>
      <h3 style="margin:16px 0 6px">Team Games</h3><table><tr><th>Game</th><th>Role</th><th>Age</th></tr>${squadsOf(ix).map(q => `<tr><td>${esc(GAMES[q.game].en)}</td><td>${{ C: 'Captain', VC: 'Vice Captain', P: 'Player', R: 'Reserve' }[q.role]}</td><td>${q.age === 'OPEN' ? 'Open' : esc(q.age)}</td></tr>`).join('') || '<tr><td colspan="3">—</td></tr>'}</table>
      <div class="box2" style="margin-top:16px;font-size:10pt">Report to the call room 30 minutes before each event. Wear your competitor number on the chest and back. Warm up properly and bring drinking water.</div>
      <div class="sig"><div>Athlete</div><div>Age group In-Charge</div><div>House Master / Mistress</div></div></div>`; }); }
  if (type === 'consent') { title = 'Consent Form'; pages = args.map(ix => { const s = stu(ix); const evs = [...entriesOf(ix).map(e => EV[evParse(e.ev).c]?.en), ...squadsOf(ix).map(q => GAMES[q.game].en)].join(', '); const slip = `<div class="box2"><div style="font-weight:700;font-size:13pt;text-align:center">RUBY HOUSE – PARENT CONSENT & MEDICAL FORM</div>
      <p>Student's name: <b>${esc(s.name)}</b><br>Index No: <b>${esc(s.index_no)}</b> · Class: <b>${esc(s.cls)}</b> · Date of birth: <b>${dobShow(s.dob) || '__________'}</b></p>
      <p>Events / games: ${esc(evs) || '<span class="line" style="display:inline-block;width:70%"></span>'}</p>
      <p>Medical conditions (asthma, heart, fits, recent injury, allergies, regular medicine):</p><div class="line"></div><div class="line"></div>
      <p>Parent / guardian's name: ____________________________ WhatsApp: ________________<br>Emergency contact (name & phone): ______________________________________</p>
      <p style="font-size:9.5pt">I give permission for my child to take part in the above events, practices and the Inter House Sports Meet 2027. I agree that the school may give first aid if needed, and I will be contacted in an emergency.</p>
      <p>Parent / guardian signature: ______________________ Date: ____________</p></div>`; return `<div class="page">${ph('Parent Consent')}${slip}<div class="cut"></div>${slip}</div>`; }); }
  if (type === 'bib') { title = 'Bibs'; land = true; pages = args.map(ix => { const s = stu(ix), a = ageOf(s); return `<div class="page land"><div class="bib"><img src="${LOGO}" style="height:34mm" alt=""><div class="n">${esc(s.comp_no)}</div><div style="font-size:22pt;font-weight:700">${esc(s.name)}</div><div style="font-size:14pt">Ruby House · ${esc(a.ag)} ${GEN_S[s.gender]}</div></div></div>`; }); }
  if (type === 'numlist') { title = 'Number List'; const l = athletes().filter(s => s.comp_no).sort((a, b) => (+a.comp_no || 0) - (+b.comp_no || 0)); const chunks = []; for (let i = 0; i < Math.max(1, l.length); i += 32) chunks.push(l.slice(i, i + 32)); pages = chunks.map(ch => `<div class="page">${ph('Competitor Numbers')}<table><tr><th>No</th><th>Name</th><th>Index</th><th>Class</th><th>Age / Gender</th><th>Events</th></tr>${ch.map(s => `<tr><td><b>${esc(s.comp_no)}</b></td><td>${esc(s.name)}</td><td>${esc(s.index_no)}</td><td>${esc(s.cls)}</td><td>${esc(ageOf(s).ag)} ${GEN_S[s.gender]}</td><td>${[...entriesOf(s.index_no).map(e => evParse(e.ev).c), ...squadsOf(s.index_no).map(q => q.game)].join(', ')}</td></tr>`).join('')}</table></div>`); }
  if (type === 'entry') { const [ag, g] = args; title = `Entry Sheet ${ag} ${GEN_S[g]}`; const evs = eventsFor(ag, g); const nm = (k, sl) => { const e = S.db.entries[k + '#' + sl]; const s = e && stu(e.index_no); return s ? `${esc(s.name)}<br><small>${esc(s.index_no)}${s.comp_no ? ' · #' + esc(s.comp_no) : ''}</small>` : ''; };
    const selOf = k => Object.values(S.db.entries).filter(e => e.ev === k).sort((a, b) => (+a.slot.slice(1) || 0) - (+b.slot.slice(1) || 0)).map(e => stu(e.index_no)).filter(Boolean);
    pages = [`<div class="page">${ph(`Event Entry Sheet – ${ag} ${GEN_S[g]}`)}<table><tr><th>Code</th><th>Event</th><th>Selected students (${set('minSel')}–${set('maxSel')})</th><th>No.</th><th>Place / Result</th></tr>${evs.filter(c => !isRelay(c)).map(c => { const l = selOf(evKey(ag, g, c)); return `<tr><td>${c}</td><td>${esc(EV[c].en)}</td><td style="font-size:9pt">${l.map((st, i) => `${i + 1}. ${esc(st.name)} (${esc(st.index_no)}${st.comp_no ? ' · #' + esc(st.comp_no) : ''})`).join('<br>')}</td><td>${l.length}</td><td></td></tr>`; }).join('')}</table>
      ${evs.filter(isRelay).length ? `<table style="margin-top:12px"><tr><th>Code</th><th>Relay</th><th>Runner 1</th><th>Runner 2</th><th>Runner 3</th><th>Runner 4</th><th>Reserve 1</th><th>Reserve 2</th></tr>${evs.filter(isRelay).map(c => { const k = evKey(ag, g, c); return `<tr><td>${c}</td><td>${esc(EV[c].en)}</td>${['L1', 'L2', 'L3', 'L4', 'R1', 'R2'].map(sl => `<td>${nm(k, sl)}</td>`).join('')}</tr>`; }).join('')}</table>` : ''}<div class="sig"><div>Athletics In-Charge</div><div>House Master / Mistress</div></div></div>`]; }
  if (type === 'trial') { const k = args[0], { c } = evParse(k); title = 'Trial Sheet'; const pool = poolFor(k); const lower = EV[c].k !== 'field'; const rows = pool.map(s => ({ s, t: S.db.trials[k + '#' + s.index_no] })).sort((a, b) => ((a.t?.best ?? null) == null) - ((b.t?.best ?? null) == null) || (lower ? (a.t?.best - b.t?.best) : (b.t?.best - a.t?.best)) || ((S.db.interests[b.s.index_no]?.events || []).includes(c) - (S.db.interests[a.s.index_no]?.events || []).includes(c))).slice(0, 60);
    const ents = Object.values(S.db.entries).filter(e => e.ev === k); const slot = ix => ents.find(e => e.index_no === ix)?.slot || '';
    const chunks = []; for (let i = 0; i < Math.max(1, rows.length); i += 28) chunks.push(rows.slice(i, i + 28));
    pages = chunks.map((ch, ci) => `<div class="page">${ph('Selection Trial Sheet')}<div style="margin-bottom:8px">Event: <b>${esc(EV[c].en)} (${c})</b> · Age group: <b>${evParse(k).ag}</b> · <b>${GEN_S[evParse(k).g]}</b> · Date: __________ · Judge: ______________</div><table><tr><th>No</th><th>Student</th><th>Index</th><th>Class</th><th>Trial 1</th><th>Trial 2</th><th>Trial 3</th><th>Best</th><th>Rank</th><th>Selected</th></tr>${ch.map((r, i) => `<tr><td>${ci * 28 + i + 1}</td><td>${esc(r.s.name)}${(S.db.interests[r.s.index_no]?.events || []).includes(c) ? ' ★' : ''}</td><td>${esc(r.s.index_no)}</td><td>${esc(r.s.cls)}</td><td>${esc(r.t?.t1 || '')}</td><td>${esc(r.t?.t2 || '')}</td><td>${esc(r.t?.t3 || '')}</td><td>${esc(r.t?.best_text || '')}</td><td>${r.t?.best != null ? ci * 28 + i + 1 : ''}</td><td>${esc(slot(r.s.index_no))}</td></tr>`).join('')}</table></div>`); }
  if (type === 'squad') { const [game, g, ag] = args; title = 'Squad Sheet'; const sq = Object.values(S.db.squads).filter(q => q.game === game && q.gender === g && q.age === ag); pages = [`<div class="page">${ph(`Team Squad – ${GAMES[game].en} (${game})`)}<div style="margin-bottom:8px">${GEN_S[g]} · Age group: ${ag === 'OPEN' ? 'Open' : ag} · In-Charge: ____________________</div><table><tr><th>No</th><th>Student</th><th>Index</th><th>Class</th><th>Age</th><th>Comp No</th><th>Role</th></tr>${sq.map((q, i) => { const s = stu(q.index_no); return s ? `<tr><td>${i + 1}</td><td>${esc(s.name)}</td><td>${esc(s.index_no)}</td><td>${esc(s.cls)}</td><td>${esc(ageOf(s).ag)}</td><td>${esc(s.comp_no || '')}</td><td>${{ C: 'Captain', VC: 'Vice Captain', P: 'Player', R: 'Reserve' }[q.role]}</td></tr>` : ''; }).join('') || '<tr><td colspan="7">—</td></tr>'}</table><div class="sig"><div>Team In-Charge</div><div>House Master / Mistress</div></div></div>`]; }
  if (type === 'march') { title = 'March Past'; const m = set('march'); const nm = ix => { const s = stu(ix); return s ? `<b>${esc(s.name)}</b><br><small>${esc(s.cls)}</small>` : '&nbsp;'; }; pages = [`<div class="page land">${ph('March Past Formation')}<p style="text-align:center">▲ FRONT ▲</p><table style="width:40%;margin:0 auto 14px"><tr><th>Leader</th></tr><tr><td style="text-align:center;height:16mm">${nm(m.lead)}</td></tr></table><table>${m.rows.map((r, i) => `<tr><th style="width:18mm">Row ${i + 1}</th>${r.map(ix => `<td style="text-align:center;height:18mm;width:11%">${nm(ix)}</td>`).join('')}</tr>`).join('')}</table><div class="sig"><div>March Past In-Charge</div><div>House Master / Mistress</div></div></div>`]; land = true; }
  if (type === 'results') { title = 'Results & Points'; const l = officialResults().sort((a, b) => String(a.ev).localeCompare(String(b.ev)) || a.place - b.place); let run = 0; const p = set('points'); const chunks = []; for (let i = 0; i < Math.max(1, l.length); i += 26) chunks.push(l.slice(i, i + 26));
    pages = chunks.map((ch, ci) => `<div class="page">${ph('Results & House Points')}<div style="margin-bottom:8px">Points per place – Individual: ${p.ind.join(' / ')} · Relay: ${p.relay.join(' / ')} · Team games: ${p.game.join(' / ')}</div><table><tr><th>No</th><th>Event</th><th>Ruby Athlete(s)</th><th>Place</th><th>Time / Distance</th><th>Points</th><th>Running Total</th></tr>${ch.map((r, i) => { run += pointsFor(r); return `<tr><td>${ci * 26 + i + 1}</td><td>${esc(evFull(r.ev))}</td><td>${esc(r.names)}</td><td>${r.place}</td><td>${esc(r.perf || '')}</td><td>${pointsFor(r)}</td><td><b>${run}</b></td></tr>`; }).join('') || '<tr><td colspan="7">—</td></tr>'}</table><div class="sig"><div>Results & Records In-Charge</div><div>House Master / Mistress</div></div></div>`); }
  if (type === 'sponsor') { title = 'Sponsor Report'; pages = args.map(id => spReportPage(S.db.sponsors[id])); }
  if (!pages.length) return toast('அச்சிட எதுவும் இல்லை');
  $('#printTitle').textContent = title;
  $('#printNote').textContent = IN_FRAME ? 'Preview-இல் print வேலை செய்யாது; website-இல் வேலை செய்யும்' : 'Print → "Save as PDF" தெரிவு செய்தால் PDF கிடைக்கும்';
  let ps = $('#pageSize'); if (!ps) { ps = document.createElement('style'); ps.id = 'pageSize'; document.head.appendChild(ps); }
  ps.textContent = `@page{size:A4 ${land ? 'landscape' : 'portrait'};margin:0}`;
  if (type !== 'sponsor') { const f = spFooter(); if (f) pages = pages.map(p => p.replace(/<\/div>\s*$/, f + '</div>').replace(/^<div class="page/, '<div class="page hasf')); }
  $('#printArea').innerHTML = pages.join('');
  $('#printWrap').classList.remove('hide');
}
$('#doPrint').addEventListener('click', () => { try { window.print(); } catch (e) { toast('Print வேலை செய்யவில்லை'); } });
$('#closePrint').addEventListener('click', () => $('#printWrap').classList.add('hide'));

/* ================= LOGIN ================= */
$('#loginBtn').addEventListener('click', async () => {
  if (isStaff()) {
    if (LIVE) await sb.auth.signOut();
    S.role = null; try { sessionStorage.removeItem('ruby_role'); } catch (e) { }
    if (LIVE) S.db = { students: {}, priv: {}, interests: {}, trials: {}, entries: {}, squads: {}, results: {}, news: {}, schedule: {}, sponsors: {}, settings: {}, log: [] };
    await loadBoard(); go('home'); return;
  }
  modal(`<h3>Staff Login</h3><p class="muted small" style="margin-top:0">${LIVE ? 'உங்கள் பதவியைத் தெரிவு செய்து password-ஐ இடவும்.' : 'DEMO mode: password தேவையில்லை. Supabase இணைத்த பின் password கேட்கப்படும்.'}</p>
  <div class="grid">${['admin', 'teacher', 'leader'].map((r, i) => `<label class="chip ${i === 1 ? 'on' : ''}" style="cursor:pointer"><input type="radio" name="rl" value="${r}" ${i === 1 ? 'checked' : ''} style="width:20px;min-height:20px"> ${ROLE_TA[r]}<span class="muted small">${{ admin: '– எல்லா அதிகாரமும், Settings', teacher: '– மாணவர்கள், தெரிவு, Official results', leader: '– தெரிவுக்கு உதவி, Student results' }[r]}</span></label>`).join('')}</div>
  ${LIVE ? '<label class="f" for="pw">Password</label><input id="pw" type="password" autocomplete="current-password">' : ''}
  <div class="row" style="margin-top:14px"><button class="btn" id="lg" type="button">Login</button><button class="btn line" data-close type="button">மூடு</button></div>`, (b, close) => {
    $$('input[name="rl"]', b).forEach(r => r.addEventListener('change', () => $$('label.chip', b).forEach(l => l.classList.toggle('on', l.querySelector('input').checked))));
    const doLogin = async () => {
      const role = $('input[name="rl"]:checked', b).value;
      if (LIVE) {
        const email = (CFG.roleEmails || {})[role]; const pw = $('#pw', b).value;
        $('#lg', b).disabled = true;
        const { error } = await sb.auth.signInWithPassword({ email, password: pw });
        if (error) { $('#lg', b).disabled = false; return toast('Password தவறு', 3000); }
        const { data: r2 } = await sb.rpc('my_role'); S.role = r2 || null;
        if (!S.role) { await sb.auth.signOut(); $('#lg', b).disabled = false; return toast('இந்தக் கணக்குக்கு அனுமதி இல்லை'); }
        try { await liveLoad(); } catch (e) { toast('Data load பிழை: ' + e.message, 4000); }
      } else { S.role = role; try { sessionStorage.setItem('ruby_role', role); } catch (e) { } }
      close(); toast(`${ROLE_TA[S.role]} ஆக login ✓`); go('dash');
    };
    $('#lg', b).addEventListener('click', doLogin);
    $('#pw', b)?.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  });
});

/* ================= INSTALL AS APP ================= */
let installPrompt = null;
const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (route() === 'home') render(); });
window.addEventListener('appinstalled', () => { installPrompt = null; toast('Ruby House app install ஆனது ✓', 3500); if (route() === 'home') render(); });
if ('serviceWorker' in navigator && location.protocol === 'https:' && !IN_FRAME) { window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { })); }
function installBanner() {
  if (IN_FRAME || isStandalone()) return '';
  try { if (localStorage.getItem('ruby_install_x') === today()) return ''; } catch (e) { }
  return `<div class="install" id="instBar"><img src="${$('.top img').getAttribute('src')}" alt="" style="background:#fff;padding:4px"><div style="flex:1"><b>Ruby House App</b><span class="small">Phone-இல் install செய்யுங்கள்; ஒரு தொடுகையில் திறக்கலாம்</span></div><button type="button" class="btn sm" id="instBtn">Install</button><button type="button" class="x" id="instX" aria-label="மூடு">×</button></div>`;
}
function bindInstall() {
  $('#instBtn')?.addEventListener('click', async () => {
    if (installPrompt) { installPrompt.prompt(); const r = await installPrompt.userChoice.catch(() => null); installPrompt = null; if (r && r.outcome === 'accepted') toast('Install ஆகிறது…'); return; }
    modal(isIOS
      ? `<h3>iPhone / iPad-இல் install செய்ய</h3><ol><li>இந்தப் பக்கத்தை <b>Safari</b>-இல் திறக்கவும்.</li><li>கீழே உள்ள <b>Share</b> பொத்தானை (□↑) அழுத்தவும்.</li><li><b>Add to Home Screen</b> → <b>Add</b>.</li></ol><p class="muted small">Home screen-இல் Ruby House logo தோன்றும்.</p><button class="btn" data-close type="button">சரி</button>`
      : `<h3>Phone-இல் install செய்ய</h3><ol><li>இந்தப் பக்கத்தை <b>Chrome</b>-இல் திறக்கவும்.</li><li>மேலே வலது பக்கம் <b>⋮</b> (மூன்று புள்ளி) அழுத்தவும்.</li><li><b>Install app</b> அல்லது <b>Add to Home screen</b> → <b>Install</b>.</li></ol><p class="muted small">Home screen-இல் Ruby House logo தோன்றும்; app போலவே திறக்கும்.</p><button class="btn" data-close type="button">சரி</button>`);
  });
  $('#instX')?.addEventListener('click', () => { try { localStorage.setItem('ruby_install_x', today()); } catch (e) { } $('#instBar')?.remove(); });
}

/* ================= SPORTS BACKGROUND + INTRO ================= */
const FX_ICONS = ['G2', 'G1', 'run', 'G8', 'G6', 'relay', 'G4', 'trophy', 'G3', 'field', 'G5', 'medal', 'G7', 'road', 'stop', 'flag'];
const FX_POS = [[6, 14], [88, 10], [22, 30], [76, 27], [9, 56], [91, 50], [28, 78], [68, 84], [47, 7], [52, 93], [4, 88], [93, 86], [7, 36], [93, 33], [18, 3], [84, 72]];
function setupFx() {
  const fx = $('#bgfx'); const logo = $('.top img').getAttribute('src');
  fx.innerHTML = `<img class="wm" src="${logo}" alt="" style="right:-9vw;bottom:-5vh;width:min(62vw,540px);transform:rotate(-12deg)"><img class="wm" src="${logo}" alt="" style="left:-7vw;top:20vh;width:min(36vw,270px);transform:rotate(10deg)">` +
    FX_ICONS.map((ic, i) => `<span class="fxi" style="left:${FX_POS[i][0]}%;top:${FX_POS[i][1]}%;--sz:${28 + (i * 7) % 34}px;--d:${7 + (i * 3) % 9}s">${ico(ic, '')}</span>`).join('');
  const splash = $('#splash');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false; try { seen = !!sessionStorage.getItem('ruby_intro'); } catch (e) { }
  if (reduce || seen) { splash.classList.add('gone'); return; }
  try { const t = JSON.parse(localStorage.getItem('ruby_title') || 'null'); if (t && t.logo) $('#spSkip').insertAdjacentHTML('beforebegin', `<div class="sp-pw"><span>Powered by</span><img src="${esc(t.logo)}" alt=""><b>${esc(t.name)}</b></div>`); } catch (e) { }
  try { sessionStorage.setItem('ruby_intro', '1'); } catch (e) { }
  document.body.classList.add('intro');
  const W = innerWidth, H = innerHeight, els = $$('.fxi', fx);
  // every icon starts folded inside a wing of the falcon, then bursts out to its place
  els.forEach((el, i) => { const x = FX_POS[i][0] / 100 * W, y = FX_POS[i][1] / 100 * H; const ox = W / 2 + (x < W / 2 ? -1 : 1) * Math.min(W * 0.2, 150), oy = H * 0.42; el.style.transition = 'none'; el.style.transform = `translate(${ox - x}px,${oy - y}px) scale(.2)`; el.style.opacity = '0'; });
  void fx.offsetWidth;
  const timers = [];
  els.forEach((el, i) => timers.push(setTimeout(() => { el.classList.add('fly'); el.style.transition = ''; el.style.transform = ''; el.style.opacity = ''; }, 1300 + i * 70)));
  let done = false;
  const finish = () => { if (done) return; done = true; timers.forEach(clearTimeout); els.forEach(el => { el.style.transition = ''; el.style.transform = ''; el.style.opacity = ''; }); splash.classList.add('out'); document.body.classList.remove('intro'); setTimeout(() => { splash.classList.add('gone'); els.forEach(el => el.classList.remove('fly')); }, 1050); };
  timers.push(setTimeout(finish, 5400));
  $('#spSkip').addEventListener('click', finish);
}
setupFx();

/* ================= START ================= */
(async function start() {
  if (!LIVE) { S.db = demoLoad(); demoSave(); try { S.role = sessionStorage.getItem('ruby_role') || null; } catch (e) { } }
  else {
    const { data } = await sb.auth.getSession();
    if (data?.session) { const { data: r } = await sb.rpc('my_role'); S.role = r || null; if (S.role) { try { await liveLoad(); } catch (e) { toast(e.message); } } }
  }
  await loadBoard();
  try { const ix = sessionStorage.getItem('ruby_ix'); if (ix) S.me = await loadPortal(ix); } catch (e) { }
  render();
})();
}
