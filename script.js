/* script.js - ажилтны сайтын нийтлэг UI (config.js, core.js-ийг өмнө нь холбосон байх ёстой) */

// Профайл: нэвтэрсэн хэрэглэгчийн бүртгэлээс авна
function getProfile() {
  var a = getAccount();
  if (a === null) { return { name: "", position: "", phone: "", bio: "", department: "", education: "", experience: "", skills: [] }; }
  return {
    name: a.name || "", position: a.position || "", phone: a.phone || "", bio: a.bio || "",
    department: a.department || "", education: a.education || "", experience: a.experience || "",
    skills: Array.isArray(a.skills) ? a.skills : []
  };
}

// Гарах: ажлын цагийг хаагаад (серверт хадгалагдтал хүлээж) нүүр хуудас руу очно
function logout() {
  signOutUser().then(function () { window.location.href = "index.html"; });
}

// Нэвтрээгүй бол login руу, эрх тохирохгүй бол өөр хуудас руу буцаана
function requireLogin(roles, fallback) {
  var a = getAccount();
  if (a === null) { window.location.href = "login.html"; return null; }
  if (roles && roles.indexOf(a.role) === -1) { window.location.href = fallback || "index.html"; return null; }
  return a;
}

// Нэвтэрсэн бол "Нэвтрэх" товчийг профайл болгоно
function updateHeader() {
  if (getUser() === null) { return; }
  var name = getProfile().name || "Профайл";
  var links = document.querySelectorAll('a[href="login.html"], a.profile-link');
  for (var i = 0; i < links.length; i++) {
    var link = links[i];
    if (link.closest("nav, .header-actions")) {
      link.href = "profile.html";
      link.className = "button small profile-link";
      link.innerHTML = '<span class="mini-avatar">' + escapeHtml(name.charAt(0).toUpperCase()) + '</span>' + escapeHtml(name);
    } else {
      link.style.display = "none";
    }
  }
}
whenReady(updateHeader);

// ---------- Утасны цэс (hamburger) ----------
function setupMenu() {
  var header = document.querySelector("header");
  var nav = document.querySelector("nav");
  if (!header || !nav) { return; }

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "menu-toggle";
  btn.setAttribute("aria-label", "Цэс нээх");
  btn.textContent = "☰";
  btn.onclick = function () {
    var open = nav.classList.toggle("open");
    btn.textContent = open ? "✕" : "☰";
  };
  header.insertBefore(btn, nav);

  var page = location.pathname.split("/").pop() || "index.html";
  var links = nav.querySelectorAll("a:not(.button)");
  for (var i = 0; i < links.length; i++) {
    if (links[i].getAttribute("href") === page) { links[i].classList.add("active"); }
  }
}
setupMenu();
