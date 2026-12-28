// 織織記 — Scriptable 小工具
// 安裝：在 Scriptable 新增腳本，命名為「chichiki」（一定要這個名字），把這整份貼上。
// 之後在織織記「設定 → 同步到小工具」按「同步」，就會把目前作品的排數送到這裡。

const OPEN_URL = 'https://chichiki.pages.dev/';   // 點小工具時打開的網址
const FILE = 'chichiki-widget.json';

const fm = FileManager.local();
const path = fm.joinPath(fm.documentsDirectory(), FILE);

// ---- 從織織記同步過來：存下資料 ----
const q = args.queryParameters || {};
if (q.d) {
  let ok = true;
  try { JSON.parse(q.d); fm.writeString(path, q.d); } catch (e) { ok = false; }
  const a = new Alert();
  a.title = ok ? '已同步到小工具' : '同步失敗';
  a.message = ok ? '可以回到織織記繼續鉤了。小工具會在幾分鐘內更新。' : '收到的資料看不懂，請再按一次同步。';
  a.addAction('好');
  await a.present();
  Script.complete();
} else {
  await showWidget();
}

async function showWidget() {

// ---- 讀取資料 ----
let d = null;
if (fm.fileExists(path)) {
  try { d = JSON.parse(fm.readString(path)); } catch (e) { d = null; }
}

// ---- 畫小工具 ----
const dark = Device.isUsingDarkAppearance();
const C = dark
  ? { bg: '#2a2323', ink: '#f0e6e3', accent: '#e08a92', soft: '#a8958f' }
  : { bg: '#fdf6f0', ink: '#4a3b3b', accent: '#d9777f', soft: '#9b8580' };

const w = new ListWidget();
w.backgroundColor = new Color(C.bg);
w.url = OPEN_URL;
w.setPadding(12, 14, 12, 14);
const family = config.widgetFamily || 'small';

function text(s, size, color, bold) {
  const t = w.addText(s);
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  t.textColor = new Color(color);
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.6;
  return t;
}

if (!d) {
  text('織織記', 16, C.accent, true);
  w.addSpacer(6);
  text('還沒有資料', 13, C.ink, false);
  w.addSpacer(2);
  const t = text('在織織記「設定 → 同步到小工具」按同步', 11, C.soft, false);
  t.lineLimit = 3;
} else {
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
}

if (config.runsInWidget) {
  Script.setWidget(w);
} else {
  await w.presentSmall();   // 在 Scriptable 裡直接執行時，先預覽小工具的樣子
}
Script.complete();
}
