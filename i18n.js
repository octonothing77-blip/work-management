/* i18n.js - Монгол <-> English хэлний сонголт.
   Сонголт хөтөчид хадгалагдана. Хуудас дахь Монгол текстийг (статик болон JS-ээр
   үүссэн) англи руу орчуулна. Толгой хэсэгт "EN / МН" товч нэмнэ.
   alert/confirm/prompt-ийн текстийг бас орчуулна. Хэрэглэгчийн оруулсан өгөгдөлд хүрэхгүй. */
(function () {
  var KEY = "cb_lang";
  var lang = "mn";
  try { lang = localStorage.getItem(KEY) === "en" ? "en" : "mn"; } catch (e) { lang = "mn"; }
  window.LANG = lang;

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAYS = { "Ням": "Sun", "Даваа": "Mon", "Мягмар": "Tue", "Лхагва": "Wed", "Пүрэв": "Thu", "Баасан": "Fri", "Бямба": "Sat" };

  var DICT = {
    /* --- нийтлэг --- */
    "Нүүр хуудас": "Home", "Цаг ба цалин": "Time & Salary", "Чөлөө": "Leave", "Ажилтнууд": "Employees",
    "Шилдэг ажилтан": "Top Employee", "Нэвтрэх": "Log in", "Боломжууд": "Features", "Цэс нээх": "Open menu",
    "Доош гүйлгэх": "Scroll down", "Гарах": "Log out", "Харанхуй горим": "Dark mode", "Гэгээтэй горим": "Light mode",
    "© 2026. Бүх эрх хамгаалагдсан.": "© 2026. All rights reserved.", "© 2026. Админ хэсэг.": "© 2026. Admin area.",
    "Ажлын удирдлагын систем": "Work Management System", "Профайл": "Profile", "Админ": "Admin",
    "Ажилтан": "Employee", "Хэрэглэгч": "User", "Нэр": "Name", "Имэйл": "Email", "Нууц үг": "Password",
    "Эрх": "Role", "Албан тушаал": "Position", "Утас": "Phone", "Хадгалах": "Save", "Болих": "Cancel",
    "Төрөл": "Type", "Төлөв": "Status", "Огноо": "Date", "Үйлдэл": "Actions", "Хугацаа": "Period",
    "Хүлээгдэж буй": "Pending", "Зөвшөөрсөн": "Approved", "Татгалзсан": "Rejected", "Биелсэн": "Done",
    "Нээх": "Open", "Дэлгэрэнгүй": "Details", "Устгах": "Delete", "Засах": "Edit", "Өдөр": "Day",
    "Нийт": "Total", "Цаг": "Hours", "Илүү цаг": "Overtime", "Бонус": "Bonus", "Оруулаагүй": "Not provided",
    "Ажилтан бүртгэгдээгүй байна.": "No employees registered.",
    "Одоогоор ажилтан бүртгэгдээгүй байна.": "No employees registered yet.",

    /* --- нүүр хуудас --- */
    "Ажлын цаг, цалин, ажилтны мэдээлэл, хүсэлт, гүйцэтгэлийг нэг дор удирдах компанийн ухаалаг дотоод систем.":
      "A smart internal company system to manage work hours, salary, employee info, requests and performance in one place.",
    "Манай ажилтнууд": "Our employees", "Бүх ажилтныг харах": "View all employees", "Зар мэдээ": "Announcements",
    "Ажлаа эхлэх, дуусгах цагаа бүртгүүлнэ. Систем календарь дээрх өдөр бүрийн ажилласан цаг, илүү цаг, цалинг автоматаар бодно.":
      "Log when you start and finish work. The system automatically calculates hours, overtime and salary for every day on the calendar.",
    "Ажилтны мэдээлэл": "Employee info",
    "Албан тушаал, ур чадвар, туршлагаар нь мэргэжилтэн хайж, хүсэлт илгээнэ.":
      "Find specialists by position, skills and experience, and send them requests.",
    "Ирц, даалгаврын биелэлтээр оноо бодож, 24 цаг тутамд шинэчилж, сар бүр шилдэг ажилтныг тодруулна.":
      "Scores are based on attendance and task completion, refreshed every 24 hours, and a top employee is picked each month.",
    "Миний профайл": "My profile",
    "Хувийн мэдээллээ засаж, танд оноосон даалгавар болон ирсэн хүсэлтийг хараарай.":
      "Edit your personal info and see your assigned tasks and incoming requests.",
    "Хэрхэн ажилладаг вэ?": "How does it work?", "Нэвтэрнэ": "Log in",
    "Ажилтан өөрийн аккаунтаар системд нэвтэрнэ.": "Employees sign in with their own account.",
    "Цагаа бүртгүүлнэ": "Log your time",
    "Ажил эхлэх, дуусгах цагаа бүртгүүлж, цалингаа харна.": "Record when you start and finish work, and see your salary.",
    "Оноо цуглуулна": "Earn points",
    "Ирц, гүйцэтгэлээрээ оноо авч, сарын шилдэг ажилтан болно.": "Earn points for attendance and performance and become employee of the month.",
    "Одоо эхлэх": "Get started",

    /* --- нэвтрэх --- */
    "Админ таны өгсөн аккаунтаар нэвтэрнэ үү": "Sign in with the account your admin gave you",
    "Хэн бэ?": "Who are you?", "Имэйл хаягаа бичнэ үү": "Enter your email address",
    "Имэйл болон нууц үгээ бичнэ үү.": "Please enter your email and password.",
    "Админ эрхээр зөвхөн /admin/ хуудсаар нэвтэрнэ.": "Admins can only sign in through the /admin/ page.",
    "Сонгосон эрх бүртгэлтэй тохирохгүй байна.": "The selected role does not match this account.",
    "Ийм бүртгэл олдсонгүй.": "No such account found.",
    "Имэйл эсвэл нууц үг буруу байна.": "Incorrect email or password.",
    "Бүртгэл идэвхжээгүй байна. Админтай холбогдоно уу.": "This account is not activated. Please contact your admin.",
    "Системд нэвтрэх.": "Sign in to the system.",

    /* --- цаг ба цалин --- */
    "Он, сар, өдрийг календарь дээрээс авч, ажилласан цаг болон цалинг автоматаар бодно":
      "Hours and salary are calculated automatically from the calendar date",
    "Ажлын цаг бүртгэх": "Time tracking", "Ажил эхэлсэн": "Start work", "Ажил дууссан": "End work",
    "Ажлын цаг эхлээгүй байна": "Work has not started",
    "Эхлээд \"Ажил эхэлсэн\" товчийг дарна уу.": "Please press \"Start work\" first.",
    "Сарын цалин": "Monthly salary", "Сарын үндсэн цалин": "Monthly base salary", "Ажилласан цаг": "Hours worked",
    "Бодогдсон үндсэн цалин": "Calculated base pay", "Илүү цагийн мөнгө": "Overtime pay",
    "Нийт авах цалин": "Total salary", "Цалингаа авах": "Receive salary", "Өнөөдөр": "Today",
    "Сарын цагийн бүртгэл": "Monthly time log", "Эхэлсэн": "Started", "Дууссан": "Ended", "Ажилласан": "Worked",
    "Тогтоогоогүй": "Not set", "Цалин орж ирлээ!": "Your salary has arrived!",
    "Таны сарын цалинг админ хараахан тогтоогоогүй байна.": "Your monthly salary has not been set by the admin yet.",
    "Цалин хараахан олгогдоогүй байна. Дүн ажилласан цагаар автоматаар шинэчлэгдэж байна.":
      "Salary has not been paid out yet. The amount updates automatically with hours worked.",
    "Ажлын өдрийн норм 8 цаг. 8 цагаас хэтэрсэн хэсэг илүү цагт тооцогдож энгийн цагийн үнээр, 22:00 цагаас хойших хэсэг 1.5 дахин төлөгдөнө. Бямба/Ням гарагт ажилласан бүх цаг 2 дахин төлөгдөнө. Зөвшөөрөгдсөн цалинтай чөлөө (амралт, өвчний) ажлын өдөр бүр 8 цаг гэж тооцогдоно. Цалинг админ олгосны дараа \"Цалингаа авах\" товч гарна.":
      "The weekday norm is 8 hours. Time beyond 8 hours counts as overtime and is paid at the regular hourly rate, and the part after 22:00 is paid at 1.5x. All hours worked on Saturday/Sunday are paid at 2x. Approved paid leave (vacation, sick) counts as 8 hours per working day. The \"Receive salary\" button appears after the admin pays out the salary.",
    "Дав": "Mon", "Мяг": "Tue", "Лха": "Wed", "Пүр": "Thu", "Баа": "Fri", "Бям": "Sat",
    "Цалингүй": "Unpaid", "ажиллаж байна": "working", "Энэ сард бүртгэгдсэн цаг алга.": "No time recorded this month.",
    "Ээлжийн амралт": "Annual leave", "Өвчний чөлөө": "Sick leave", "Цалингүй чөлөө": "Unpaid leave",

    /* --- чөлөө --- */
    "Чөлөө, амралт": "Leave & vacation",
    "Хүсэлтээ илгээхэд админ шийдвэрлэнэ. Зөвшөөрөгдсөн цалинтай чөлөө таны цалинд автоматаар тооцогдоно.":
      "Submit your request and the admin will decide. Approved paid leave is counted in your salary automatically.",
    "Чөлөө хүсэх": "Request leave", "Эхлэх өдөр": "Start date", "Дуусах өдөр": "End date", "Шалтгаан": "Reason",
    "Товч тайлбар": "Short description", "Хүсэлт илгээх": "Send request", "Миний хүсэлтүүд": "My requests",
    "Ажлын өдөр": "Working days", "Тайлбар": "Note", "Цуцлах": "Cancel request",
    "Хүсэлт илгээгээгүй байна.": "You have not sent any requests.",
    "Эхлэх, дуусах өдрөө сонгоно уу.": "Please choose a start and end date.",
    "Дуусах өдөр эхлэх өдрөөс өмнө байж болохгүй.": "The end date cannot be before the start date.",
    "Сонгосон хугацаанд ажлын өдөр алга (зөвхөн Бямба, Ням).": "There are no working days in the selected period (only Saturday and Sunday).",
    "Энэ хугацаанд өмнө илгээсэн чөлөөтэй давхцаж байна.": "This period overlaps with a leave request you already sent.",
    "Хүсэлт илгээгдлээ. Админ шийдвэрлэнэ.": "Request sent. The admin will decide.",
    "Хүсэлтийг цуцлах уу?": "Cancel this request?",

    /* --- ажилтнууд --- */
    "Мэргэжилтнээ олж, ур чадвар, туршлагыг нь харна уу.": "Find a specialist and see their skills and experience.",
    "Нэр, мэргэжил, ур чадвараар хайх...": "Search by name, profession or skills...",
    "Хүсэлт илгээхийн тулд нэвтэрнэ үү. Нэвтрэх хуудас руу очих уу?": "Please log in to send a request. Go to the login page?",
    "Өөртөө хүсэлт илгээх боломжгүй.": "You cannot send a request to yourself.",
    "Хүсэлт илгээгдлээ.": "Request sent.",

    /* --- leaderboard --- */
    "Энэ сарын ирц (60%) болон даалгаврын биелэлт (40%)-ээр бодсон оноо. 24 цаг тутамд шинэчлэгдэнэ.":
      "Score based on this month's attendance (60%) and task completion (40%). Refreshed every 24 hours.",
    "Байр": "Rank", "Оноо": "Score", "Ирц": "Attendance", "Биелсэн даалгавар": "Tasks done",
    "🏆 Сарын шилдэг ажилтан (Employee of the Month):": "🏆 Employee of the Month:",
    "Энэ сарын шилдэг ажилтан хараахан тодороогүй байна.": "This month's top employee has not been determined yet.",

    /* --- профайл --- */
    "Таны хувийн мэдээлэл": "Your personal information", "Профайл засах": "Edit profile",
    "Жишээ: IT инженер": "e.g. IT Engineer", "Чиглэл": "Field", "Жишээ: Программ хангамж": "e.g. Software",
    "Боловсрол": "Education", "Жишээ: Компьютерийн ухааны бакалавр": "e.g. BSc in Computer Science",
    "Туршлага (жил)": "Experience (years)", "Ур чадвар (таслалаар тусгаарлана)": "Skills (separated by commas)",
    "HTML/CSS, Python, Сүлжээ": "HTML/CSS, Python, Networking", "Жишээ: 9911 2233": "e.g. 9911 2233",
    "Өөрийн тухай": "About me", "Товч танилцуулга": "Short introduction", "Нууц үг солих": "Change password",
    "Шинэ нууц үг": "New password", "6-аас дээш тэмдэгт": "More than 6 characters", "Нууц үг давтах": "Repeat password", "Шинэ нууц үг (өөрчлөхгүй бол хоосон үлдээнэ)": "New password (leave empty to keep the current one)",
    "Миний даалгавар": "My tasks", "Даалгавар": "Task", "Биелүүлсэн": "Mark as done",
    "Надад ирсэн хүсэлт": "Requests to me", "Илгээгч": "Sender", "Хүсэлт": "Request",
    "Танд оноосон даалгавар алга.": "You have no assigned tasks.", "✔ Биелсэн": "✔ Done",
    "Хүсэлт ирээгүй байна.": "No requests received.", "Нэрээ бичнэ үү.": "Please enter your name.",
    "✔ Профайл хадгалагдлаа.": "✔ Profile saved.",
    "Нууц үг 6-аас дээш тэмдэгттэй байна.": "The password must be more than 6 characters.",
    "Хоёр нууц үг таарахгүй байна.": "The two passwords do not match.", "✔ Нууц үг солигдлоо.": "✔ Password changed.", "✔ Профайл болон нууц үг хадгалагдлаа.": "✔ Profile and password saved.",

    /* --- админ --- */
    "Админ нэвтрэх": "Admin login", "Зөвхөн админ эрхтэй бүртгэл нэвтэрнэ": "Only accounts with admin rights can sign in",
    "Админ имэйл": "Admin email", "Админ удирдлагын самбар": "Admin dashboard",
    "Бүртгэл, цаг ба цалин, чөлөө, даалгавар, зар мэдээг эндээс удирдана": "Manage accounts, time & salary, leave, tasks and announcements here",
    "Самбар": "Dashboard", "Бүртгэл": "Accounts", "Чөлөө ба даалгавар": "Leave & tasks", "Зар ба хүсэлт": "News & requests",
    "Шинэ бүртгэл нэмэх": "Add new account", "Ажилтны нэр": "Employee name", "Нууц үг (6-аас дээш)": "Password (more than 6)",
    "Ур чадвар (таслалаар)": "Skills (comma-separated)", "Сарын үндсэн цалин (₮)": "Monthly base salary (₮)",
    "Бүртгэл нэмэх": "Add account", "Бүртгэлүүд": "Accounts list",
    "Бодит горим (Supabase)": "Live mode (Supabase)", "Туршилтын горим (зөвхөн энэ хөтөч)": "Test mode (this browser only)",
    "(идэвхгүй)": "(inactive)", "Энэ бүртгэл админ эрхгүй байна.": "This account has no admin rights.",
    "Нийт бүртгэл": "Total accounts", "Одоо ажиллаж буй": "Working now", "Өнөөдөр ирсэн": "Present today",
    "Хүлээгдэж буй чөлөө": "Pending leave", "Нээлттэй даалгавар": "Open tasks", "Энэ сарын олгоогүй цалин": "Unpaid salaries this month",
    "Одоо ажиллаж буй ажилтнууд": "Employees working now", "Одоо ажиллаж буй ажилтан алга.": "Nobody is working right now.",
    "Бүх ажлын түүх цэвэрлэх": "Clear all work history",
    "Үндсэн админ": "Main admin", "Та": "You", "Идэвхгүй болгох": "Deactivate",
    "Ажилтан өөрөө профайл дээрээ солино": "The employee changes it in their profile",
    "Хоосон бол хэвээр үлдэнэ": "Leave empty to keep it", "Нэр, имэйлээ бөглөнө үү.": "Please fill in name and email.",
    "Ажилласан өдөр": "Days worked", "Чөлөө (цалинтай/үгүй)": "Leave (paid/unpaid)", "Үндсэн": "Base", "Илүү цагийн": "Overtime",
    "Авсан": "Received", "Олгосон": "Paid", "Олгоогүй": "Unpaid", "Олгох": "Pay", "Буцаах": "Undo",
    "Сар сонгох:": "Choose month:",
    "Өдөр бүрийн ажилласан цаг, илүү цаг, чөлөө, цалин календарийн дагуу автоматаар бодогдоно.":
      "Daily hours, overtime, leave and salary are calculated automatically from the calendar.",
    "Цалин олгосон тул эхлээд \"Буцаах\" дарна уу.": "The salary has been paid, so press \"Undo\" first.",
    "Зөв тоо оруулна уу.": "Please enter a valid number.",
    "Эхлээд \"Бүртгэл\" табаас сарын үндсэн цалинг тогтооно уу.": "Please set the monthly base salary in the \"Accounts\" tab first.",
    "Цалин олголтыг буцаах уу?": "Undo this salary payment?", "Шийдвэрлэсэн": "Resolved",
    "Хүлээгдэж буй хүсэлт алга.": "No pending requests.", "Түүх алга.": "No history.",
    "Зөвшөөрөх": "Approve", "Татгалзах": "Reject", "Татгалзсан шалтгаан (заавал биш):": "Reason for rejection (optional):",
    "Чөлөөний бүртгэлийг устгах уу?": "Delete this leave record?",
    "Даалгавар өгөхийн тулд эхлээд \"Ажилтан\" эрхтэй бүртгэл нэмнэ үү.": "To assign tasks, first add an account with the \"Employee\" role.",
    "Шинэ даалгавар": "New task", "Дуусах хугацаа": "Due date", "Даалгаврын тайлбар": "Task description",
    "Даалгавар өгөх": "Assign task", "Бүх даалгавар": "All tasks", "Даалгавар алга.": "No tasks.",
    "Дахин нээх": "Reopen", "Биелсэн болгох": "Mark as done", "Даалгавраа бичнэ үү.": "Please enter the task.",
    "Даалгаврыг устгах уу?": "Delete this task?",
    "Шинэ зар": "New announcement", "Гарчиг": "Title", "Жишээ: Цагийн хуваарь өөрчлөгдөнө": "e.g. Schedule changes",
    "Агуулга": "Content", "Нийтлэх": "Publish",
    "Нийтэлсэн зар нүүр хуудсанд зөвхөн нэвтэрсэн ажилтанд харагдана.": "Published announcements are shown on the home page to logged-in employees only.",
    "Нийтэлсэн зарууд": "Published announcements", "Зар алга.": "No announcements.", "Гарчгаа бичнэ үү.": "Please enter a title.",
    "Зарыг устгах уу?": "Delete this announcement?", "Ажилтнуудын хүсэлт": "Employee requests", "Хүлээн авагч": "Recipient",
    "Энэ сарын цаг": "Hours this month", "Одоо шинэчлэх": "Refresh now",
    "Оноо = 60% ирц + 40% даалгаврын биелэлт. Ирц нь зөвшөөрөгдсөн чөлөөг хасаж бодогдоно. Нийтийн Leaderboard 24 цаг тутамд шинэчлэгдэнэ.":
      "Score = 60% attendance + 40% task completion. Attendance excludes approved leave. The public leaderboard refreshes every 24 hours.",
    "Тайлан": "Reports", "Нийт ажилласан цаг": "Total hours worked", "Үндсэн цалин": "Base salary",
    "Компанийн нийт цалин": "Company total salary", "Цалингийн тайлан": "Payroll report",
    "Ажилтан бүрийн цаг, илүү цаг, чөлөө, цалин, олголтын төлөв.": "Hours, overtime, leave, salary and payment status for each employee.",
    "CSV татах": "Download CSV", "Өдрийн ирцийн тайлан": "Daily attendance report",
    "Өдөр бүрийн эхэлсэн, дууссан цаг болон чөлөөний тэмдэглэл.": "Start and end times and leave notes for each day.",
    "Чөлөөний тайлан": "Leave report", "Сонгосон сард хамаарах бүх чөлөөний хүсэлт, төлөв.": "All leave requests and statuses for the selected month.",
    "Бүх ажилтны ажлын түүхийг цэвэрлэх үү? Буцаах боломжгүй.": "Clear the work history of all employees? This cannot be undone."
  };

  function hm(s) { return s.replace(/(\d+) цаг (\d+) мин/g, "$1 h $2 min"); }

  var PATTERNS = [
    [/^(\d{2}-\d{2}|\d{4}-\d{2}-\d{2}) ([^\s]+)$/, function (m) { return DAYS[m[2]] ? m[1] + " " + DAYS[m[2]] : null; }],
    [/^Өнөөдөр: (\d+) оны (\d+)-р сарын (\d+), (\S+)$/, function (m) {
      return "Today: " + (DAYS[m[4]] || m[4]) + ", " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[3] + ", " + m[1]; }],
    [/^(\d+) оны (\d+)-р сарын цалин$/, function (m) { return "Salary for " + MONTHS[parseInt(m[2], 10) - 1] + " " + m[1]; }],
    [/^(\d+) оны (\d+)-р сар$/, function (m) { return MONTHS[parseInt(m[2], 10) - 1] + " " + m[1]; }],
    [/^Ажилласан: (.+)$/, function (m) { return "Worked: " + m[1]; }],
    [/^Өнөөдөр ажилласан: (.+)$/, function (m) { return "Worked today: " + m[1]; }],
    [/^Эхэлсэн цаг: (.+)$/, function (m) { return "Started at: " + m[1]; }],
    [/^Дууссан цаг: (\S+)\. Энэ удаа ажилласан: (.+?)\.( \(өдрүүдэд хуваагдан бүртгэгдлээ\))?$/, function (m) {
      return "Ended at: " + m[1] + ". Worked this time: " + hm(m[2]) + "." + (m[3] ? " (split across days)" : ""); }],
    [/^Дууссан цаг: (.+)$/, function (m) { return "Ended at: " + m[1]; }],
    [/^(\d+ цаг \d+ мин) \(илүү: (\d+ цаг \d+ мин)\)$/, function (m) { return hm(m[1]) + " (overtime: " + hm(m[2]) + ")"; }],
    [/^\d+ цаг \d+ мин$/, function (m) { return hm(m[0]); }],
    [/^(\d+) өдөр цалинтай, (\d+) өдөр цалингүй$/, function (m) { return m[1] + " days paid, " + m[2] + " days unpaid"; }],
    [/^(\d+(?:\.\d+)?) ц( •)?$/, function (m) { return m[1] + " h" + (m[2] || ""); }],
    [/^✔ Цалингаа авсан байна \((.+)\)\.$/, function (m) { return "✔ Salary received (" + m[1] + ")."; }],
    [/^Нийт (.+) цалингаа авах уу\?$/, function (m) { return "Receive your total salary of " + m[1] + "?"; }],
    [/^(\d+) оноо$/, function (m) { return m[1] + " pts"; }],
    [/^(\d+) өдөр$/, function (m) { return m[1] + (m[1] === "1" ? " day" : " days"); }],
    [/^Туршлага: (.+) жил$/, function (m) { return "Experience: " + m[1] + " years"; }],
    [/^Чиглэл: (.+)$/, function (m) { return "Field: " + m[1]; }],
    [/^Боловсрол: (.+)$/, function (m) { return "Education: " + m[1]; }],
    [/^(.+)-д илгээх хүсэлтээ бичнэ үү:$/, function (m) { return "Write your request to " + m[1] + ":"; }],
    [/^Сүүлд шинэчлэгдсэн: (.+) · Дараагийн (?:автомат )?шинэчлэл: (.+)$/, function (m) {
      return "Last updated: " + m[1] + " · Next update: " + m[2]; }],
    [/^Хадгалж чадсангүй: (.+)$/, function (m) { return "Could not save: " + m[1]; }],
    [/^Системд алдаа гарлаа: (.+)$/, function (m) { return "System error: " + m[1]; }],
    [/^Алдаа: (.+)$/, function (m) { return "Error: " + m[1]; }],
    [/^Leaderboard уншиж чадсангүй: (.+)$/, function (m) { return "Could not load the leaderboard: " + m[1]; }],
    [/^Хүлээгдэж буй хүсэлт \((\d+)\)$/, function (m) { return "Pending requests (" + m[1] + ")"; }],
    [/^Бүртгэл засах: (.+)$/, function (m) { return "Edit account: " + m[1]; }],
    [/^(.+) - (\d{4}-\d{2}) өдрийн цаг$/, function (m) { return m[1] + " - daily hours, " + m[2]; }],
    [/^(.+) бүртгэлийг идэвхгүй болгох уу\? Нэвтрэх эрх хаагдана, түүхэн өгөгдөл хадгалагдана\.$/, function (m) {
      return "Deactivate " + m[1] + "? Login access will be blocked; historical data is kept."; }],
    [/^(.+)-ийн (\d{4}-\d{2}) сарын бонус \(₮\):$/, function (m) { return "Bonus for " + m[1] + ", " + m[2] + " (₮):"; }],
    [/^(.+)-д (\d{4}-\d{2}) сарын (.+) цалин олгох уу\?$/, function (m) { return "Pay " + m[1] + " the " + m[3] + " salary for " + m[2] + "?"; }],
    [/^(.+) \(цалинтай\)$/, function (m) { var t = core(m[1]); return t + " (paid)"; }],
    [/^(.+) \(цалингүй\)$/, function (m) { var t = core(m[1]); return t + " (unpaid)"; }],
    [/^(.+) \((\d{4})\)$/, function (m) { var t = core(m[1]); return t === m[1] ? null : t + " (" + m[2] + ")"; }]
  ];

  function core(c) {
    if (Object.prototype.hasOwnProperty.call(DICT, c)) { return DICT[c]; }
    for (var i = 0; i < PATTERNS.length; i++) {
      var m = PATTERNS[i][0].exec(c);
      if (m) {
        var out = PATTERNS[i][1](m);
        if (out !== null && out !== undefined) { return out; }
      }
    }
    return c;
  }

  // Хоосон зайг хадгалж, дундах текстийг орчуулна
  function tr(s) {
    if (lang !== "en" || typeof s !== "string" || !/[Ѐ-ӿ]/.test(s)) { return s; }
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    var out = core(m[2]);
    return out === m[2] ? s : m[1] + out + m[3];
  }
  window.tr = tr;

  if (lang === "en") {
    ["alert", "confirm", "prompt"].forEach(function (name) {
      var orig = window[name];
      if (typeof orig !== "function") { return; }
      window[name] = function (message, extra) {
        return name === "prompt" ? orig.call(window, tr(message), extra) : orig.call(window, tr(message));
      };
    });
  }

  /* ---------- DOM ---------- */
  var ATTRS = ["placeholder", "title", "aria-label"];

  function fixText(node) {
    var v = node.nodeValue, t = tr(v);
    if (t !== v) { node.nodeValue = t; }
  }
  function fixAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (v) { var t = tr(v); if (t !== v) { el.setAttribute(ATTRS[i], t); } }
    }
  }
  function walk(node) {
    if (node.nodeType === 3) { fixText(node); return; }
    if (node.nodeType !== 1) { return; }
    var tag = node.tagName;
    if (tag === "SCRIPT" || tag === "STYLE") { return; }
    fixAttrs(node);
    if (tag === "TEXTAREA") { return; }
    for (var n = node.firstChild; n; n = n.nextSibling) { walk(n); }
  }

  function addToggle() {
    var host = document.querySelector(".header-actions") || document.querySelector("header");
    if (!host) { return; }
    var b = document.createElement("button");
    b.type = "button";
    b.className = "button small lang-toggle";
    b.textContent = lang === "en" ? "🌐 МН" : "🌐 EN";
    var label = lang === "en" ? "Монгол хэл рүү шилжих" : "Switch to English";
    b.title = label;
    b.setAttribute("aria-label", label);
    b.onclick = function () {
      try { localStorage.setItem(KEY, lang === "en" ? "mn" : "en"); } catch (e) { /* хадгалах боломжгүй */ }
      window.location.reload();
    };
    host.appendChild(b);
  }

  function init() {
    document.documentElement.setAttribute("lang", lang === "en" ? "en" : "mn");
    addToggle();
    if (lang !== "en") { return; }
    document.title = tr(document.title);
    walk(document.body);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === "childList") {
          for (var j = 0; j < m.addedNodes.length; j++) { walk(m.addedNodes[j]); }
        } else if (m.type === "characterData") {
          fixText(m.target);
        } else if (m.type === "attributes") {
          fixAttrs(m.target);
        }
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  if (typeof document !== "undefined" && document.body) { init(); }
  else if (typeof document !== "undefined") { document.addEventListener("DOMContentLoaded", init); }
})();
