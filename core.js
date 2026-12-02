/* ========== core.js ==========
   Өгөгдлийн давхарга. Ажилтны сайт болон /admin хоёулаа энийг ашиглана.

   Хоёр горим (config.js-ээр сонгогдоно):
   - ТУРШИЛТЫН горим (config.js хоосон): өгөгдөл хөтөчийн localStorage-д хадгалагдана.
   - БОДИТ горим (config.js-д Supabase URL, key оруулсан): өгөгдөл Supabase database-д
     хадгалагдаж бүх хэрэглэгч нэг өгөгдөл харна. Нэвтрэлт, эрхийн хяналтыг Supabase хийнэ.

   Бүх бизнес логик (цаг, цалин, чөлөө, даалгавар) нэг газар бичигдсэн бөгөөд
   санах ой дахь DB объект дээр ажиллаад, өөрчлөлт бүрийг сонгосон горимоор хадгална. */

var CFG = window.APP_CONFIG || {};
var REMOTE = !!(CFG.supabaseUrl && CFG.supabaseKey);
var sb = null;
if (REMOTE && window.supabase && window.supabase.createClient) {
  sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey);
}

// Туршилтын горимд ашиглах үндсэн админ (бодит горимд ашиглагдахгүй)
var ACCOUNT = { email: "octo.nothing77@gmail.com", password: "12345678", name: "Админ", role: "Админ" };

var WORK_DAY_HOURS = 8;                    // 8 цагаас хэтэрсэн хэсэг нь илүү цаг
var OT_RATE = 1;                           // ажлын өдөр 8 цагаас хэтэрсэн (22:00 хүртэлх) цагийн үржвэр
var NIGHT_HOUR = 22;                       // энэ цагаас хойших илүү цаг
var NIGHT_RATE = 1.5;                      // 22:00-оос хойших илүү цагийн үржвэр
var WEEKEND_RATE = 2;                      // Бямба/Ням (бүх нийтийн амралтын өдөр) ажилласан цагийн үржвэр
var MAX_SESSION_MS = 16 * 60 * 60 * 1000;  // гарахаа мартсан session-ийг 16 цагаар таслана
var DAY_MS = 24 * 60 * 60 * 1000;
var DAY_NAMES = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];
var LEAVE_TYPES = [
  { name: "Ээлжийн амралт", paid: true },
  { name: "Өвчний чөлөө", paid: true },
  { name: "Цалингүй чөлөө", paid: false }
];

/* ---------- Ерөнхий туслах функцүүд ---------- */
function pad2(n) { return n < 10 ? "0" + n : "" + n; }
function dateKey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function monthKey(year, month) { return year + "-" + pad2(month + 1); }

function newId() {
  if (window.crypto && window.crypto.randomUUID) { return window.crypto.randomUUID(); }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    var r = Math.random() * 16 | 0;
    return (c === "x" ? r : (r & 3 | 8)).toString(16);
  });
}

function escapeHtml(value) {
  return String(value === null || value === undefined ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function fmtMoney(n) { return Math.round(n).toLocaleString("en-US") + "₮"; }
function fmtHours(h) { var t = Math.round(h * 60); return Math.floor(t / 60) + " цаг " + pad2(t % 60) + " мин"; }
function fmtClock(iso) { var d = new Date(iso); return pad2(d.getHours()) + ":" + pad2(d.getMinutes()); }
function fmtDateTime(iso) { var d = new Date(iso); return dateKey(d) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()); }

function parseSkills(text) {
  return String(text || "").split(",").map(function (s) { return s.trim(); })
    .filter(function (s) { return s !== ""; }).slice(0, 8);
}

// Жижиг мэдэгдэл (алдаа, амжилт)
function notify(message, kind) {
  try {
    var t = document.createElement("div");
    t.className = "toast" + (kind === "ok" ? " ok" : "");
    t.textContent = message;
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) { t.parentNode.removeChild(t); } }, 6000);
  } catch (e) { /* DOM байхгүй үед */ }
}

function showFatal(error) {
  var msg = error && error.message ? error.message : String(error);
  console.error(error);
  document.body.insertAdjacentHTML("afterbegin", '<div class="fatal">Системд алдаа гарлаа: ' + escapeHtml(msg) + "</div>");
}

/* ---------- Өгөгдлийн сан (санах ой дахь хуулбар) ---------- */
function emptyDB() {
  return { accounts: [], log: [], sessions: {}, tasks: [], requests: [], pay: {}, leaves: [], news: [], board: null };
}

var DB = emptyDB();
// Туршилтын горимд админ болон ажилтны сайт тусдаа нэвтрэлттэй (нэг хөтөч дээр хоёуланг туршиж болно).
// Бодит горимд Supabase-ийн нэг session хоёр сайтад хамаарна.
var SESSION_KEY = /\/admin(\/|$)/.test(window.location.pathname) ? "cb_session_admin" : "cb_session";
var SESSION_ID = null;     // нэвтэрсэн хэрэглэгчийн id
var PENDING = 0;           // сервер рүү хадгалагдаж буй өөрчлөлтийн тоо
var MUTATIONS = 0;        // нийт хийсэн өөрчлөлтийн тоо (арын шинэчлэл хуучирсан эсэхийг мэдэхэд)
var QUEUE = Promise.resolve();

function whenReady(fn) { READY.then(fn, showFatal); }
function flush() { return QUEUE; }

/* ---------- Түр кэш (хуудас шилжихэд саатахгүйн тулд) ----------
   Бодит горимд өгөгдлийг tab-ийн sessionStorage-д хадгалж, дараагийн хуудас шууд
   үүгээр зурагдана. Шинэ өгөгдлийг арын горимд татаад хуудсыг дахин зурна. */
var CACHE_KEY = "cb_cache_v1";
function saveCache() {
  if (!REMOTE || !SESSION_ID) { return; }
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ uid: SESSION_ID, db: DB })); } catch (e) { /* дүүрсэн бол алгасна */ }
}
function loadCache(uid) {
  try {
    var c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (c && c.uid === uid && c.db && typeof c.db === "object") {
      var blank = emptyDB();
      for (var k in blank) { if (c.db[k] === undefined) { c.db[k] = blank[k]; } }
      DB = c.db;
      return true;
    }
  } catch (e) { /* хоосон */ }
  return false;
}
function clearCache() { try { sessionStorage.removeItem(CACHE_KEY); } catch (e) { /* хоосон */ } }
function notifyChanged() {
  if (typeof window.updateHeader === "function") { window.updateHeader(); }
  if (typeof window.onDataChanged === "function") { window.onDataChanged(); }
}

// Сервер рүү хадгалах үйлдлүүдийг дарааллаар нь гүйцэтгэнэ
function track(fn) {
  PENDING++;
  MUTATIONS++;
  saveCache();
  QUEUE = QUEUE.then(fn).then(function (r) {
    if (r && r.error) { throw r.error; }
  }).catch(function (e) {
    notify("Хадгалж чадсангүй: " + (e && e.message ? e.message : e));
    console.error(e);
  }).then(function () { PENDING--; });
  return QUEUE;
}

/* ----- Туршилтын горимын хадгалалт ----- */
function loadLocal() {
  var data = null;
  try { data = JSON.parse(localStorage.getItem("cb_db2") || "null"); } catch (e) { data = null; }
  var blank = emptyDB();
  if (!data || typeof data !== "object") { data = blank; }
  for (var k in blank) { if (data[k] === undefined) { data[k] = blank[k]; } }
  DB = data;
  var hasMain = false;
  for (var i = 0; i < DB.accounts.length; i++) { if (DB.accounts[i].id === ACCOUNT.email) { hasMain = true; } }
  if (!hasMain) {
    DB.accounts.unshift(blankAccount({ id: ACCOUNT.email, email: ACCOUNT.email, password: ACCOUNT.password, name: ACCOUNT.name, role: "Админ" }));
    saveLocal();
  }
}

function saveLocal() { localStorage.setItem("cb_db2", JSON.stringify(DB)); }

// Өөр tab өөрчилсөн байж болох тул бичихийн өмнө дахин уншина
function bw() { if (!REMOTE) { loadLocal(); } }

window.addEventListener("storage", function (e) {
  if (!REMOTE && e.key === "cb_db2") {
    loadLocal();
    if (typeof window.onDataChanged === "function") { window.onDataChanged(); }
  }
});

/* ----- Бодит горимын (Supabase) өгөгдөл унших ----- */
function qAll(table, build) {
  var q = sb.from(table).select("*");
  if (build) { q = build(q); }
  return q.then(function (r) {
    if (r.error) { console.warn(table + ": " + r.error.message); return []; }
    return r.data || [];
  });
}

function mapProfile(row) {
  return {
    id: row.id, email: row.email || "", name: row.name || "", role: row.role || "Хэрэглэгч",
    position: row.position || "", department: row.department || "", education: row.education || "",
    experience: row.experience || "", skills: row.skills || [], phone: row.phone || "", bio: row.bio || "",
    baseSalary: 0, active: row.active !== false
  };
}

function refreshRemote() {
  if (PENDING > 0) { return Promise.resolve(); }   // хадгалагдаж дуустал хуучин өгөгдлөөр дарахгүй
  var ver = MUTATIONS;
  var cutoff = dateKey(new Date(Date.now() - 400 * DAY_MS));
  return Promise.all([
    qAll("profiles"), qAll("directory"), qAll("compensation"),
    qAll("work_log", function (q) { return q.gte("date", cutoff); }),
    qAll("sessions"), qAll("tasks"), qAll("requests"), qAll("pay"), qAll("leaves"),
    qAll("announcements", function (q) { return q.order("created_at", { ascending: false }); }),
    sb.rpc("get_leaderboard")
  ]).then(function (r) {
    if (PENDING > 0 || ver !== MUTATIONS) { return; }   // татаж байх хугацаанд өөрчлөлт орсон бол хуучин өгөгдлөөр дарахгүй
    var accs = {};
    r[1].forEach(function (row) { accs[row.id] = mapProfile(row); });
    r[0].forEach(function (row) { accs[row.id] = mapProfile(row); });
    r[2].forEach(function (c) { if (accs[c.user_id]) { accs[c.user_id].baseSalary = Number(c.base_salary) || 0; } });
    DB.accounts = Object.keys(accs).map(function (k) { return accs[k]; });

    DB.log = r[3].map(function (w) { return { uid: w.user_id, date: w.date, start: w.start_at, end: w.end_at, ms: Number(w.ms) }; });
    DB.sessions = {};
    r[4].forEach(function (s) { DB.sessions[s.user_id] = { startTime: s.start_at }; });
    DB.tasks = r[5].map(function (t) {
      return { id: t.id, uid: t.user_id, title: t.title, due: t.due || "", month: t.month, status: t.status, createdAt: t.created_at, doneAt: t.done_at };
    });
    DB.requests = r[6].map(function (q) {
      return { id: q.id, from: q.from_id, to: q.to_id, fromName: q.from_name || "", message: q.message, date: q.created_at };
    });
    DB.pay = {};
    r[7].forEach(function (p) {
      DB.pay[p.user_id + "|" + p.month] = {
        bonus: Number(p.bonus) || 0, paid: !!p.paid, paidAmount: Number(p.paid_amount) || 0, paidAt: p.paid_at,
        received: !!p.received, receivedAt: p.received_at
      };
    });
    DB.leaves = r[8].map(function (l) {
      return { id: l.id, uid: l.user_id, type: l.type, from: l.from_date, to: l.to_date, reason: l.reason || "",
        status: l.status, note: l.note || "", createdAt: l.created_at, decidedAt: l.decided_at };
    });
    DB.news = r[9].map(function (n) { return { id: n.id, title: n.title, body: n.body || "", author: n.author || "", createdAt: n.created_at }; });
    if (!r[10].error && r[10].data) { DB.board = r[10].data; }
    saveCache();
  });
}

// Хуудас нээлттэй байхад өгөгдлийг шинэчилнэ
function refreshData() {
  if (REMOTE) { return refreshRemote(); }
  loadLocal();
  return Promise.resolve();
}

function boot() {
  if (REMOTE) {
    if (!sb) { return Promise.reject(new Error("Supabase сан ачаалагдсангүй. Интернэт холболтоо шалгана уу.")); }
    return sb.auth.getSession().then(function (r) {
      SESSION_ID = r.data && r.data.session ? r.data.session.user.id : null;
      // Кэш байвал шууд харуулаад, шинэчлэлийг арын горимд хийнэ
      if (SESSION_ID && loadCache(SESSION_ID)) {
        refreshRemote().then(notifyChanged, function (e) { console.warn(e); });
        return;
      }
      return refreshRemote();
    });
  }
  loadLocal();
  SESSION_ID = localStorage.getItem(SESSION_KEY);
  return Promise.resolve();
}

var READY = boot();

/* ---------- Бүртгэл ---------- */
function blankAccount(a) {
  return {
    id: a.id, email: a.email || "", password: a.password || "", name: a.name || "", role: a.role || "Хэрэглэгч",
    position: a.position || "", department: a.department || "", education: a.education || "",
    experience: a.experience || "", skills: Array.isArray(a.skills) ? a.skills : [], phone: a.phone || "",
    bio: a.bio || "", baseSalary: Number(a.baseSalary) || 0, active: a.active !== false
  };
}

function getAccounts() { return DB.accounts.filter(function (a) { return a.active !== false; }); }
function getEmployees() { return getAccounts().filter(function (a) { return a.role === "Ажилтан"; }); }

function findAccountById(id) {
  if (!id) { return null; }
  var list = getAccounts();
  for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
  return null;
}

function findAccountByEmail(email) {
  if (!email) { return null; }
  var list = DB.accounts;   // идэвхгүйг ч оруулна (дахин идэвхжүүлэхэд хэрэгтэй)
  for (var i = 0; i < list.length; i++) {
    if ((list[i].email || "").toLowerCase() === String(email).toLowerCase()) { return list[i]; }
  }
  return null;
}

function isMainAdmin(id) { return !REMOTE && id === ACCOUNT.email; }

var PROFILE_COLUMNS = ["name", "role", "position", "department", "education", "experience", "skills", "phone", "bio", "active"];

// Бүртгэлийн мэдээллийг засна. Нууц үг энд солигдохгүй (changePassword-ийг ашиглана)
function updateAccount(id, patch) {
  bw();
  var acc = null;
  for (var i = 0; i < DB.accounts.length; i++) { if (DB.accounts[i].id === id) { acc = DB.accounts[i]; } }
  if (acc === null) { return Promise.resolve(); }
  for (var key in patch) { if (key !== "password" || !REMOTE) { acc[key] = patch[key]; } }
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }

  var row = {};
  PROFILE_COLUMNS.forEach(function (c) { if (patch[c] !== undefined) { row[c] = patch[c]; } });
  return track(function () {
    var p = Object.keys(row).length ? sb.from("profiles").update(row).eq("id", id) : Promise.resolve({});
    return p.then(function (r) {
      if (r.error || patch.baseSalary === undefined) { return r; }
      return sb.from("compensation").upsert({ user_id: id, base_salary: Number(patch.baseSalary) || 0 });
    });
  });
}

/* Шинэ бүртгэл үүсгэнэ. Promise -> { error } эсвэл { account, note } */
function createAccount(data) {
  var email = String(data.email).trim().toLowerCase();
  var existing = findAccountByEmail(email);
  if (existing && existing.active !== false) { return Promise.resolve({ error: "Ийм имэйл бүртгэгдсэн байна." }); }

  if (!REMOTE) {
    bw();
    if (existing) {   // идэвхгүй болсон бүртгэлийг дахин идэвхжүүлнэ
      var patch = { name: data.name, role: data.role, position: data.position, department: data.department,
        education: data.education, experience: data.experience, skills: data.skills, phone: data.phone,
        baseSalary: data.baseSalary, active: true, password: data.password };
      updateAccount(existing.id, patch);
      return Promise.resolve({ account: existing });
    }
    var acc = blankAccount({ id: email, email: email, password: data.password, name: data.name, role: data.role,
      position: data.position, department: data.department, education: data.education, experience: data.experience,
      skills: data.skills, phone: data.phone, baseSalary: data.baseSalary });
    DB.accounts.push(acc);
    saveLocal();
    return Promise.resolve({ account: acc });
  }

  function finish(id, note) {
    var fields = { name: data.name, role: data.role, position: data.position, department: data.department,
      education: data.education, experience: data.experience, skills: data.skills, phone: data.phone,
      baseSalary: data.baseSalary, active: true };
    var acc = findAccountById(id) || (function () {
      var a = blankAccount({ id: id, email: email });
      DB.accounts.push(a);
      return a;
    })();
    acc.email = email;
    return updateAccount(id, fields).then(function () { return { account: acc, note: note }; });
  }

  if (existing) { return finish(existing.id, "Бүртгэл дахин идэвхжлээ. Өмнөх нууц үг хэвээр хүчинтэй."); }

  // Админы session-ийг алдахгүйн тулд түр тусдаа client-ээр бүртгэнэ
  var tmp = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  return tmp.auth.signUp({ email: email, password: data.password, options: { data: { name: data.name } } }).then(function (r) {
    if (r.error) { return { error: r.error.message }; }
    var user = r.data && r.data.user;
    if (!user || (user.identities && user.identities.length === 0)) { return { error: "Ийм имэйл Supabase дээр бүртгэгдсэн байна." }; }
    return finish(user.id, null);
  });
}

/* ---------- Нэвтрэлт ---------- */
function signIn(email, password) {
  email = String(email).trim().toLowerCase();
  if (!REMOTE) {
    loadLocal();
    for (var i = 0; i < DB.accounts.length; i++) {
      var a = DB.accounts[i];
      if (a.active !== false && (a.email || "").toLowerCase() === email && a.password === password) {
        SESSION_ID = a.id;
        localStorage.setItem(SESSION_KEY, a.id);
        return Promise.resolve({ account: a });
      }
    }
    return Promise.resolve({ error: "Ийм бүртгэл олдсонгүй." });
  }
  return sb.auth.signInWithPassword({ email: email, password: password }).then(function (r) {
    if (r.error) { return { error: "Имэйл эсвэл нууц үг буруу байна." }; }
    SESSION_ID = r.data.user.id;
    return refreshRemote().then(function () {
      var acc = findAccountById(SESSION_ID);
      if (acc) { return { account: acc }; }
      return sb.auth.signOut().then(function () {
        SESSION_ID = null;
        return { error: "Бүртгэл идэвхжээгүй байна. Админтай холбогдоно уу." };
      });
    });
  });
}

function signOutUser() {
  var uid = SESSION_ID;
  var acc = findAccountById(uid);
  if (acc && acc.role === "Ажилтан") { endWorkSession(uid); }   // ажлын цагийг хаана
  return flush().then(function () {
    SESSION_ID = null;
    clearCache();
    if (!REMOTE) { localStorage.removeItem(SESSION_KEY); return null; }
    return sb.auth.signOut();
  });
}

function changePassword(newPassword) {
  if (!REMOTE) {
    bw();
    var acc = null;
    for (var i = 0; i < DB.accounts.length; i++) { if (DB.accounts[i].id === SESSION_ID) { acc = DB.accounts[i]; } }
    if (acc) { acc.password = newPassword; saveLocal(); }
    return Promise.resolve({});
  }
  return sb.auth.updateUser({ password: newPassword }).then(function (r) {
    return r.error ? { error: r.error.message } : {};
  });
}

function currentAccount() { return findAccountById(SESSION_ID); }
function getAdmin() { var a = currentAccount(); return a && a.role === "Админ" ? a : null; }
// Ажилтны сайт: админ эрхтэй хэрэглэгчийг энд нэвтэрсэн гэж үзэхгүй
function getAccount() { var a = currentAccount(); return a && a.role !== "Админ" ? a : null; }
function getUser() { var a = getAccount(); return a ? a.id : null; }
function getRole() { var a = getAccount(); return a ? a.role : null; }

/* ---------- Ажлын цагийн session ---------- */
function getWorkLog() { return DB.log; }
function getOpenSessions() { return DB.sessions; }

// Эхлэх, дуусах хугацааг өдрөөр таслана (шөнө дундаас цааш үргэлжилбэл хоёр өдөрт хуваагдана)
function makeSegments(uid, start, end) {
  var out = [];
  var cursor = new Date(start.getTime());
  while (cursor.getTime() < end.getTime()) {
    var midnight = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
    var segEnd = midnight.getTime() < end.getTime() ? midnight : end;
    out.push({ uid: uid, date: dateKey(cursor), start: cursor.toISOString(), end: segEnd.toISOString(), ms: segEnd.getTime() - cursor.getTime() });
    cursor = segEnd;
  }
  return out;
}

function finishSession(uid, endDate) {
  bw();
  var session = DB.sessions[uid];
  if (!session) { return null; }
  var start = new Date(session.startTime);
  var segments = makeSegments(uid, start, endDate);
  for (var i = 0; i < segments.length; i++) { DB.log.push(segments[i]); }
  delete DB.sessions[uid];
  if (!REMOTE) {
    saveLocal();
  } else {
    var rows = segments.map(function (s) { return { user_id: uid, date: s.date, start_at: s.start, end_at: s.end, ms: s.ms }; });
    track(function () {
      var p = rows.length ? sb.from("work_log").insert(rows) : Promise.resolve({});
      return p.then(function (r) { return r.error ? r : sb.from("sessions").delete().eq("user_id", uid); });
    });
  }
  return { startTime: session.startTime, endTime: endDate.toISOString(), durationMs: Math.max(0, endDate.getTime() - start.getTime()), segments: segments };
}

function getWorkSession(uid) {
  uid = uid || getUser();
  if (!uid) { return null; }
  var session = DB.sessions[uid];
  if (!session || !session.startTime) { return null; }
  var start = new Date(session.startTime);
  if (Date.now() - start.getTime() > MAX_SESSION_MS) {   // гарахаа мартсан
    finishSession(uid, new Date(start.getTime() + MAX_SESSION_MS));
    return null;
  }
  return session;
}

function startWorkSession(uid) {
  uid = uid || getUser();
  if (!uid) { return null; }
  bw();
  var existing = getWorkSession(uid);
  if (existing) { return existing; }
  var session = { startTime: new Date().toISOString() };
  DB.sessions[uid] = session;
  if (!REMOTE) { saveLocal(); }
  else { track(function () { return sb.from("sessions").upsert({ user_id: uid, start_at: session.startTime }); }); }
  return session;
}

function endWorkSession(uid) {
  uid = uid || getUser();
  if (!uid) { return null; }
  var session = getWorkSession(uid);
  if (!session) { return null; }
  var now = new Date();
  var start = new Date(session.startTime);
  var end = now.getTime() - start.getTime() > MAX_SESSION_MS ? new Date(start.getTime() + MAX_SESSION_MS) : now;
  return finishSession(uid, end);
}

/* ---------- Календарь дээрх өдөр бүрийн ажилласан цаг ---------- */
function addSegments(map, segments, live) {
  for (var i = 0; i < segments.length; i++) {
    var s = segments[i];
    var entry = map[s.date];
    if (!entry) { entry = map[s.date] = { ms: 0, first: s.start, last: s.end, live: false, segs: [] }; }
    entry.ms += s.ms;
    entry.segs.push({ start: s.start, end: s.end });
    if (s.start < entry.first) { entry.first = s.start; }
    if (s.end > entry.last) { entry.last = s.end; }
    if (live) { entry.live = true; }
  }
}

// year, month (0-11) -> { "2026-11-26": { ms, first, last, live } }
function getDaySummary(uid, year, month) {
  var prefix = monthKey(year, month) + "-";
  var map = {};
  var mine = DB.log.filter(function (r) { return r.uid === uid && r.date.indexOf(prefix) === 0; });
  addSegments(map, mine, false);
  var session = getWorkSession(uid);   // яг одоо ажиллаж буй хэсгийг бас нэмнэ
  if (session) {
    var live = makeSegments(uid, new Date(session.startTime), new Date());
    addSegments(map, live.filter(function (s) { return s.date.indexOf(prefix) === 0; }), true);
  }
  return map;
}

function weekdaysBetween(year, month, fromDay, toDay) {
  var count = 0;
  for (var d = fromDay; d <= toDay; d++) {
    var g = new Date(year, month, d).getDay();
    if (g !== 0 && g !== 6) { count++; }
  }
  return count;
}

function clearWorkHistory() {
  bw();
  DB.log = [];
  DB.sessions = {};
  DB.board = null;
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }
  return track(function () {
    return sb.from("work_log").delete().gte("date", "1970-01-01").then(function (r) {
      return r.error ? r : sb.from("sessions").delete().gte("start_at", "1970-01-01");
    });
  });
}

/* ---------- Чөлөө, амралт ---------- */
function leaveIsPaid(type) {
  for (var i = 0; i < LEAVE_TYPES.length; i++) { if (LEAVE_TYPES[i].name === type) { return LEAVE_TYPES[i].paid; } }
  return false;
}

function eachDay(fromKey, toKey, callback) {
  var d = new Date(fromKey + "T00:00:00");
  var end = new Date(toKey + "T00:00:00");
  var guard = 0;
  while (d.getTime() <= end.getTime() && guard++ < 400) {
    callback(d);
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  }
}

// Сарын ажлын өдрүүдэд (Даваа-Баасан) оногдох чөлөө: { "2026-11-24": { type, paid } }
function getLeaveDays(uid, year, month, status) {
  var map = {};
  var prefix = monthKey(year, month) + "-";
  DB.leaves.forEach(function (l) {
    if (l.uid !== uid || l.status !== (status || "approved")) { return; }
    eachDay(l.from, l.to, function (d) {
      var g = d.getDay();
      if (g === 0 || g === 6) { return; }
      var key = dateKey(d);
      if (key.indexOf(prefix) === 0) { map[key] = { type: l.type, paid: leaveIsPaid(l.type) }; }
    });
  });
  return map;
}

function countWeekdays(fromKey, toKey) {
  var n = 0;
  eachDay(fromKey, toKey, function (d) { var g = d.getDay(); if (g !== 0 && g !== 6) { n++; } });
  return n;
}

function getLeaves() { return DB.leaves.slice(); }

function addLeave(uid, type, from, to, reason) {
  bw();
  var leave = { id: newId(), uid: uid, type: type, from: from, to: to, reason: reason || "", status: "pending", note: "", createdAt: new Date().toISOString(), decidedAt: null };
  DB.leaves.push(leave);
  if (!REMOTE) { saveLocal(); return Promise.resolve(leave); }
  return track(function () {
    return sb.from("leaves").insert({ id: leave.id, user_id: uid, type: type, from_date: from, to_date: to, reason: leave.reason, status: "pending" });
  });
}

function decideLeave(id, status, note) {
  bw();
  var when = new Date().toISOString();
  DB.leaves.forEach(function (l) { if (l.id === id) { l.status = status; l.note = note || ""; l.decidedAt = when; } });
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }
  return track(function () { return sb.from("leaves").update({ status: status, note: note || "", decided_at: when }).eq("id", id); });
}

function removeLeave(id) {
  bw();
  DB.leaves = DB.leaves.filter(function (l) { return l.id !== id; });
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }
  return track(function () { return sb.from("leaves").delete().eq("id", id); });
}

/* ---------- Цалин ---------- */
function getPay(uid, mk) {
  var rec = DB.pay[uid + "|" + mk] || {};
  return {
    bonus: Number(rec.bonus) || 0, paid: !!rec.paid, paidAmount: Number(rec.paidAmount) || 0, paidAt: rec.paidAt || null,
    received: !!rec.received, receivedAt: rec.receivedAt || null
  };
}

function setPayCache(uid, mk, patch) {
  var key = uid + "|" + mk;
  var rec = DB.pay[key] || {};
  for (var k in patch) { rec[k] = patch[k]; }
  DB.pay[key] = rec;
  return rec;
}

// Админы үйлдэл: бонус тогтоох, цалин олгох, буцаах
function setPay(uid, mk, patch) {
  bw();
  var rec = setPayCache(uid, mk, patch);
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }
  var full = getPay(uid, mk);
  return track(function () {
    return sb.from("pay").upsert({
      user_id: uid, month: mk, bonus: full.bonus, paid: full.paid, paid_amount: full.paidAmount, paid_at: full.paidAt,
      received: full.received, received_at: full.receivedAt
    }, { onConflict: "user_id,month" });
  });
}

// Ажилтан цалингаа авсанаа баталгаажуулна
function receiveSalary(uid, mk) {
  var pay = getPay(uid, mk);
  if (!pay.paid || pay.received) { return Promise.resolve(false); }
  var when = new Date().toISOString();
  if (!REMOTE) { bw(); setPayCache(uid, mk, { received: true, receivedAt: when }); saveLocal(); return Promise.resolve(true); }
  return sb.rpc("receive_salary", { p_month: mk }).then(function (r) {
    if (r.error) { notify("Алдаа: " + r.error.message); return false; }
    setPayCache(uid, mk, { received: true, receivedAt: when });
    return true;
  });
}

/* Сарын цаг, илүү цаг, цалинг автоматаар бодно.
   - Ажлын өдөр: 8 цаг хүртэл энгийн, түүнээс хэтэрсэн нь илүү цаг
   - Бямба, Ням: ажилласан бүх цаг илүү цаг, 2 дахин төлөгдөнө
   - Цалинтай чөлөө (ээлжийн амралт, өвчний): ажлын өдөр бүр 8 цаг гэж тооцно
   - Цалингүй чөлөө: цаг тооцогдохгүй тул цалин харгалзан буурна
   - Үндсэн цалин = сарын цалин x (энгийн цаг / сарын ажлын цаг)
   - Илүү цагийн мөнгө = 8 цагаас хойших цаг x цагийн үнэ (22:00-оос хойших нь x 1.5) + амралтын өдрийн цаг x цагийн үнэ x 2 */
// Ажлын өдрийн илүү цагийг (8 цагаас хойших хэсэг) 22:00 хүртэл / 22:00-оос хойш гэж хуваана
function weekdayOvertime(entry, key) {
  var limit = WORK_DAY_HOURS * 3600000, cum = 0, normal = 0, night = 0;
  var p = key.split("-");
  var nightStart = new Date(+p[0], +p[1] - 1, +p[2], NIGHT_HOUR, 0, 0).getTime();
  entry.segs.slice().sort(function (a, b) { return a.start < b.start ? -1 : 1; }).forEach(function (s) {
    var st = new Date(s.start).getTime(), en = new Date(s.end).getTime();
    var otStart = st + Math.max(0, limit - cum);
    cum += en - st;
    if (otStart >= en) { return; }
    var n = Math.max(0, en - Math.max(otStart, nightStart));
    night += n;
    normal += (en - otStart) - n;
  });
  return { normal: normal / 3600000, night: night / 3600000 };
}

function calcMonth(account, year, month) {
  var mk = monthKey(year, month);
  var days = getDaySummary(account.id, year, month);
  var leave = getLeaveDays(account.id, year, month, "approved");
  var daysInMonth = new Date(year, month + 1, 0).getDate();
  var totalH = 0, regH = 0, otH = 0, wkH = 0, wdOtH = 0, wdNormalH = 0, wdNightH = 0, workedDays = 0, paidLeave = 0, unpaidLeave = 0;

  for (var key in days) {
    var day = parseInt(key.slice(8, 10), 10);
    var weekday = new Date(year, month, day).getDay();
    var h = days[key].ms / 3600000;
    if (days[key].ms >= 60000) { workedDays++; }
    totalH += h;
    if (weekday === 0 || weekday === 6) { otH += h; wkH += h; }
    else { regH += Math.min(h, WORK_DAY_HOURS); otH += Math.max(0, h - WORK_DAY_HOURS); wdOtH += Math.max(0, h - WORK_DAY_HOURS);
      var split = weekdayOvertime(days[key], key); wdNormalH += split.normal; wdNightH += split.night; }
  }
  for (var lk in leave) {
    if (leave[lk].paid) {
      var worked = days[lk] ? Math.min(days[lk].ms / 3600000, WORK_DAY_HOURS) : 0;
      regH += WORK_DAY_HOURS - worked;
      paidLeave++;
    } else { unpaidLeave++; }
  }

  var expected = weekdaysBetween(year, month, 1, daysInMonth) * WORK_DAY_HOURS;
  var base = Number(account.baseSalary) || 0;
  var hourly = expected > 0 ? base / expected : 0;
  var basePay = expected > 0 ? Math.round(base * Math.min(regH / expected, 1)) : 0;
  var otPay = Math.round(wdNormalH * hourly * OT_RATE + wdNightH * hourly * NIGHT_RATE + wkH * hourly * WEEKEND_RATE);
  var pay = getPay(account.id, mk);

  return {
    monthKey: mk, days: days, leave: leave, workedDays: workedDays, paidLeave: paidLeave, unpaidLeave: unpaidLeave,
    totalHours: totalH, regularHours: regH, overtimeHours: otH, expectedHours: expected,
    baseSalary: base, hourlyRate: hourly, basePay: basePay, overtimePay: otPay,
    bonus: pay.bonus, total: basePay + otPay + pay.bonus, pay: pay
  };
}

/* ---------- Даалгавар ---------- */
function getTasks() { return DB.tasks; }

function addTask(uid, title, due) {
  bw();
  var base = due ? new Date(due + "T00:00:00") : new Date();
  var task = { id: newId(), uid: uid, title: title, due: due || "", month: monthKey(base.getFullYear(), base.getMonth()), createdAt: new Date().toISOString(), status: "open", doneAt: null };
  DB.tasks.push(task);
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }
  return track(function () {
    return sb.from("tasks").insert({ id: task.id, user_id: uid, title: title, due: task.due, month: task.month });
  });
}

function setTaskStatus(id, status) {
  bw();
  var doneAt = status === "done" ? new Date().toISOString() : null;
  DB.tasks.forEach(function (t) { if (t.id === id) { t.status = status; t.doneAt = doneAt; } });
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }
  return track(function () { return sb.from("tasks").update({ status: status, done_at: doneAt }).eq("id", id); });
}

function removeTask(id) {
  bw();
  DB.tasks = DB.tasks.filter(function (t) { return t.id !== id; });
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }
  return track(function () { return sb.from("tasks").delete().eq("id", id); });
}

/* ---------- Хүсэлт ---------- */
function getRequests() { return DB.requests; }

function addRequest(fromId, toId, message) {
  bw();
  var from = findAccountById(fromId);
  var req = { id: newId(), from: fromId, to: toId, fromName: from ? from.name : "", message: message, date: new Date().toISOString() };
  DB.requests.push(req);
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }
  return track(function () {
    return sb.from("requests").insert({ id: req.id, from_id: fromId, to_id: toId, from_name: req.fromName, message: message });
  });
}

function removeRequest(id) {
  bw();
  DB.requests = DB.requests.filter(function (r) { return r.id !== id; });
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }
  return track(function () { return sb.from("requests").delete().eq("id", id); });
}

/* ---------- Зар мэдээ ---------- */
function getNews() {
  return DB.news.slice().sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
}

function addNews(title, body, author) {
  bw();
  var item = { id: newId(), title: title, body: body, author: author || "", createdAt: new Date().toISOString() };
  DB.news.push(item);
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }
  return track(function () { return sb.from("announcements").insert({ id: item.id, title: title, body: body, author: item.author }); });
}

function removeNews(id) {
  bw();
  DB.news = DB.news.filter(function (n) { return n.id !== id; });
  if (!REMOTE) { saveLocal(); return Promise.resolve(); }
  return track(function () { return sb.from("announcements").delete().eq("id", id); });
}

/* ---------- Leaderboard: 24 цаг тутамд шинэчлэгддэг snapshot ----------
   Оноо = 60% ирц + 40% даалгаврын биелэлт (энэ сарын). Даалгавар өгөөгүй бол зөвхөн ирц.
   Ирц = ажилласан өдөр / (сарын эхнээс өнөөдрийг хүртэлх ажлын өдөр - зөвшөөрөгдсөн чөлөө).
   Бодит горимд энэ тооцоог Supabase-ийн get_leaderboard() функц сервер дээр хийнэ
   (schema.sql дотор адил томъёотой). */
function computeLeaderboardLocal() {
  bw();
  var now = new Date();
  var year = now.getFullYear(), month = now.getMonth();
  var mk = monthKey(year, month);
  var elapsed = weekdaysBetween(year, month, 1, now.getDate());
  var todayKey = dateKey(now);

  var rows = getEmployees().map(function (a) {
    var days = getDaySummary(a.id, year, month);
    var present = 0, ms = 0;
    for (var key in days) {
      if (days[key].ms >= 60000) { present++; }
      ms += days[key].ms;
    }
    var leave = getLeaveDays(a.id, year, month, "approved");
    var leaveN = 0;
    for (var lk in leave) { if (lk <= todayKey) { leaveN++; } }
    var denom = elapsed - leaveN;
    var attendance = denom > 0 ? Math.min(100, present / denom * 100) : (present > 0 ? 100 : 0);
    var assigned = 0, done = 0;
    DB.tasks.forEach(function (t) {
      if (t.uid === a.id && t.month === mk) { assigned++; if (t.status === "done") { done++; } }
    });
    var score = assigned > 0 ? 0.6 * attendance + 0.4 * (done / assigned * 100) : attendance;
    return { id: a.id, name: a.name, position: a.position || "", score: Math.round(score), attendance: Math.round(attendance), done: done, assigned: assigned, hours: ms / 3600000 };
  });

  rows.sort(function (x, y) {
    return y.score - x.score || y.done - x.done || y.hours - x.hours || x.name.localeCompare(y.name);
  });
  DB.board = { computedAt: now.toISOString(), month: mk, rows: rows };
  saveLocal();
  return DB.board;
}

// Promise -> { computedAt, month, rows }
function loadLeaderboard(force) {
  if (REMOTE) {
    return sb.rpc(force ? "refresh_leaderboard" : "get_leaderboard").then(function (r) {
      if (r.error) { notify("Leaderboard уншиж чадсангүй: " + r.error.message); }
      else { DB.board = r.data; }
      return DB.board || { computedAt: new Date().toISOString(), month: "", rows: [] };
    });
  }
  loadLocal();
  var snap = DB.board;
  var now = new Date();
  var stale = force || !snap || !Array.isArray(snap.rows) ||
    snap.month !== monthKey(now.getFullYear(), now.getMonth()) ||
    now.getTime() - new Date(snap.computedAt).getTime() >= DAY_MS ||
    (snap.rows.length === 0 && getEmployees().length > 0);
  return Promise.resolve(stale ? computeLeaderboardLocal() : snap);
}

function nextLeaderboardUpdate(snap) {
  return new Date(new Date(snap.computedAt).getTime() + DAY_MS);
}

/* ---------- Гэгээтэй / харанхуй горим (сонголт хөтөчид хадгалагдана) ---------- */
(function () {
  var KEY = "cb_theme";
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function apply(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var b = document.getElementById("theme-toggle");
    if (b) {
      b.textContent = theme === "light" ? "🌙" : "☀️";
      var label = theme === "light" ? "Харанхуй горим" : "Гэгээтэй горим";
      b.title = label;
      b.setAttribute("aria-label", label);
    }
  }
  var current = saved() === "light" ? "light" : "dark";
  apply(current);
  var btn = document.createElement("button");
  btn.type = "button";
  btn.id = "theme-toggle";
  btn.className = "theme-toggle";
  btn.onclick = function () {
    current = current === "light" ? "dark" : "light";
    try { localStorage.setItem(KEY, current); } catch (e) { /* хадгалах боломжгүй */ }
    apply(current);
  };
  document.body.appendChild(btn);
  apply(current);
})();
