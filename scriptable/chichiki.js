// 織織記 — Scriptable 小工具
// 安裝：在 Scriptable 新增腳本，命名為「chichiki」（一定要這個名字），把這整份貼上。
//
// 用法：點主畫面上的小工具 → 在 Scriptable 裡打開織織記 → 照常計數 → 按左上角「Close」關掉。
// 關掉時（以及開著的時候每 5 秒）會自動讀出目前作品的排數，小工具過幾分鐘就會更新。
// 注意：這裡打開的織織記，資料和主畫面那個織織記是分開的，第一次請用備份碼搬過來。

const APP_URL = 'https://chichiki.pages.dev/';      // 要打開的織織記網址（測試版改成 https://test.chichiki.pages.dev/）
const SELF_URL = 'scriptable:///run/chichiki';      // 點小工具時執行這個腳本
const FILE = 'chichiki-widget.json';

const fm = FileManager.local();
const path = fm.joinPath(fm.documentsDirectory(), FILE);

const save = d => fm.writeString(path, JSON.stringify(d));
const load = () => { try { return fm.fileExists(path) ? JSON.parse(fm.readString(path)) : null; } catch (e) { return null; } };

// 從織織記網頁的儲存空間讀出目前作品（名稱、所屬作品、計數、計法、這一圈）
const READ_JS = `(() => {
  try {
    const data = JSON.parse(localStorage.getItem('crochet-projects') || 'null');
    const cfg = JSON.parse(localStorage.getItem('crochet-counter-settings') || '{}') || {};
    if (!data || !data.projects) return null;
    const p = data.projects.find(x => x.id === data.active) || data.projects[0];
    if (!p) return null;
    const par = p.parent ? data.projects.find(x => x.id === p.parent) : null;
    const c = p.count || 0, now = cfg.countMode === 'current', list = p.rounds || [];
    const r = list[now ? c - 1 : c];
    return JSON.stringify({ n: p.name || '未命名作品', p: par ? (par.name || '') : '', c, m: now ? 'current' : 'done',
      r: r ? String(r.s || r.t || '').slice(0, 80) : '', k: list.length, t: Date.now() });
  } catch (e) { return null; }
})()`;

async function grab(wv) {
  try {
    const s = await wv.evaluateJavaScript(READ_JS);
    if (s) { const d = JSON.parse(s); const old = load(); if (!old || old.c !== d.c || old.n !== d.n || old.r !== d.r) save(d); }
  } catch (e) {}
}

const q = args.queryParameters || {};
if (q.d) {
  // 舊的「同步到小工具」按鈕：直接存下送來的資料
  let ok = true;
  try { save(JSON.parse(q.d)); } catch (e) { ok = false; }
  const a = new Alert();
  a.title = ok ? '已同步到小工具' : '同步失敗';
  a.message = ok ? '可以回到織織記繼續鉤了。' : '收到的資料看不懂，請再按一次同步。';
  a.addAction('好');
  await a.present();
  Script.complete();
} else if (config.runsInWidget) {
  Script.setWidget(makeWidget(load()));
  Script.complete();
} else {
  // 在 Scriptable 裡打開織織記，開著時每 5 秒、關掉時再讀一次
  const wv = new WebView();
  await wv.loadURL(APP_URL);
  const timer = Timer.schedule(5000, true, () => { grab(wv); });
  await wv.present(true);
  timer.invalidate();
  await grab(wv);
  Script.complete();
}

function makeWidget(d) {
  const dark = Device.isUsingDarkAppearance();
  const C = dark
    ? { bg: '#2a2323', ink: '#f0e6e3', accent: '#e08a92', soft: '#a8958f' }
    : { bg: '#fdf6f0', ink: '#4a3b3b', accent: '#d9777f', soft: '#9b8580' };
  const w = new ListWidget();
  w.backgroundColor = new Color(C.bg);
  w.url = SELF_URL;
  w.setPadding(12, 14, 12, 14);
  w.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);   // 請 iOS 盡量 5 分鐘後再更新
  const family = config.widgetFamily || 'small';
  const text = (s, size, color, bold) => {
    const t = w.addText(s);
    t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
    t.textColor = new Color(color);
    t.lineLimit = 1;
    t.minimumScaleFactor = 0.6;
    return t;
  };
  if (!d) {
    text('織織記', 16, C.accent, true);
    w.addSpacer(6);
    text('點我打開織織記', 13, C.ink, false);
    w.addSpacer(2);
    const t = text('計數後關掉，這裡就會顯示排數', 11, C.soft, false);
    t.lineLimit = 3;
    return w;
  }
  if (d.p) text(d.p, 11, C.soft, false);
  text(d.n || '未命名作品', 15, C.ink, true);
  w.addSpacer();
  text(String(d.c || 0), family === 'small' ? 44 : 48, C.accent, true);
  text(d.m === 'current' ? '目前第 ' + d.c + ' 行' : '已經織完 ' + d.c + ' 行', 12, C.ink, false);
  if (family !== 'small' && d.r) {
    w.addSpacer(4);
    const t = text('這一圈：' + d.r, 11, C.soft, false);
    t.lineLimit = 2;
  }
  w.addSpacer(4);
  if (d.t) {
    const dt = w.addDate(new Date(d.t));
    dt.applyRelativeStyle();
    dt.font = Font.systemFont(9);
    dt.textColor = new Color(C.soft);
  }
  return w;
}
