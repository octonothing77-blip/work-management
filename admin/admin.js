/* admin.js - /admin сайтын логик (../config.js, ../core.js-ийг өмнө нь холбосон байх ёстой).
   Админы нэвтрэлт ажилтны сайттай ижил горимоор (туршилт: localStorage, бодит: Supabase) хийгдэнэ,
   гэхдээ зөвхөн "Админ" эрхтэй бүртгэл энд орно. */

var currentTab = "dashboard";
var editingId = null;
var detailId = null;
var salaryMonth = (function () { var n = new Date(); return monthKey(n.getFullYear(), n.getMonth()); })();

function $(id) { return document.getElementById(id); }

function nameOf(id) {
  var a = findAccountById(id);
  return a ? a.name : "(идэвхгүй)";
}

/* ---------- Нэвтрэлт ---------- */
function adminLogin() {
  var email = $("a-email").value.trim().toLowerCase();
  var password = $("a-password").value;
  var error = $("login-error");
  if (email === "" || password === "") { error.textContent = "Имэйл болон нууц үгээ бичнэ үү."; return; }
  error.textContent = "";
  signIn(email, password).then(function (r) {
    if (r.error) { error.textContent = r.error; return; }
    if (r.account.role !== "Админ") {
      signOutUser().then(function () { error.textContent = "Энэ бүртгэл админ эрхгүй байна."; });
      return;
    }
    $("a-password").value = "";
    showApp();
  }, showFatal);
}

function adminLogout() {
  signOutUser().then(showLogin);
}

function showLogin() {
  $("login-view").classList.remove("hidden");
  $("app-view").classList.add("hidden");
  $("who").classList.add("hidden");
}

function showApp() {
  var admin = getAdmin();
  if (admin === null) { showLogin(); return; }
  $("login-view").classList.add("hidden");
  $("app-view").classList.remove("hidden");
  $("who").classList.remove("hidden");
  $("who-name").textContent = admin.name + (admin.email ? " (" + admin.email + ")" : "");
  var hint = REMOTE ? "Бодит горим (Supabase)" : "Туршилтын горим (зөвхөн энэ хөтөч)";
  $("mode-note").textContent = hint;
  setTab(currentTab);
}

/* ---------- Табууд ---------- */
function setTab(name) {
  currentTab = name;
  var buttons = document.querySelectorAll(".tab-btn");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].classList.toggle("active", buttons[i].getAttribute("data-tab") === name);
  }
  var tabs = document.querySelectorAll(".tab");
  for (var j = 0; j < tabs.length; j++) {
    tabs[j].classList.toggle("hidden", tabs[j].id !== "tab-" + name);
  }
  renderTab();
}

function renderTab() {
  var fns = {
    dashboard: [renderDashboard, renderBoard],
    accounts: [renderAccounts],
    salary: [renderSalary, renderReports],
    work: [renderLeaves, renderTasks],
    comm: [renderNews, renderRequests]
  }[currentTab] || [];
  fns.forEach(function (fn) { fn(); });
}

/* ---------- Самбар ---------- */
function renderDashboard() {
  var accounts = getAccounts();
  var employees = getEmployees();
  var now = new Date();
  var workingRows = "";
  var working = 0, present = 0, unpaid = 0;

  employees.forEach(function (e) {
    var live = getWorkSession(e.id);
    var today = getDaySummary(e.id, now.getFullYear(), now.getMonth())[dateKey(now)];
    if (live) {
      working++;
      workingRows += "<tr><td>" + escapeHtml(e.name) + "</td><td>" + escapeHtml(e.position || "-") + "</td><td>" + fmtDateTime(live.startTime) + "</td></tr>";
    }
    if (today && today.ms >= 60000) { present++; }
    var calc = calcMonth(e, now.getFullYear(), now.getMonth());
    if (calc.baseSalary > 0 && !calc.pay.paid) { unpaid++; }
  });
  var openTasks = getTasks().filter(function (t) { return t.status !== "done"; }).length;
  var pendingLeaves = getLeaves().filter(function (l) { return l.status === "pending"; }).length;
  if (workingRows === "") { workingRows = '<tr><td colspan="3" class="empty-row">Одоо ажиллаж буй ажилтан алга.</td></tr>'; }

  $("sec-dash").innerHTML =
    '<div class="summary">' +
    '<div class="panel"><div>Нийт бүртгэл</div><div class="big">' + accounts.length + '</div></div>' +
    '<div class="panel"><div>Ажилтан</div><div class="big">' + employees.length + '</div></div>' +
    '<div class="panel"><div>Одоо ажиллаж буй</div><div class="big">' + working + '</div></div>' +
    '<div class="panel"><div>Өнөөдөр ирсэн</div><div class="big">' + present + '</div></div>' +
    '<div class="panel"><div>Хүлээгдэж буй чөлөө</div><div class="big">' + pendingLeaves + '</div></div>' +
    '<div class="panel"><div>Нээлттэй даалгавар</div><div class="big">' + openTasks + '</div></div>' +
    '<div class="panel"><div>Энэ сарын олгоогүй цалин</div><div class="big">' + unpaid + '</div></div>' +
    '</div>' +
    '<h3 style="margin:10px 0 15px">Одоо ажиллаж буй ажилтнууд</h3>' +
    '<div class="table-wrap"><table><thead><tr><th>Нэр</th><th>Албан тушаал</th><th>Эхэлсэн</th></tr></thead><tbody>' + workingRows + '</tbody></table></div>' +
    '<div style="margin-top:25px"><button type="button" class="button danger" data-act="clear-history">Бүх ажлын түүх цэвэрлэх</button></div>';
}

/* ---------- Бүртгэл ---------- */
function renderAccounts() {
  var accounts = getAccounts();
  var me = getAdmin();
  var html = "";
  accounts.forEach(function (a) {
    var self = me && a.id === me.id;
    var actions = '<button type="button" class="button small" data-act="edit-account" data-id="' + escapeHtml(a.id) + '">Засах</button>';
    if (isMainAdmin(a.id)) { actions += ' <span class="info">Үндсэн админ</span>'; }
    else if (self) { actions += ' <span class="info">Та</span>'; }
    else { actions += '<button type="button" class="button small danger" data-act="del-account" data-id="' + escapeHtml(a.id) + '">Идэвхгүй болгох</button>'; }
    html += "<tr><td>" + escapeHtml(a.name) + "</td><td>" + escapeHtml(a.email) + "</td><td>" + escapeHtml(a.role) +
      "</td><td>" + escapeHtml(a.position || "-") + "</td><td>" + (a.role === "Ажилтан" ? (Number(a.baseSalary) ? fmtMoney(a.baseSalary) : "-") : "") +
      "</td><td>" + actions + "</td></tr>";
  });
  $("account-list").innerHTML = html;
}

function resetAccountForm() {
  editingId = null;
  $("account-form").reset();
  $("f-email").readOnly = false;
  $("f-role").disabled = false;
  $("f-password").disabled = false;
  $("f-password").placeholder = "Нууц үг (6-аас дээш)";
  $("form-title").textContent = "Шинэ бүртгэл нэмэх";
  $("form-submit").textContent = "Бүртгэл нэмэх";
  $("form-cancel").classList.add("hidden");
  $("account-error").textContent = "";
}

function startEdit(id) {
  var a = findAccountById(id);
  if (a === null) { return; }
  editingId = a.id;
  $("f-name").value = a.name || "";
  $("f-email").value = a.email;
  $("f-email").readOnly = true;
  $("f-password").value = "";
  // Бодит горимд бусдын нууц үгийг админ солих боломжгүй (Supabase-ийн хамгаалалт)
  $("f-password").disabled = REMOTE;
  $("f-password").placeholder = REMOTE ? "Ажилтан өөрөө профайл дээрээ солино" : "Хоосон бол хэвээр үлдэнэ";
  $("f-role").value = a.role;
  var me = getAdmin();
  $("f-role").disabled = isMainAdmin(a.id) || (me && a.id === me.id);   // өөрийн эрхийг буулгахгүй
  $("f-position").value = a.position || "";
  $("f-department").value = a.department || "";
  $("f-education").value = a.education || "";
  $("f-experience").value = a.experience || "";
  $("f-skills").value = Array.isArray(a.skills) ? a.skills.join(", ") : "";
  $("f-phone").value = a.phone || "";
  $("f-salary").value = a.baseSalary || "";
  $("form-title").textContent = "Бүртгэл засах: " + a.name;
  $("form-submit").textContent = "Хадгалах";
  $("form-cancel").classList.remove("hidden");
  $("account-error").textContent = "";
  $("account-form").scrollIntoView({ behavior: "smooth", block: "center" });
}

function saveAccountForm() {
  var error = $("account-error");
  var name = $("f-name").value.trim();
  var email = $("f-email").value.trim().toLowerCase();
  var password = $("f-password").value;
  var role = $("f-role").value;
  if (name === "" || email === "") { error.textContent = "Нэр, имэйлээ бөглөнө үү."; return; }

  var data = {
    name: name, role: role,
    position: $("f-position").value.trim(),
    department: $("f-department").value.trim(),
    education: $("f-education").value.trim(),
    experience: $("f-experience").value.trim(),
    skills: parseSkills($("f-skills").value),
    phone: $("f-phone").value.trim(),
    baseSalary: Number($("f-salary").value) || 0
  };

  if (editingId === null) {
    if (password.length < 6) { error.textContent = "Нууц үг 6-аас дээш тэмдэгттэй байна."; return; }
    data.email = email;
    data.password = password;
    var button = $("form-submit");
    button.disabled = true;
    error.textContent = "";
    createAccount(data).then(function (r) {
      button.disabled = false;
      if (r.error) { error.textContent = r.error; return; }
      resetAccountForm();
      renderAccounts();
      if (r.note) { notify(r.note, "ok"); }
    }, showFatal);
    return;
  }

  if (password !== "" && !REMOTE) { data.password = password; }
  if ($("f-role").disabled) { delete data.role; }
  updateAccount(editingId, data);
  resetAccountForm();
  renderAccounts();
}

/* ---------- Цаг ба цалин ---------- */
function monthOf() {
  var p = salaryMonth.split("-");
  return { year: parseInt(p[0], 10), month: parseInt(p[1], 10) - 1 };
}

function renderSalary() {
  var m = monthOf();
  var employees = getEmployees();
  var rows = "";

  employees.forEach(function (e) {
    var c = calcMonth(e, m.year, m.month);
    var id = escapeHtml(e.id);
    var status = c.pay.received ? '<span class="pill ok">Авсан</span>'
      : c.pay.paid ? '<span class="pill wait">Олгосон</span>' : '<span class="pill">Олгоогүй</span>';
    var total = c.pay.paid ? c.pay.paidAmount : c.total;
    var actions = '<button type="button" class="button small" data-act="pay-detail" data-id="' + id + '">Өдөр</button>' +
      '<button type="button" class="button small" data-act="pay-bonus" data-id="' + id + '">Бонус</button>';
    if (!c.pay.paid) { actions += '<button type="button" class="button small" data-act="pay-pay" data-id="' + id + '">Олгох</button>'; }
    else if (!c.pay.received) { actions += '<button type="button" class="button small danger" data-act="pay-undo" data-id="' + id + '">Буцаах</button>'; }
    rows += "<tr><td>" + escapeHtml(e.name) + "</td><td>" + c.workedDays + "</td><td>" + c.totalHours.toFixed(1) +
      "</td><td>" + c.overtimeHours.toFixed(1) + "</td><td>" + c.paidLeave + "/" + c.unpaidLeave + "</td><td>" + fmtMoney(c.basePay) +
      "</td><td>" + fmtMoney(c.overtimePay) + "</td><td>" + fmtMoney(c.bonus) + "</td><td><b>" + fmtMoney(total) + "</b></td><td>" +
      status + "</td><td>" + actions + "</td></tr>";
  });
  if (rows === "") { rows = '<tr><td colspan="11" class="empty-row">Ажилтан бүртгэгдээгүй байна.</td></tr>'; }

  var detail = "";
  var target = detailId ? findAccountById(detailId) : null;
  if (target !== null) {
    var calc = calcMonth(target, m.year, m.month);
    var keys = Object.keys(calc.days).sort();
    var drows = "";
    keys.forEach(function (k) {
      var entry = calc.days[k];
      var date = new Date(k + "T00:00:00");
      var weekend = date.getDay() === 0 || date.getDay() === 6;
      var h = entry.ms / 3600000;
      drows += "<tr><td>" + k + " " + DAY_NAMES[date.getDay()] + "</td><td>" + fmtClock(entry.first) + "</td><td>" +
        (entry.live ? "ажиллаж байна" : fmtClock(entry.last)) + "</td><td>" + fmtHours(h) + "</td><td>" +
        fmtHours(weekend ? h : Math.max(0, h - WORK_DAY_HOURS)) + "</td></tr>";
    });
    Object.keys(calc.leave).sort().forEach(function (k) {
      if (calc.days[k]) { return; }
      var ld = new Date(k + "T00:00:00");
      drows += "<tr><td>" + k + " " + DAY_NAMES[ld.getDay()] + '</td><td colspan="4">' + escapeHtml(calc.leave[k].type) +
        (calc.leave[k].paid ? " (цалинтай)" : " (цалингүй)") + "</td></tr>";
    });
    if (drows === "") { drows = '<tr><td colspan="5" class="empty-row">Энэ сард бүртгэгдсэн цаг алга.</td></tr>'; }
    detail = '<h3 style="margin:30px 0 15px">' + escapeHtml(target.name) + ' - ' + salaryMonth + ' өдрийн цаг</h3>' +
      '<div class="table-wrap"><table><thead><tr><th>Өдөр</th><th>Эхэлсэн</th><th>Дууссан</th><th>Ажилласан</th><th>Илүү цаг</th></tr></thead><tbody>' +
      drows + '</tbody></table></div>';
  }

  $("sec-salary").innerHTML =
    '<div class="toolbar"><label for="month-pick">Сар сонгох:</label>' +
    '<input id="month-pick" type="month" value="' + salaryMonth + '" data-change="month">' +
    '<span class="info">Өдөр бүрийн ажилласан цаг, илүү цаг, чөлөө, цалин календарийн дагуу автоматаар бодогдоно.</span></div>' +
    '<div class="table-wrap"><table><thead><tr><th>Ажилтан</th><th>Ажилласан өдөр</th><th>Цаг</th><th>Илүү цаг</th><th>Чөлөө (цалинтай/үгүй)</th><th>Үндсэн</th><th>Илүү цагийн</th><th>Бонус</th><th>Нийт</th><th>Төлөв</th><th>Үйлдэл</th></tr></thead><tbody>' +
    rows + '</tbody></table></div>' + detail;
}

function setBonus(id) {
  var cur = getPay(id, salaryMonth);
  if (cur.paid) { alert("Цалин олгосон тул эхлээд \"Буцаах\" дарна уу."); return; }
  var input = prompt(nameOf(id) + "-ийн " + salaryMonth + " сарын бонус (₮):", String(cur.bonus));
  if (input === null) { return; }
  var value = Number(input.replace(/[,\s]/g, ""));
  if (isNaN(value) || value < 0) { alert("Зөв тоо оруулна уу."); return; }
  setPay(id, salaryMonth, { bonus: value });
  renderSalary();
}

function payOut(id) {
  var a = findAccountById(id);
  var m = monthOf();
  var c = calcMonth(a, m.year, m.month);
  if (c.baseSalary <= 0) { alert("Эхлээд \"Бүртгэл\" табаас сарын үндсэн цалинг тогтооно уу."); return; }
  if (!confirm(a.name + "-д " + salaryMonth + " сарын " + fmtMoney(c.total) + " цалин олгох уу?")) { return; }
  setPay(id, salaryMonth, { paid: true, paidAmount: c.total, paidAt: new Date().toISOString(), received: false, receivedAt: null });
  renderSalary();
}

function payUndo(id) {
  if (!confirm("Цалин олголтыг буцаах уу?")) { return; }
  setPay(id, salaryMonth, { paid: false, paidAmount: 0, paidAt: null });
  renderSalary();
}

/* ---------- Чөлөө ---------- */
function leaveRow(l, pending) {
  var st = { pending: ["wait", "Хүлээгдэж буй"], approved: ["ok", "Зөвшөөрсөн"], rejected: ["no", "Татгалзсан"] }[l.status];
  var id = escapeHtml(l.id);
  var actions = pending
    ? '<button type="button" class="button small" data-act="leave-approve" data-id="' + id + '">Зөвшөөрөх</button>' +
      '<button type="button" class="button small danger" data-act="leave-reject" data-id="' + id + '">Татгалзах</button>'
    : '<button type="button" class="button small danger" data-act="leave-del" data-id="' + id + '">Устгах</button>';
  return "<tr><td>" + escapeHtml(nameOf(l.uid)) + "</td><td>" + escapeHtml(l.type) + "</td><td>" + l.from +
    (l.to !== l.from ? " → " + l.to : "") + "</td><td>" + countWeekdays(l.from, l.to) + "</td><td>" + escapeHtml(l.reason || "-") +
    '</td><td><span class="pill ' + st[0] + '">' + st[1] + "</span>" + (l.note ? " " + escapeHtml(l.note) : "") + "</td><td>" + actions + "</td></tr>";
}

function renderLeaves() {
  var all = getLeaves().sort(function (a, b) { return a.from < b.from ? 1 : -1; });
  var pending = all.filter(function (l) { return l.status === "pending"; });
  var done = all.filter(function (l) { return l.status !== "pending"; });
  var head = "<thead><tr><th>Ажилтан</th><th>Төрөл</th><th>Хугацаа</th><th>Ажлын өдөр</th><th>Шалтгаан</th><th>Төлөв</th><th>Үйлдэл</th></tr></thead>";
  $("sec-leaves").innerHTML =
    '<h3 style="margin-bottom:15px">Хүлээгдэж буй хүсэлт (' + pending.length + ')</h3>' +
    '<div class="table-wrap"><table>' + head + "<tbody>" +
    (pending.map(function (l) { return leaveRow(l, true); }).join("") || '<tr><td colspan="7" class="empty-row">Хүлээгдэж буй хүсэлт алга.</td></tr>') +
    "</tbody></table></div>" +
    '<h3 style="margin:30px 0 15px">Шийдвэрлэсэн</h3>' +
    '<div class="table-wrap"><table>' + head + "<tbody>" +
    (done.map(function (l) { return leaveRow(l, false); }).join("") || '<tr><td colspan="7" class="empty-row">Түүх алга.</td></tr>') +
    "</tbody></table></div>";
}

/* ---------- Даалгавар ---------- */
function renderTasks() {
  var employees = getEmployees();
  var options = employees.map(function (e) { return '<option value="' + escapeHtml(e.id) + '">' + escapeHtml(e.name) + "</option>"; }).join("");
  var tasks = getTasks().slice().reverse();
  var rows = "";
  tasks.forEach(function (t) {
    var done = t.status === "done";
    rows += "<tr><td>" + escapeHtml(nameOf(t.uid)) + "</td><td>" + escapeHtml(t.title) + "</td><td>" + escapeHtml(t.due || "-") +
      '</td><td><span class="pill ' + (done ? "ok" : "wait") + '">' + (done ? "Биелсэн" : "Хүлээгдэж буй") + "</span></td><td>" +
      '<button type="button" class="button small" data-act="task-toggle" data-id="' + escapeHtml(t.id) + '">' + (done ? "Дахин нээх" : "Биелсэн болгох") + "</button>" +
      '<button type="button" class="button small danger" data-act="task-del" data-id="' + escapeHtml(t.id) + '">Устгах</button></td></tr>';
  });
  if (rows === "") { rows = '<tr><td colspan="5" class="empty-row">Даалгавар алга.</td></tr>'; }

  $("sec-tasks").innerHTML = employees.length === 0
    ? '<p class="note">Даалгавар өгөхийн тулд эхлээд "Ажилтан" эрхтэй бүртгэл нэмнэ үү.</p>'
    : '<form class="form-box wide" onsubmit="addTaskForm(); return false;"><h3>Шинэ даалгавар</h3><div class="grid2">' +
      '<div><label for="t-who">Ажилтан</label><select id="t-who">' + options + '</select></div>' +
      '<div><label for="t-due">Дуусах хугацаа</label><input id="t-due" type="date"></div></div>' +
      '<label for="t-title">Даалгавар</label><input id="t-title" type="text" placeholder="Даалгаврын тайлбар" required>' +
      '<p id="task-error" class="error"></p><button type="submit" class="button">Даалгавар өгөх</button></form>' +
      '<h3 style="margin:30px 0 15px">Бүх даалгавар</h3>' +
      '<div class="table-wrap"><table><thead><tr><th>Ажилтан</th><th>Даалгавар</th><th>Хугацаа</th><th>Төлөв</th><th>Үйлдэл</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}

function addTaskForm() {
  var title = $("t-title").value.trim();
  if (title === "") { $("task-error").textContent = "Даалгавраа бичнэ үү."; return; }
  addTask($("t-who").value, title, $("t-due").value);
  renderTasks();
}

/* ---------- Зар мэдээ ---------- */
function renderNews() {
  var rows = getNews().map(function (n) {
    return "<tr><td>" + escapeHtml(n.title) + "</td><td>" + escapeHtml(n.body) + "</td><td>" + fmtDateTime(n.createdAt) +
      '</td><td><button type="button" class="button small danger" data-act="news-del" data-id="' + escapeHtml(n.id) + '">Устгах</button></td></tr>';
  }).join("");
  if (rows === "") { rows = '<tr><td colspan="4" class="empty-row">Зар алга.</td></tr>'; }
  $("sec-news").innerHTML =
    '<form class="form-box wide" onsubmit="addNewsForm(); return false;"><h3>Шинэ зар</h3>' +
    '<label for="n-title">Гарчиг</label><input id="n-title" type="text" required placeholder="Жишээ: Цагийн хуваарь өөрчлөгдөнө">' +
    '<label for="n-body">Агуулга</label><textarea id="n-body" rows="4" placeholder="Дэлгэрэнгүй"></textarea>' +
    '<p id="news-error" class="error"></p><button type="submit" class="button">Нийтлэх</button></form>' +
    '<p class="note">Нийтэлсэн зар нүүр хуудсанд зөвхөн нэвтэрсэн ажилтанд харагдана.</p>' +
    '<h3 style="margin:30px 0 15px">Нийтэлсэн зарууд</h3>' +
    '<div class="table-wrap"><table><thead><tr><th>Гарчиг</th><th>Агуулга</th><th>Огноо</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}

function addNewsForm() {
  var title = $("n-title").value.trim();
  if (title === "") { $("news-error").textContent = "Гарчгаа бичнэ үү."; return; }
  var admin = getAdmin();
  addNews(title, $("n-body").value.trim(), admin ? admin.name : "");
  renderNews();
}

/* ---------- Leaderboard ---------- */
function drawBoard(snap) {
  var rows = snap.rows.map(function (r, i) {
    return "<tr><td>" + (i + 1) + "</td><td>" + escapeHtml(r.name) + "</td><td>" + r.score + "</td><td>" + r.attendance +
      "%</td><td>" + r.done + " / " + r.assigned + "</td><td>" + Number(r.hours).toFixed(1) + "</td></tr>";
  }).join("");
  if (rows === "") { rows = '<tr><td colspan="6" class="empty-row">Ажилтан бүртгэгдээгүй байна.</td></tr>'; }
  $("sec-board").innerHTML =
    '<div class="toolbar"><span class="info">Сүүлд шинэчлэгдсэн: ' + fmtDateTime(snap.computedAt) +
    ' · Дараагийн автомат шинэчлэл: ' + fmtDateTime(nextLeaderboardUpdate(snap).toISOString()) + '</span>' +
    '<button type="button" class="button small" data-act="lb-refresh">Одоо шинэчлэх</button></div>' +
    '<div class="table-wrap"><table><thead><tr><th>Байр</th><th>Нэр</th><th>Оноо</th><th>Ирц</th><th>Даалгавар</th><th>Энэ сарын цаг</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<p class="note">Оноо = 60% ирц + 40% даалгаврын биелэлт. Ирц нь зөвшөөрөгдсөн чөлөөг хасаж бодогдоно. Нийтийн Leaderboard 24 цаг тутамд шинэчлэгдэнэ.</p>';
}

function renderBoard() {
  loadLeaderboard(false).then(drawBoard, showFatal);
}

/* ---------- Хүсэлт ---------- */
function renderRequests() {
  var rows = getRequests().slice().reverse().map(function (r) {
    return "<tr><td>" + escapeHtml(findAccountById(r.from) ? nameOf(r.from) : (r.fromName || "-")) + "</td><td>" + escapeHtml(nameOf(r.to)) +
      "</td><td>" + escapeHtml(r.message) + "</td><td>" + fmtDateTime(r.date) +
      '</td><td><button type="button" class="button small danger" data-act="req-del" data-id="' + escapeHtml(r.id) + '">Устгах</button></td></tr>';
  }).join("");
  if (rows === "") { rows = '<tr><td colspan="5" class="empty-row">Хүсэлт ирээгүй байна.</td></tr>'; }
  $("sec-requests").innerHTML =
    '<div class="table-wrap"><table><thead><tr><th>Илгээгч</th><th>Хүлээн авагч</th><th>Хүсэлт</th><th>Огноо</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}

/* ---------- Тайлан, CSV ---------- */
// Excel-д томъёо болон ажиллахаас сэргийлж (= + - @ -ээр эхэлсэн текст) өмнө нь ' нэмнэ
function csvCell(v) {
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(v)) { v = "'" + v; }
  var s = String(v === null || v === undefined ? "" : v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function downloadCSV(filename, rows) {
  var text = "﻿" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");   // BOM: Excel кирилл зөв харуулна
  var url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  var a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

function payrollRows() {
  var m = monthOf();
  var rows = [["Нэр", "Албан тушаал", "Сарын цалин", "Ажилласан өдөр", "Ажилласан цаг", "Илүү цаг", "Цалинтай чөлөө (өдөр)",
    "Цалингүй чөлөө (өдөр)", "Үндсэн цалин", "Илүү цагийн мөнгө", "Бонус", "Нийт", "Төлөв"]];
  var sum = { base: 0, ot: 0, bonus: 0, total: 0, hours: 0 };
  getEmployees().forEach(function (e) {
    var c = calcMonth(e, m.year, m.month);
    var total = c.pay.paid ? c.pay.paidAmount : c.total;
    sum.base += c.basePay; sum.ot += c.overtimePay; sum.bonus += c.bonus; sum.total += total; sum.hours += c.totalHours;
    rows.push([e.name, e.position || "", c.baseSalary, c.workedDays, +c.totalHours.toFixed(2), +c.overtimeHours.toFixed(2),
      c.paidLeave, c.unpaidLeave, c.basePay, c.overtimePay, c.bonus, total, c.pay.received ? "Авсан" : c.pay.paid ? "Олгосон" : "Олгоогүй"]);
  });
  rows.push(["НИЙТ", "", "", "", +sum.hours.toFixed(2), "", "", "", sum.base, sum.ot, sum.bonus, sum.total, ""]);
  return { rows: rows, sum: sum };
}

function attendanceRows() {
  var m = monthOf();
  var rows = [["Нэр", "Огноо", "Гараг", "Эхэлсэн", "Дууссан", "Ажилласан (цаг)", "Илүү цаг (цаг)", "Тэмдэглэл"]];
  getEmployees().forEach(function (e) {
    var days = getDaySummary(e.id, m.year, m.month);
    var leave = getLeaveDays(e.id, m.year, m.month, "approved");
    var keys = Object.keys(days).concat(Object.keys(leave).filter(function (k) { return !days[k]; })).sort();
    keys.forEach(function (k) {
      var date = new Date(k + "T00:00:00");
      var weekend = date.getDay() === 0 || date.getDay() === 6;
      var entry = days[k];
      var h = entry ? entry.ms / 3600000 : 0;
      rows.push([e.name, k, DAY_NAMES[date.getDay()], entry ? fmtClock(entry.first) : "", entry ? fmtClock(entry.last) : "",
        +h.toFixed(2), +(weekend ? h : Math.max(0, h - WORK_DAY_HOURS)).toFixed(2), leave[k] ? leave[k].type : ""]);
    });
  });
  return rows;
}

function leaveReportRows() {
  var m = monthOf();
  var first = salaryMonth + "-01";
  var last = salaryMonth + "-" + pad2(new Date(m.year, m.month + 1, 0).getDate());
  var rows = [["Нэр", "Төрөл", "Эхлэх", "Дуусах", "Ажлын өдөр", "Төлөв", "Шалтгаан", "Тайлбар"]];
  var names = { pending: "Хүлээгдэж буй", approved: "Зөвшөөрсөн", rejected: "Татгалзсан" };
  getLeaves().filter(function (l) { return !(l.to < first || l.from > last); })
    .sort(function (a, b) { return a.from < b.from ? -1 : 1; })
    .forEach(function (l) {
      rows.push([nameOf(l.uid), l.type, l.from, l.to, countWeekdays(l.from, l.to), names[l.status] || l.status, l.reason, l.note]);
    });
  return rows;
}

function renderReports() {
  var p = payrollRows().sum;
  $("sec-reports").innerHTML =
    '<div class="summary">' +
    '<div class="panel"><div>Нийт ажилласан цаг</div><div class="big">' + p.hours.toFixed(1) + '</div></div>' +
    '<div class="panel"><div>Үндсэн цалин</div><div class="big">' + fmtMoney(p.base) + '</div></div>' +
    '<div class="panel"><div>Илүү цагийн мөнгө</div><div class="big">' + fmtMoney(p.ot) + '</div></div>' +
    '<div class="panel"><div>Бонус</div><div class="big">' + fmtMoney(p.bonus) + '</div></div>' +
    '<div class="panel"><div>Компанийн нийт цалин</div><div class="big">' + fmtMoney(p.total) + '</div></div></div>' +
    '<div class="cards" style="padding-bottom:0">' +
    '<div class="card"><h3>Цалингийн тайлан</h3><p>Ажилтан бүрийн цаг, илүү цаг, чөлөө, цалин, олголтын төлөв.</p><button type="button" class="button small" data-act="csv-payroll">CSV татах</button></div>' +
    '<div class="card"><h3>Өдрийн ирцийн тайлан</h3><p>Өдөр бүрийн эхэлсэн, дууссан цаг болон чөлөөний тэмдэглэл.</p><button type="button" class="button small" data-act="csv-attendance">CSV татах</button></div>' +
    '<div class="card"><h3>Чөлөөний тайлан</h3><p>Сонгосон сард хамаарах бүх чөлөөний хүсэлт, төлөв.</p><button type="button" class="button small" data-act="csv-leaves">CSV татах</button></div>' +
    '</div>';
}

/* ---------- Үйлдлүүд (товч дарахад) ---------- */
document.addEventListener("click", function (event) {
  var tabBtn = event.target.closest(".tab-btn");
  if (tabBtn) { setTab(tabBtn.getAttribute("data-tab")); return; }

  var el = event.target.closest("[data-act]");
  if (!el) { return; }
  var act = el.getAttribute("data-act");
  var id = el.getAttribute("data-id");

  if (act === "logout") { adminLogout(); }
  else if (act === "edit-account") { startEdit(id); }
  else if (act === "cancel-edit") { resetAccountForm(); }
  else if (act === "del-account") {
    var a = findAccountById(id);
    if (a && !isMainAdmin(id) && confirm(a.name + " бүртгэлийг идэвхгүй болгох уу? Нэвтрэх эрх хаагдана, түүхэн өгөгдөл хадгалагдана.")) {
      updateAccount(id, { active: false });
      if (editingId === id) { resetAccountForm(); }
      renderAccounts();
    }
  }
  else if (act === "pay-detail") { detailId = id; renderSalary(); }
  else if (act === "pay-bonus") { setBonus(id); }
  else if (act === "pay-pay") { payOut(id); }
  else if (act === "pay-undo") { payUndo(id); }
  else if (act === "leave-approve") { decideLeave(id, "approved", ""); renderLeaves(); }
  else if (act === "leave-reject") {
    var note = prompt("Татгалзсан шалтгаан (заавал биш):", "");
    if (note !== null) { decideLeave(id, "rejected", note.trim()); renderLeaves(); }
  }
  else if (act === "leave-del") { if (confirm("Чөлөөний бүртгэлийг устгах уу?")) { removeLeave(id); renderLeaves(); } }
  else if (act === "task-toggle") {
    var task = getTasks().filter(function (t) { return t.id === id; })[0];
    if (task) { setTaskStatus(id, task.status === "done" ? "open" : "done"); renderTasks(); }
  }
  else if (act === "task-del") { if (confirm("Даалгаврыг устгах уу?")) { removeTask(id); renderTasks(); } }
  else if (act === "news-del") { if (confirm("Зарыг устгах уу?")) { removeNews(id); renderNews(); } }
  else if (act === "req-del") { removeRequest(id); renderRequests(); }
  else if (act === "lb-refresh") { loadLeaderboard(true).then(drawBoard, showFatal); }
  else if (act === "csv-payroll") { downloadCSV("tsalingiin-tailan-" + salaryMonth + ".csv", payrollRows().rows); }
  else if (act === "csv-attendance") { downloadCSV("irtsiin-tailan-" + salaryMonth + ".csv", attendanceRows()); }
  else if (act === "csv-leaves") { downloadCSV("chuluunii-tailan-" + salaryMonth + ".csv", leaveReportRows()); }
  else if (act === "clear-history") {
    if (confirm("Бүх ажилтны ажлын түүхийг цэвэрлэх үү? Буцаах боломжгүй.")) {
      clearWorkHistory().then(renderDashboard);
      renderDashboard();
    }
  }
});

document.addEventListener("change", function (event) {
  if (event.target.getAttribute("data-change") === "month" && /^\d{4}-\d{2}$/.test(event.target.value)) {
    salaryMonth = event.target.value;
    renderTab();
  }
});

// Шинэ чөлөөний хүсэлт, ажиллаж буй хүмүүсийг 30 секунд тутам шинэчилнэ (форм арилгахгүйн тулд зөвхөн жагсаалтыг)
setInterval(function () {
  if (getAdmin() === null) { return; }
  var fn = { dashboard: renderDashboard, work: renderLeaves, comm: renderRequests }[currentTab];
  if (fn) { refreshData().then(fn); }
}, 30000);

// Арын горимд өгөгдөл шинэчлэгдэхэд харагдаж буй хэсгийг л дахин зурна (формыг арилгахгүй)
window.onDataChanged = function () {
  if (getAdmin() === null) { return; }
  var fns = {
    dashboard: [renderDashboard, renderBoard], accounts: [renderAccounts],
    salary: [renderSalary, renderReports], work: [renderLeaves], comm: [renderRequests]
  }[currentTab] || [];
  fns.forEach(function (fn) { fn(); });
};

whenReady(showApp);
