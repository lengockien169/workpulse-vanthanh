/* WorkPulse — Đại Đội Hình Kiếm Lai (Vô Danh Tiên Sinh -> 6 Trụ Cột -> 22 Thành Viên -> Đầu việc) */
const LS_KEY = "workpulse_team_v9";
const STATUS = { todo: "Chưa làm", doing: "Đang làm", done: "Xong" };
const ST_ORDER = ["todo", "doing", "done"];
const COLORS = ["", "#0d9488", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#ca8a04", "#0284c7", "#475569"];
const EMP_PALETTE = ["#0d9488", "#2563eb", "#7c3aed", "#ea580c", "#db2777", "#ca8a04", "#0284c7", "#059669"];
const H_GAP = 64, V_GAP = 14;

const $ = (s) => document.querySelector(s);
const stage = $("#stage"), world = $("#world"), edgesSvg = $("#edges");

let store = null;
let board = null;
let sel = null;
let currentView = "mindmap";
let view = { x: 0, y: 0, k: 1 };
let undoStack = [], redoStack = [], editingId = null, sizes = {}, drag = null, searchQ = "";
let sharedPreview = null;

const uid = () => Math.random().toString(36).slice(2, 10);
const N = (id) => board.nodes[id];

function makeNode(id, text, parent, x, y, extra = {}) {
  return {
    id, text, parent, children: [], x, y,
    kind: extra.kind || "task", // 'root' | 'lead' | 'member' | 'task'
    role: extra.role || "",
    avatar: extra.avatar || "",
    status: extra.status || "todo",
    priority: extra.priority || "med",
    collapsed: false,
    note: extra.note || "",
    due: extra.due || "",
    color: extra.color || "",
  };
}

// Bảng tên Hán tương ứng để nút "🔍 Tìm ảnh" ra đúng ảnh nhân vật Kiếm Lai nét đẹp nhất!
const KIEM_LAI_HAN_NAME = {
  "Văn Thánh Tiên Sinh": "剑来 老秀才 文圣 头像",
  "Thôi Sàm": "剑来 崔瀺 头像",
  "Thôi Đông Sơn": "剑来 崔东山 头像",
  "Tống Tập Tân": "剑来 宋集薪 头像",
  "Khương Thượng Chân": "剑来 姜尚真 头像",
  "Tả Hữu": "剑来 左右 剑修 头像",
  "Ninh Diêu": "剑来 宁姚 头像",
  "Lưu Tiện Dương": "剑来 刘羡阳 头像",
  "Tề Tĩnh Xuân": "剑来 齐静春 头像",
  "Lâm Thủ Nhất": "剑来 林守一 头像",
  "Lý Hoè": "剑来 李槐 头像",
  "Lý Bảo Bình": "剑来 李宝瓶 头像",
  "Triệu Diêu": "剑来 赵繇 头像",
  "Lưu Thập Lục": "剑来 刘十六 头像",
  "Trần Như Sơ": "剑来 陈如初 头像",
  "Ngụy Bách": "剑来 魏檗 头像",
  "Lục Chi": "剑来 陆芝 头像",
  "Trần Bình An": "剑来 陈平安 头像",
  "Bùi Tiền": "剑来 裴钱 头像",
  "Trần Cảnh Thanh": "剑来 陈景清 头像",
  "Chu Mễ Lạp": "剑来 朱敛 暖树 剑来 头像",
  "Trịnh Đại Phong": "剑来 郑大风 头像",
};

// Ảnh đại diện mặc định hoạt hình 3D Kiếm Lai (lưu sẵn tại ./avatars/ trên Cloudflare CDN)
const KIEM_LAI_DEFAULT_AVATARS = {
  "Văn Thánh Tiên Sinh": "./avatars/van_thanh.jpg?v=13",
  "Thôi Sàm": "./avatars/thoi_sam.jpg?v=13",
  "Tả Hữu": "./avatars/ta_huu.jpg?v=13",
  "Tề Tĩnh Xuân": "./avatars/te_tinh_xuan.jpg?v=13",
  "Lưu Thập Lục": "./avatars/luu_thap_luc.jpg?v=13",
  "Trần Bình An": "./avatars/tran_binh_an.jpg?v=13",
};

// Cấp 1 (Gốc): Văn Thánh Tiên Sinh -> Cấp 2: 5 Đệ Tử Đích Truyền Văn Thánh (tất cả thẻ nền trắng đồng nhất, màu sắc chỉ dành cho tiến độ)
const KIEM_LAI_ORG = [
  {
    name: "Thôi Sàm",
    role: "Đại Sư Huynh · Chiến Lược & Kế Hoạch",
    color: "",
    members: [],
  },
  {
    name: "Tả Hữu",
    role: "Nhị Sư Huynh · Kỷ Luật & Kiểm Duyệt",
    color: "",
    members: [],
  },
  {
    name: "Tề Tĩnh Xuân",
    role: "Tam Sư Huynh · Nội Dung & Đào Tạo",
    color: "",
    members: [],
  },
  {
    name: "Lưu Thập Lục",
    role: "Tứ Sư Huynh · Vận Hành & Kỹ Thuật",
    color: "",
    members: [],
  },
  {
    name: "Trần Bình An",
    role: "Tiểu Sư Đệ · Điều Hành & Tổng Điều Phối",
    color: "",
    members: [],
  },
];

function newBoardData(rootText, withKiemLaiTeam = false) {
  const rid = uid();
  const rName = rootText || "Văn Thánh Tiên Sinh";
  const nodes = {
    [rid]: makeNode(rid, rName, null, 0, 0, {
      kind: "root",
      role: "Chưởng Môn · Tổng Quản Lý Cao Nhất",
      avatar: KIEM_LAI_DEFAULT_AVATARS[rName] || "",
      color: "",
    }),
  };
  if (withKiemLaiTeam) {
    KIEM_LAI_ORG.forEach((lead, i) => {
      const lid = uid();
      nodes[lid] = makeNode(lid, lead.name, rid, 330, (i - 2) * 116, {
        kind: "lead",
        role: lead.role,
        avatar: KIEM_LAI_DEFAULT_AVATARS[lead.name] || "",
        color: "",
      });
      nodes[rid].children.push(lid);
    });
  }
  return {
    root: rid,
    layoutDir: "horizontal",
    nodes,
    view: null,
  };
}

function normalizeBoard(data) {
  if (!data || !data.root || !data.nodes || !data.nodes[data.root]) return newBoardData("Văn Thánh Tiên Sinh", true);
  if (!data.layoutDir) data.layoutDir = "horizontal";
  Object.values(data.nodes).forEach((n) => {
    if (!Array.isArray(n.children)) n.children = [];
    if (!n.status) n.status = "todo";
    if (!n.priority) n.priority = "med";
    if (n.role == null) n.role = "";
    if (n.avatar == null) n.avatar = "";
    if ((!n.avatar || n.avatar.startsWith("./avatars/")) && !n.avatarCleared && KIEM_LAI_DEFAULT_AVATARS[n.text]) {
      n.avatar = KIEM_LAI_DEFAULT_AVATARS[n.text];
    }
    if (!n.kind) {
      if (n.id === data.root) n.kind = "root";
      else if (n.parent === data.root) n.kind = "lead";
      else n.kind = "task";
    }
  });
  return data;
}

const isRoot = (id) => id === board.root;
const isLead = (id) => N(id)?.kind === "lead" || (!isRoot(id) && N(id)?.parent === board.root);
const isMember = (id) => N(id)?.kind === "member";
const isPerson = (id) => isRoot(id) || isLead(id) || isMember(id);

function initialsOf(name) {
  const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* ---------- Lưu trữ ---------- */
function load() {
  try { store = JSON.parse(localStorage.getItem(LS_KEY)); } catch (_) { store = null; }
  if (!store || !Array.isArray(store.boards) || !store.boards.length) {
    const b = { id: uid(), name: "Văn Thánh Nhất Mạch — Kiếm Lai", data: newBoardData("Văn Thánh Tiên Sinh", true) };
    store = { boards: [b], current: b.id, theme: "light", lastView: "mindmap" };
  }
  if (store.theme === "dark") document.body.classList.add("dark");

  if (location.hash && location.hash.startsWith("#share=")) {
    try {
      const payload = decodeSharePayload(location.hash.slice(7));
      if (payload && payload.data) {
        sharedPreview = { name: payload.name || "Sơ đồ chia sẻ", data: normalizeBoard(payload.data) };
        $("#sharedBoardTitle").textContent = sharedPreview.name;
        $("#sharedBanner").style.display = "flex";
        board = sharedPreview.data;
        sel = board.root;
        renderBoardSelect();
        switchView("mindmap");
        return;
      }
    } catch (_) {}
  }

  switchBoard(store.current, store.lastView || "mindmap");
}

function curBoard() {
  return store.boards.find((b) => b.id === store.current) || store.boards[0];
}

let hasPositionedView = false;
let saveTimer = null;
function save() {
  if (sharedPreview) return;
  if (board && hasPositionedView) board.view = { ...view };
  store.lastView = currentView;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(store));
      const s = $("#savedBadge");
      s.classList.add("on");
      clearTimeout(s._t);
      s._t = setTimeout(() => s.classList.remove("on"), 1200);
    } catch (e) { toast("Không lưu được: " + e.message); }
  }, 220);
}

/* ---------- Bảng ---------- */
function renderBoardSelect() {
  const bs = $("#boardSel");
  bs.innerHTML = "";
  store.boards.forEach((b) => {
    const o = document.createElement("option");
    o.value = b.id; o.textContent = b.name; bs.appendChild(o);
  });
  bs.value = store.current;
}

function switchBoard(id, targetView) {
  sharedPreview = null;
  $("#sharedBanner").style.display = "none";
  store.current = id;
  const b = curBoard();
  store.current = b.id;
  board = normalizeBoard(b.data);
  b.data = board;
  sel = board.root;
  undoStack = []; redoStack = [];
  hasPositionedView = !!(board.view && (board.view.x !== 0 || board.view.y !== 0 || board.view.k !== 1));
  renderBoardSelect();
  updateLayoutDirBtn();
  switchView(targetView || currentView);
  save();
}

function newBoard() {
  const name = prompt("Tên dự án / nhóm mới:", "Dự án " + (store.boards.length + 1));
  if (!name || !name.trim()) return;
  const useTeam = confirm("Tạo kèm sẵn toàn bộ đội hình Văn Thánh Nhất Mạch?");
  const b = { id: uid(), name: name.trim(), data: newBoardData("Văn Thánh Tiên Sinh", useTeam) };
  store.boards.push(b);
  switchBoard(b.id, currentView);
}

function renameBoard() {
  if (sharedPreview) { toast("Hãy lưu bảng chia sẻ vào máy trước khi đổi tên."); return; }
  const b = curBoard();
  const name = prompt("Đổi tên bảng:", b.name);
  if (!name || !name.trim()) return;
  b.name = name.trim(); renderBoardSelect(); save();
}

function deleteBoard() {
  if (sharedPreview) return exitSharedPreview();
  if (store.boards.length <= 1) { toast("Cần giữ lại ít nhất 1 bảng."); return; }
  const b = curBoard();
  if (!confirm(`Xóa hẳn bảng "${b.name}"? Không thể hoàn tác.`)) return;
  store.boards = store.boards.filter((x) => x.id !== b.id);
  switchBoard(store.boards[0].id);
}
$("#boardSel").addEventListener("change", (e) => switchBoard(e.target.value));

/* ---------- Chuyển 3 góc nhìn ---------- */
function switchView(v) {
  currentView = v;
  document.querySelectorAll(".vtab").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
  document.querySelectorAll(".view-pane").forEach((p) => p.classList.toggle("active", p.id === "view-" + v));
  renderAll();
  if (v === "mindmap") {
    requestAnimationFrame(() => {
      if (hasPositionedView && board.view) {
        view = { ...board.view };
        applyView();
      } else {
        renderMindmap();
        autoLayout();
        renderMindmap();
        fitView();
      }
    });
  }
  save();
}

function renderAll() {
  if (currentView === "dashboard") renderDashboard();
  else if (currentView === "mindmap") renderMindmap();
  else if (currentView === "kanban") renderKanban();
}

/* ---------- Lịch sử hoàn tác ---------- */
function snap() {
  undoStack.push(JSON.stringify(board.nodes));
  if (undoStack.length > 100) undoStack.shift();
  redoStack = [];
  updateUndoBtns();
}
function undo() {
  if (!undoStack.length) return;
  redoStack.push(JSON.stringify(board.nodes));
  board.nodes = JSON.parse(undoStack.pop());
  if (!board.nodes[sel]) sel = board.root;
  renderAll(); save();
}
function redo() {
  if (!redoStack.length) return;
  undoStack.push(JSON.stringify(board.nodes));
  board.nodes = JSON.parse(redoStack.pop());
  if (!board.nodes[sel]) sel = board.root;
  renderAll(); save();
}
function updateUndoBtns() {
  const u = $("#btnUndo"), r = $("#btnRedo");
  if (u) u.disabled = !undoStack.length;
  if (r) r.disabled = !redoStack.length;
}

/* ---------- Tiện ích cây Đội ngũ ---------- */
function descendants(id) {
  const out = [];
  (function walk(x) { (N(x)?.children || []).forEach((c) => { out.push(c); walk(c); }); })(id);
  return out;
}
function visibleIds() {
  const out = [];
  (function walk(id) { out.push(id); const n = N(id); if (n && !n.collapsed) n.children.forEach(walk); })(board.root);
  return out;
}
function allLeads() {
  return (N(board.root)?.children || []).map((id) => N(id)).filter(Boolean);
}
function allStaff() {
  const list = [];
  allLeads().forEach((lead) => {
    list.push(lead);
    (lead.children || []).forEach((cid) => {
      const m = N(cid);
      if (m && isMember(m.id)) list.push(m);
    });
  });
  return list;
}
function allLeafTasks() {
  return Object.values(board.nodes).filter((n) => !isPerson(n.id) && !n.children.some((c) => !isPerson(c)));
}
function taskProgress(id) {
  const n = N(id);
  if (!n) return { d: 0, t: 0, doing: 0 };
  if (isPerson(id)) {
    let d = 0, t = 0, doing = 0;
    n.children.forEach((c) => { const p = taskProgress(c); d += p.d; t += p.t; doing += p.doing; });
    return { d, t, doing };
  }
  const subTasks = n.children.filter((c) => !isPerson(c));
  if (!subTasks.length) {
    return { d: n.status === "done" ? 1 : 0, t: 1, doing: n.status === "doing" ? 1 : 0 };
  }
  let d = 0, t = 0, doing = 0;
  subTasks.forEach((c) => { const p = taskProgress(c); d += p.d; t += p.t; doing += p.doing; });
  return { d, t, doing };
}
function ownerOf(id) {
  let n = N(id);
  while (n && n.parent) {
    const p = N(n.parent);
    if (p && (isMember(p.id) || isLead(p.id))) return p;
    n = p;
  }
  return null;
}
function leadOf(id) {
  let n = N(id);
  while (n && n.parent && n.parent !== board.root) n = N(n.parent);
  return n && n.parent === board.root ? n : null;
}
function pathOf(id) {
  const arr = [];
  let n = N(id);
  while (n && n.parent) { arr.unshift(n.text); n = N(n.parent); }
  return arr;
}
function branchColor(id) {
  let n = N(id);
  while (n) { if (n.color) return n.color; n = n.parent ? N(n.parent) : null; }
  return "#0d9488";
}
const todayStr = () => {
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
const daysDiff = (iso) => {
  if (!iso) return 9999;
  const t0 = new Date(todayStr() + "T00:00:00");
  const t1 = new Date(iso + "T00:00:00");
  return Math.round((t1 - t0) / 86400000);
};
const fmtDue = (s) => { const [y, m, d] = s.split("-"); return `${d}/${m}`; };
const esc = (s) => String(s || "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

/* ==========================================================
   GÓC NHÌN 1: SƠ ĐỒ ĐỘI NGŨ (MINDMAP / ORG-CHART)
   ========================================================== */
function updateLayoutDirBtn() {
  const b = $("#btnLayoutDir");
  if (!b) return;
  b.textContent = board.layoutDir === "vertical" ? "⇅ Cây Tổ Chức" : "⇄ Sơ đồ Ngang";
}
function toggleLayoutDir() {
  snap();
  board.layoutDir = board.layoutDir === "vertical" ? "horizontal" : "vertical";
  updateLayoutDirBtn();
  renderMindmap();
  autoLayout();
  renderMindmap();
  fitView();
  save();
}

function fillAvatarBox(el, n, fallbackText, bgColor) {
  el.innerHTML = "";
  if (bgColor) el.style.background = bgColor;
  if (n && n.avatar) {
    const img = document.createElement("img");
    img.src = n.avatar;
    img.alt = n.text || "";
    img.referrerPolicy = "no-referrer";
    img.onerror = () => { el.innerHTML = ""; el.textContent = fallbackText; };
    el.appendChild(img);
  } else {
    el.textContent = fallbackText;
  }
}

function avatarHtmlSmall(n, col, size = 24) {
  const init = esc(initialsOf(n.text));
  if (n.avatar) {
    return `<span class="emp-ava" style="width:${size}px; height:${size}px; font-size:10px; background:${col};"><img src="${esc(n.avatar)}" referrerpolicy="no-referrer" alt="" onerror="this.remove();" /></span>`;
  }
  return `<span class="emp-ava" style="width:${size}px; height:${size}px; font-size:10px; background:${col};">${init}</span>`;
}

function buildAvatarWithProgressRing(n, prog, isRootFlag, hasLate) {
  const wrap = document.createElement("div");
  wrap.className = "ava-ring-wrap";
  const circ = 2 * Math.PI * 20;
  const doneFrac = prog.t > 0 ? prog.d / prog.t : 0;
  const activeFrac = prog.t > 0 ? (prog.d + prog.doing) / prog.t : 0;
  const offActive = (circ * (1 - activeFrac)).toFixed(2);
  const offDone = (circ * (1 - doneFrac)).toFixed(2);

  wrap.innerHTML = `
    <svg class="ava-ring-svg" viewBox="0 0 46 46">
      <circle class="ava-ring-bg" cx="23" cy="23" r="20"></circle>
      ${prog.doing > 0 ? `<circle class="ava-ring-doing" cx="23" cy="23" r="20" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offActive}"></circle>` : ""}
      ${prog.d > 0 ? `<circle class="ava-ring-done" cx="23" cy="23" r="20" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offDone}"></circle>` : ""}
    </svg>
  `;
  const av = document.createElement("span");
  av.className = isRootFlag ? "root-ava" : "emp-ava";
  fillAvatarBox(av, n, isRootFlag ? "文" : initialsOf(n.text), "");
  wrap.appendChild(av);

  const led = document.createElement("span");
  led.className = "status-led" + (hasLate ? " late" : prog.doing > 0 ? " doing" : (prog.t > 0 && prog.d === prog.t) ? " done" : "");
  led.title = hasLate ? "Có việc trễ hạn" : prog.doing > 0 ? `Đang làm ${prog.doing} việc` : (prog.t > 0 && prog.d === prog.t) ? "Đã hoàn thành hết" : "Chưa có việc đang chạy";
  wrap.appendChild(led);
  return wrap;
}

function firstDoingTaskOf(personId) {
  const ds = descendants(personId);
  for (const did of ds) {
    const x = N(did);
    if (x && !isPerson(did) && !x.children.length && x.status === "doing") return x;
  }
  return null;
}

function hasLateTaskUnder(personId) {
  const today = todayStr();
  return descendants(personId).some((did) => {
    const x = N(did);
    return x && !isPerson(did) && !x.children.length && x.due && x.due < today && x.status !== "done";
  });
}

function renderMindmap() {
  world.querySelectorAll(".node").forEach((e) => e.remove());
  const vis = visibleIds();
  const q = searchQ.trim().toLowerCase();
  const today = todayStr();

  vis.forEach((id) => {
    const n = N(id);
    const rootFlag = isRoot(id);
    const leadFlag = isLead(id);
    const memFlag = isMember(id);
    const personFlag = rootFlag || leadFlag || memFlag;
    const prog = taskProgress(id);
    const hasLate = personFlag ? hasLateTaskUnder(id) : (!!(n.due && n.due < today && n.status !== "done"));

    const el = document.createElement("div");
    el.className = "node"
      + (rootFlag ? " root" : leadFlag ? " emp" : memFlag ? " member" : " st-" + n.status)
      + (personFlag && prog.doing > 0 ? " has-doing" : "")
      + (personFlag && prog.t > 0 && prog.d === prog.t ? " all-done" : "")
      + (id === sel ? " sel" : "")
      + (q && ((n.text || "").toLowerCase().includes(q) || (n.role || "").toLowerCase().includes(q)) ? " hit" : "");
    el.dataset.id = id;
    el.style.left = n.x + "px";
    el.style.top = n.y + "px";

    const head = document.createElement("div");
    head.className = "node-head";
    if (personFlag) {
      head.appendChild(buildAvatarWithProgressRing(n, prog, rootFlag, hasLate));
    } else {
      // Nút vòng tròn trạng thái ngay trên thẻ công việc -> bấm 1 phát chuyển Chưa làm -> Đang làm -> Xong
      const stBtn = document.createElement("button");
      stBtn.className = "task-ring-btn st-" + n.status;
      stBtn.textContent = n.status === "done" ? "✓" : n.status === "doing" ? "▶" : "";
      stBtn.title = `Trạng thái: ${STATUS[n.status]} (bấm để đổi nhanh)`;
      stBtn.addEventListener("mousedown", (e) => e.stopPropagation());
      stBtn.addEventListener("click", (e) => { e.stopPropagation(); cycleStatus(id); });
      head.appendChild(stBtn);
    }

    const titles = document.createElement("div");
    titles.className = "node-titles";
    const t = document.createElement("div");
    t.className = "txt";
    t.textContent = n.text || "(trống)";
    titles.appendChild(t);
    if (personFlag && n.role) {
      const rl = document.createElement("div");
      rl.className = "emp-role";
      rl.textContent = n.role;
      titles.appendChild(rl);
    }
    head.appendChild(titles);
    el.appendChild(head);

    // Hiển thị ngay công việc đang làm trên thẻ Nhân vật để nhìn phát biết "Ai đang làm gì"
    if (leadFlag || memFlag) {
      const doingTask = firstDoingTaskOf(id);
      if (doingTask) {
        const dl = document.createElement("div");
        dl.className = "now-doing-line";
        dl.textContent = `▶ Đang làm: ${doingTask.text}`;
        dl.title = doingTask.text;
        el.appendChild(dl);
      }
    }

    const meta = document.createElement("div");
    meta.className = "meta";
    if (rootFlag) {
      const c1 = document.createElement("span"); c1.className = "chip"; c1.textContent = `${allLeads().length} đệ tử`; meta.appendChild(c1);
      if (prog.t > 0) {
        const pct = Math.round((prog.d / prog.t) * 100);
        const c2 = document.createElement("span"); c2.className = "chip"; c2.textContent = `${prog.d}/${prog.t} xong (${pct}%)`; meta.appendChild(c2);
      }
    } else if (leadFlag || memFlag) {
      if (prog.t > 0) {
        const pct = Math.round((prog.d / prog.t) * 100);
        const c = document.createElement("span"); c.className = "chip";
        c.textContent = `${prog.d}/${prog.t} xong (${pct}%)` + (prog.doing ? ` · ${prog.doing} đang làm` : "");
        meta.appendChild(c);
      } else {
        const c = document.createElement("span"); c.className = "chip"; c.textContent = "Rảnh · Chưa giao việc"; meta.appendChild(c);
      }
      if (hasLate) {
        const cl = document.createElement("span"); cl.className = "chip late"; cl.textContent = "⚠ Có việc trễ"; meta.appendChild(cl);
      }
    } else {
      const c = document.createElement("span"); c.className = "chip st";
      c.style.background = n.status === "done" ? "#16a34a" : n.status === "doing" ? "#f59e0b" : "#94a3b8";
      c.textContent = STATUS[n.status];
      meta.appendChild(c);
      if (n.priority === "high" && n.status !== "done") {
        const cp = document.createElement("span"); cp.className = "chip pr-high"; cp.textContent = "Ưu tiên Cao"; meta.appendChild(cp);
      }
      if (n.due) {
        const cd = document.createElement("span");
        cd.className = "chip" + (hasLate ? " late" : "");
        cd.textContent = (hasLate ? "⚠ " : "📅 ") + fmtDue(n.due);
        meta.appendChild(cd);
      }
    }
    if (n.note) { const cn = document.createElement("span"); cn.textContent = "📝"; cn.title = n.note; meta.appendChild(cn); }
    el.appendChild(meta);

    // Chỉ hiện thanh tiến độ đa đoạn khi đã có việc (hoặc trên thẻ Công việc) — thẻ Văn Thánh không nhận việc thì giữ gọn sạch!
    if (!rootFlag && (!personFlag || prog.t > 0)) {
      const pbar = document.createElement("div");
      pbar.className = "pbar-multi";
      if (personFlag) {
        const wDone = prog.t ? (prog.d / prog.t) * 100 : 0;
        const wDoing = prog.t ? (prog.doing / prog.t) * 100 : 0;
        pbar.innerHTML = `<span class="seg-done" style="width:${wDone.toFixed(1)}%"></span><span class="seg-doing" style="width:${wDoing.toFixed(1)}%"></span>`;
      } else {
        const wDone = n.status === "done" ? 100 : 0;
        const wDoing = n.status === "doing" ? 55 : 0;
        pbar.innerHTML = `<span class="seg-done" style="width:${wDone}%"></span><span class="seg-doing" style="width:${wDoing}%"></span>`;
      }
      el.appendChild(pbar);
    }

    const qplus = document.createElement("button");
    qplus.className = "quick-plus";
    qplus.textContent = "+";
    qplus.title = rootFlag ? "Thêm Đệ tử mới" : "Giao đầu việc mới";
    qplus.addEventListener("mousedown", (e) => e.stopPropagation());
    qplus.addEventListener("click", (e) => {
      e.stopPropagation();
      if (rootFlag) addEmployee(); else addChild(id);
    });
    el.appendChild(qplus);

    if (n.children.length) {
      const tg = document.createElement("div");
      tg.className = "tog";
      tg.textContent = n.collapsed ? "+" + descendants(id).length : "−";
      tg.title = n.collapsed ? "Mở rộng" : "Thu gọn";
      tg.addEventListener("mousedown", (e) => e.stopPropagation());
      tg.addEventListener("click", (e) => { e.stopPropagation(); toggleCollapse(id); });
      el.appendChild(tg);
    }
    world.appendChild(el);
  });

  sizes = {};
  world.querySelectorAll(".node").forEach((el) => { sizes[el.dataset.id] = { w: el.offsetWidth, h: el.offsetHeight }; });
  drawEdges(vis);
  applyView();
  updateSide();
  updateUndoBtns();

  const staff = allStaff();
  const leaves = allLeafTasks();
  const done = leaves.filter((n) => n.status === "done").length;
  const doing = leaves.filter((n) => n.status === "doing").length;
  const pct = leaves.length ? Math.round((done / leaves.length) * 100) : 0;
  $("#mmStats").textContent = `${staff.length} đệ tử · ${leaves.length ? `${doing} đang làm · ${done}/${leaves.length} xong (${pct}%)` : "chưa giao việc"}`;
  $("#hint").style.display = staff.length ? "none" : "block";
}

function drawEdges(vis) {
  let html = "";
  const isVert = board.layoutDir === "vertical";
  (vis || visibleIds()).forEach((id) => {
    const n = N(id);
    if (!n || !n.parent) return;
    const p = N(n.parent), ps = sizes[p.id], cs = sizes[id];
    if (!ps || !cs) return;
    // Màu đường dây nối phản ánh ĐÚNG trạng thái tiến độ công việc!
    let cls = "edge-org";
    if (!isPerson(id)) {
      cls = n.status === "done" ? "edge-done" : n.status === "doing" ? "edge-doing" : "edge-todo";
    } else {
      const pr = taskProgress(id);
      if (pr.doing > 0) cls = "edge-doing";
      else if (pr.t > 0 && pr.d === pr.t) cls = "edge-done";
    }
    if (isVert) {
      if (isRoot(p.id)) {
        const x1 = p.x + ps.w / 2, y1 = p.y + ps.h;
        const x2 = n.x + cs.w / 2, y2 = n.y;
        const my = (y1 + y2) / 2;
        html += `<path class="${cls}" d="M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}"/>`;
      } else {
        const x1 = p.x + 16, y1 = p.y + ps.h;
        const x2 = n.x, y2 = n.y + cs.h / 2;
        html += `<path class="${cls}" d="M${x1},${y1} L${x1},${y2} L${x2},${y2}"/>`;
      }
    } else {
      let x1, x2;
      if (n.x + cs.w / 2 >= p.x + ps.w / 2) { x1 = p.x + ps.w; x2 = n.x; } else { x1 = p.x; x2 = n.x + cs.w; }
      const y1 = p.y + ps.h / 2, y2 = n.y + cs.h / 2, mx = (x1 + x2) / 2;
      html += `<path class="${cls}" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}"/>`;
    }
  });
  edgesSvg.innerHTML = html;
}

function updatePositions() {
  world.querySelectorAll(".node").forEach((el) => {
    const n = N(el.dataset.id);
    el.style.left = n.x + "px"; el.style.top = n.y + "px";
  });
  drawEdges();
}

function applyView() {
  world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`;
  const g = 24 * view.k;
  stage.style.backgroundSize = `${g}px ${g}px`;
  stage.style.backgroundPosition = `${view.x}px ${view.y}px`;
  $("#zoomLbl").textContent = Math.round(view.k * 100) + "%";
}

function autoLayout() {
  const memo = {};
  const sz = (id) => sizes[id] || { w: 215, h: 58 };

  if (board.layoutDir === "vertical") {
    const colGap = 36, rowGap = 68, indentX = 28;
    function colWidth(id, depth) {
      const n = N(id), s = sz(id);
      let w = depth * indentX + s.w;
      if (!n.collapsed) {
        n.children.forEach((c) => { w = Math.max(w, colWidth(c, depth + 1)); });
      }
      return w;
    }
    function placeCol(id, baseX, y, depth) {
      const n = N(id), s = sz(id);
      n.x = baseX + depth * indentX;
      n.y = y;
      let curY = y + s.h + 12;
      if (!n.collapsed) {
        n.children.forEach((c) => { curY = placeCol(c, baseX, curY, depth + 1); });
      }
      return curY + (depth === 0 ? 6 : 0);
    }
    const r = N(board.root), rs = sz(board.root);
    const leads = r.collapsed ? [] : r.children;
    const widths = leads.map((lid) => colWidth(lid, 0));
    const totW = widths.reduce((a, b) => a + b, 0) + colGap * Math.max(0, leads.length - 1);
    const rootCx = r.x + rs.w / 2;
    let curX = rootCx - totW / 2;
    leads.forEach((lid, i) => {
      placeCol(lid, curX, r.y + rs.h + rowGap, 0);
      curX += widths[i] + colGap;
    });
    return;
  }

  function sh(id) {
    if (memo[id] != null) return memo[id];
    const n = N(id), ks = n.collapsed ? [] : n.children;
    const s = ks.reduce((a, k) => a + sh(k), 0) + V_GAP * Math.max(0, ks.length - 1);
    return (memo[id] = Math.max(sz(id).h, s));
  }
  function place(id, x, top) {
    const n = N(id), h = sh(id);
    const ox = n.x, oy = n.y;
    n.x = x; n.y = top + (h - sz(id).h) / 2;
    if (n.collapsed) {
      const dx = n.x - ox, dy = n.y - oy;
      descendants(id).forEach((d) => { N(d).x += dx; N(d).y += dy; });
      return;
    }
    const ks = n.children;
    const tot = ks.reduce((a, k) => a + sh(k), 0) + V_GAP * Math.max(0, ks.length - 1);
    let y = top + (h - tot) / 2;
    ks.forEach((k) => { place(k, x + sz(id).w + H_GAP, y); y += sh(k) + V_GAP; });
  }
  const r = N(board.root);
  place(board.root, r.x, r.y + sz(board.root).h / 2 - sh(board.root) / 2);
}

function relayout() {
  if (currentView === "mindmap") {
    renderMindmap();
    if ($("#chkAuto").checked) { autoLayout(); renderMindmap(); }
  } else {
    autoLayout();
    renderAll();
  }
}
function doAutoLayout() { snap(); renderMindmap(); autoLayout(); renderMindmap(); fitView(); save(); }

const nodeEl = (id) => world.querySelector(`.node[data-id="${id}"]`);
function select(id) {
  if (!id || !board.nodes[id]) return;
  sel = id;
  world.querySelectorAll(".node.sel").forEach((e) => e.classList.remove("sel"));
  const el = nodeEl(id); if (el) el.classList.add("sel");
  updateSide();
}

/* ---------- Thêm Nhân viên & Giao việc ---------- */
function addEmployee(askName = false) {
  const parentId = (sel && isLead(sel) && !askName) ? sel : board.root;
  const isAddingLead = parentId === board.root;
  const p = N(parentId);
  let name = isAddingLead ? `Trụ cột ${p.children.length + 1}` : `Thành viên ${p.children.length + 1}`;
  let role = isAddingLead ? "Trưởng bộ phận" : "Thành viên";
  if (askName) {
    const inp = prompt("Nhập tên Nhân vật mới (có thể ghi vai trò sau dấu - , vd: Bạch Dã - Kỹ thuật):");
    if (!inp || !inp.trim()) return;
    const parts = inp.split(/\s*-\s*/);
    name = parts[0].trim();
    if (parts[1]) role = parts[1].trim();
  }
  snap();
  const id = uid();
  board.nodes[id] = makeNode(id, name, parentId, p.x + 330, p.y + 80, {
    kind: isAddingLead ? "lead" : "member",
    color: "",
    role,
  });
  p.children.push(id);
  p.collapsed = false;
  sel = id;
  relayout();
  save();
  if (!askName && currentView === "mindmap") startEdit(id, true);
  else toast(`Đã thêm "${name}"!`);
}

function addTaskToSelected() {
  if (!sel || !board.nodes[sel] || isRoot(sel)) {
    toast("Văn Thánh Tiên Sinh là quản lý chung — hãy click chọn 1 trong 5 Đệ tử bên phải để giao việc!");
    return;
  }
  addChild(sel);
}

function addChild(pid) {
  if (!pid || !board.nodes[pid]) pid = board.root;
  if (isRoot(pid)) return addEmployee();
  snap();
  const p = N(pid), ps = sizes[pid] || { w: 205, h: 56 };
  const last = p.children.length ? N(p.children[p.children.length - 1]) : null;
  const id = uid();
  const y = last ? last.y + (sizes[last.id]?.h || 46) + V_GAP : p.y;
  board.nodes[id] = makeNode(id, "Đầu việc mới", pid, p.x + ps.w + H_GAP, y, { kind: "task" });
  p.children.push(id);
  p.collapsed = false;
  sel = id;
  relayout(); save();
  if (currentView === "mindmap") startEdit(id, true);
}

function addSibling(id) {
  if (!id || !board.nodes[id] || isRoot(id)) return addEmployee();
  const n = N(id), p = N(n.parent);
  snap();
  const nid = uid();
  const k = n.kind || "task";
  const label = k === "lead" ? `Trụ cột ${p.children.length + 1}` : k === "member" ? `Thành viên ${p.children.length + 1}` : "Đầu việc mới";
  board.nodes[nid] = makeNode(nid, label, p.id, n.x, n.y + (sizes[id]?.h || 46) + V_GAP, {
    kind: k,
    color: k === "lead" ? EMP_PALETTE[p.children.length % EMP_PALETTE.length] : (k === "member" ? p.color : ""),
    role: k === "lead" ? "Trưởng bộ phận" : k === "member" ? "Thành viên" : "",
  });
  p.children.splice(p.children.indexOf(id) + 1, 0, nid);
  sel = nid;
  relayout(); save();
  if (currentView === "mindmap") startEdit(nid, true);
}

function delNode(id) {
  if (!id || !board.nodes[id]) return;
  if (isRoot(id)) { toast("Không thể xóa Gốc (Văn Thánh Tiên Sinh)."); return; }
  const n = N(id);
  if (isPerson(id) && n.children.length) {
    if (!confirm(`Xóa "${n.text}" cùng toàn bộ ${n.children.length} nhánh bên dưới?`)) return;
  }
  snap();
  const p = N(n.parent);
  const idx = p.children.indexOf(id);
  p.children.splice(idx, 1);
  descendants(id).concat(id).forEach((d) => delete board.nodes[d]);
  sel = p.children[Math.min(idx, p.children.length - 1)] || p.id;
  relayout(); save();
  toast("Đã xóa — Ctrl+Z để hoàn tác");
}

function toggleCollapse(id) {
  const n = board.nodes[id]; if (!n || !n.children.length) return;
  snap(); n.collapsed = !n.collapsed; relayout(); save();
}
function cycleStatus(id) {
  const n = board.nodes[id]; if (!n || isPerson(id)) return;
  snap();
  n.status = ST_ORDER[(ST_ORDER.indexOf(n.status) + 1) % ST_ORDER.length];
  renderMindmap(); save();
}
function setField(field, value) {
  const n = board.nodes[sel]; if (!n || n[field] === value) return;
  snap(); n[field] = value;
  if (field === "avatar") n.avatarCleared = !value;
  if (field === "text" || field === "role") relayout(); else renderMindmap();
  save();
}

function startEdit(id, fresh) {
  const el = nodeEl(id); if (!el) return;
  editingId = id;
  const t = el.querySelector(".txt");
  const orig = N(id).text;
  t.contentEditable = "true";
  t.focus();
  const r = document.createRange(); r.selectNodeContents(t);
  const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
  const finish = (ok) => {
    if (editingId !== id) return;
    editingId = null;
    t.contentEditable = "false";
    const val = t.textContent.trim();
    if (ok && val !== orig) { if (!fresh) snap(); N(id).text = val || "(trống)"; }
    relayout(); save();
  };
  t.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); finish(true); }
    else if (e.key === "Escape") { e.preventDefault(); t.textContent = orig; finish(false); }
    else if (e.key === "Tab") { e.preventDefault(); finish(true); addChild(id); }
  };
  t.onblur = () => finish(true);
}

/* ---------- Bảng chi tiết bên phải ---------- */
function toggleSideMobile() { $("#side").classList.toggle("open"); }
function updateSide() {
  const n = board && board.nodes[sel]; if (!n) return;
  const rootFlag = isRoot(sel), leadFlag = isLead(sel), memFlag = isMember(sel), personFlag = isPerson(sel);
  $("#sideTitle").textContent = rootFlag ? "👑 Quản Lý Cao Nhất" : leadFlag ? "🏛 Trụ Cột Bộ Phận" : memFlag ? "👤 Thành Viên" : "📌 Chi tiết Đầu việc";
  $("#sTextLbl").textContent = personFlag ? "Tên nhân vật" : "Nội dung công việc";
  $("#sAvatarWrap").style.display = personFlag ? "block" : "none";
  $("#sRoleWrap").style.display = personFlag ? "block" : "none";
  $("#sStatusWrap").style.display = !personFlag ? "block" : "none";
  $("#sPrioWrap").style.display = !personFlag ? "block" : "none";
  $("#sDueWrap").style.display = !personFlag ? "block" : "none";

  const tx = $("#sText"), rl = $("#sRole"), nt = $("#sNote"), du = $("#sDue"), avIn = $("#sAvatarUrl");
  if (document.activeElement !== tx) tx.value = n.text || "";
  if (document.activeElement !== rl) rl.value = n.role || "";
  if (document.activeElement !== nt) nt.value = n.note || "";
  if (document.activeElement !== du) du.value = n.due || "";
  if (avIn && document.activeElement !== avIn) avIn.value = (n.avatar && n.avatar.startsWith("data:")) ? "(Ảnh tải từ máy)" : (n.avatar || "");
  const avaPrev = $("#sAvaPreview");
  if (avaPrev && personFlag) {
    fillAvatarBox(avaPrev, n, rootFlag ? "文" : initialsOf(n.text), n.color || branchColor(sel));
  }
  document.querySelectorAll("#sStatus button").forEach((b) => b.classList.toggle("on", b.dataset.st === n.status));
  document.querySelectorAll("#sPrio button").forEach((b) => b.classList.toggle("on", b.dataset.pr === (n.priority || "med")));
  document.querySelectorAll("#sColors .sw").forEach((b) => b.classList.toggle("on", b.dataset.c === (n.color || "")));

  const p = taskProgress(sel);
  const owner = ownerOf(sel);
  if (rootFlag) {
    $("#sInfo").innerHTML = `<div><b>Vai trò:</b> Quản lý chung — chỉ triển khai xuống dưới (${allLeads().length} đệ tử), không nhận việc cá nhân.</div><div><b>Tổng tiến độ toàn môn:</b> ${p.d}/${p.t} việc xong · ${p.doing} đang làm (${p.t ? Math.round((p.d / p.t) * 100) : 0}%)</div>`;
  } else if (personFlag) {
    $("#sInfo").innerHTML = `<div><b>Flow phụ trách:</b> ${esc(n.role || "—")}</div><div><b>Tiến độ:</b> ${p.d}/${p.t} việc xong · ${p.doing} đang làm</div>`;
  } else {
    $("#sInfo").innerHTML = `<div><b>Phụ trách:</b> ${esc(owner ? owner.text : "—")}</div><div><b>Đường dẫn:</b> ${esc(pathOf(sel).join(" › "))}</div>`;
  }
}

COLORS.forEach((c) => {
  const b = document.createElement("button");
  b.className = "sw"; b.dataset.c = c;
  b.style.background = c || "linear-gradient(135deg, var(--panel) 45%, #cbd5e1 45%)";
  b.addEventListener("click", () => setField("color", c));
  $("#sColors").appendChild(b);
});
document.querySelectorAll("#sStatus button").forEach((b) => b.addEventListener("click", () => setField("status", b.dataset.st)));
document.querySelectorAll("#sPrio button").forEach((b) => b.addEventListener("click", () => setField("priority", b.dataset.pr)));
$("#sDue").addEventListener("change", (e) => setField("due", e.target.value));

function bindLiveField(elId, field) {
  const el = $(elId);
  let before = null;
  el.addEventListener("focus", () => { before = JSON.stringify(board.nodes); });
  el.addEventListener("input", () => {
    const n = board.nodes[sel]; if (!n) return;
    n[field] = el.value;
    if (field === "text") {
      const ne = nodeEl(sel); if (ne) ne.querySelector(".txt").textContent = el.value || "(trống)";
    }
    save();
  });
  el.addEventListener("blur", () => {
    if (before && before !== JSON.stringify(board.nodes)) {
      undoStack.push(before); redoStack = [];
      if (field === "text" || field === "role") relayout(); else renderMindmap();
      save();
    }
    before = null;
  });
}
bindLiveField("#sText", "text");
bindLiveField("#sRole", "role");
bindLiveField("#sNote", "note");

// Cập nhật link ảnh đại diện từ mạng (dán URL https://...)
$("#sAvatarUrl").addEventListener("change", (e) => {
  const v = (e.target.value || "").trim();
  if (v === "(Ảnh tải từ máy)") return;
  setField("avatar", v);
});

// Chọn ảnh từ máy tính/điện thoại -> tự nén nhẹ 128x128 JPEG lưu bền vững trong bảng
function pickAvatarFromDisk() {
  $("#avaFileIn").click();
}
$("#avaFileIn").addEventListener("change", (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f || !board.nodes[sel]) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const sz = 128;
      const cv = document.createElement("canvas");
      cv.width = sz; cv.height = sz;
      const ctx = cv.getContext("2d");
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      ctx.drawImage(img, sx, sy, side, side, 0, 0, sz, sz);
      const dataUrl = cv.toDataURL("image/jpeg", 0.82);
      setField("avatar", dataUrl);
      toast("✓ Đã cập nhật ảnh đại diện!");
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(f);
});

// Mở Google Images tìm đúng nhân vật Kiếm Lai để copy link ảnh cực nhanh
function searchCharacterAvatar() {
  const n = board.nodes[sel];
  if (!n) return;
  const q = KIEM_LAI_HAN_NAME[n.text] || `剑来 ${n.text} 动漫 头像`;
  window.open("https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(q), "_blank", "noopener");
  toast("Bấm chuột phải vào ảnh ưng ý → 'Sao chép địa chỉ hình ảnh' rồi dán vào ô Link ảnh!");
}

/* ==========================================================
   GÓC NHÌN 2: DASHBOARD TỔNG QUAN ĐỘI NGŨ
   ========================================================== */
function renderDashboard() {
  const leads = allLeads();
  const staff = allStaff();
  const leaves = allLeafTasks();
  const total = leaves.length;
  const done = leaves.filter((n) => n.status === "done").length;
  const doing = leaves.filter((n) => n.status === "doing").length;
  const todo = total - done - doing;
  const late = leaves.filter((n) => n.due && daysDiff(n.due) < 0 && n.status !== "done").length;
  const soon = leaves.filter((n) => n.due && daysDiff(n.due) >= 0 && daysDiff(n.due) <= 7 && n.status !== "done").length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  $("#dashPct").textContent = pct + "%";
  const circ = 2 * Math.PI * 50;
  $("#dashRingProg").style.strokeDashoffset = String(circ * (1 - pct / 100));

  $("#kpiTotal").textContent = total;
  $("#kpiBranches").textContent = `${leads.length} trụ cột · ${staff.length} nhân sự`;
  $("#kpiDoing").textContent = doing;
  $("#kpiDone").textContent = done;
  $("#kpiTodoSub").textContent = `${todo} chưa làm`;
  $("#kpiLate").textContent = late;
  $("#kpiSoonSub").textContent = `${soon} sắp đến hạn (7 ngày)`;

  const pSel = $("#dashQuickParent");
  const prevP = pSel.value;
  pSel.innerHTML = staff.map((e) => {
    const prefix = isLead(e.id) ? "🏛 " : "   ↳ 👤 ";
    return `<option value="${e.id}">${prefix}${esc(e.text)}${e.role ? ` (${esc(e.role)})` : ""}</option>`;
  }).join("");
  if (prevP && board.nodes[prevP]) pSel.value = prevP;

  const bList = $("#dashBranchList");
  bList.innerHTML = leads.map((e) => {
    const p = taskProgress(e.id);
    const bp = p.t ? Math.round((p.d / p.t) * 100) : 0;
    const col = e.color || "#0d9488";
    const memCnt = e.children.filter((c) => isMember(c)).length;
    return `
      <div class="branch-row" onclick="jumpToNode('${e.id}')">
        <div class="branch-top">
          <span style="display:flex; align-items:center; gap:8px;">
            ${avatarHtmlSmall(e, col, 28)}
            <span>${esc(e.text)} <span class="muted" style="font-weight:500; font-size:11.5px;">· ${esc(e.role)} (${memCnt} người)</span></span>
          </span>
          <span class="muted sm-txt">${p.t ? `${p.d}/${p.t} xong (${bp}%)` : "Chưa giao việc"}</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${bp}%; background:${col};"></div></div>
      </div>`;
  }).join("");

  const q = searchQ.trim().toLowerCase();
  const focus = leaves
    .filter((n) => n.status !== "done" && (!q || (n.text || "").toLowerCase().includes(q) || (ownerOf(n.id)?.text || "").toLowerCase().includes(q)))
    .sort((a, b) => {
      const la = (a.due && daysDiff(a.due) < 0) ? 0 : 1;
      const lb = (b.due && daysDiff(b.due) < 0) ? 0 : 1;
      if (la !== lb) return la - lb;
      const da = a.status === "doing" ? 0 : 1;
      const db = b.status === "doing" ? 0 : 1;
      if (da !== db) return da - db;
      return daysDiff(a.due) - daysDiff(b.due);
    })
    .slice(0, 14);

  const fList = $("#dashFocusList");
  if (!focus.length) {
    fList.innerHTML = `<div class="muted sm-txt" style="padding:14px 4px;">${total ? "🎉 Đội ngũ đã hoàn thành hết các đầu việc!" : "Chưa có đầu việc nào — dùng thanh giao việc ở trên hoặc bấm dấu + trên thẻ nhân vật trong Sơ đồ."}</div>`;
  } else {
    fList.innerHTML = focus.map((n) => {
      const d = daysDiff(n.due);
      const isLate = n.due && d < 0;
      const own = ownerOf(n.id);
      const col = branchColor(n.id);
      const dueChip = n.due ? `<span class="chip ${isLate ? "late" : ""}">${isLate ? "⚠ Trễ " + Math.abs(d) + "d" : "📅 " + fmtDue(n.due)}</span>` : "";
      const prChip = n.priority === "high" ? `<span class="chip pr-high">Cao</span>` : "";
      const nextSt = n.status === "todo" ? "doing" : "done";
      const nextLbl = n.status === "todo" ? "▶ Làm" : "✓ Xong";
      return `
        <div class="focus-item ${isLate ? "late" : ""}">
          <div class="focus-main" onclick="jumpToNode('${n.id}')">
            <div class="focus-title">${esc(n.text)}</div>
            <div class="focus-meta">
              ${own ? `<span style="font-weight:700; color:${col};">👤 ${esc(own.text)}</span>` : ""}
              <span class="chip">${STATUS[n.status]}</span>
              ${prChip}${dueChip}
            </div>
          </div>
          <button class="btn sm" onclick="quickSetStatus('${n.id}','${nextSt}')">${nextLbl}</button>
        </div>`;
    }).join("");
  }
}

function quickAddFromDashboard() {
  const inp = $("#dashQuickText");
  const txt = (inp.value || "").trim();
  if (!txt) { inp.focus(); return; }
  const pid = $("#dashQuickParent").value;
  if (!pid || !board.nodes[pid]) return addEmployee(true);
  const prio = $("#dashQuickPrio").value || "med";
  const due = $("#dashQuickDue").value || "";
  snap();
  const p = N(pid);
  const id = uid();
  board.nodes[id] = makeNode(id, txt, p.id, p.x + 220, p.y + p.children.length * 56, { kind: "task", priority: prio, due });
  p.children.push(id);
  p.collapsed = false;
  sel = id;
  inp.value = "";
  $("#dashQuickDue").value = "";
  autoLayout();
  renderAll();
  save();
  toast(`Đã giao việc cho ${p.text}!`);
}
$("#dashQuickText").addEventListener("keydown", (e) => { if (e.key === "Enter") quickAddFromDashboard(); });

function quickSetStatus(id, st) {
  const n = N(id); if (!n || isPerson(id)) return;
  snap(); n.status = st; renderAll(); save();
}

function jumpToNode(id) {
  if (!board.nodes[id]) return;
  let p = N(id).parent ? N(N(id).parent) : null;
  while (p) { p.collapsed = false; p = p.parent ? N(p.parent) : null; }
  sel = id;
  switchView("mindmap");
  requestAnimationFrame(() => {
    const n = N(id), s = sizes[id] || { w: 205, h: 56 }, r = stage.getBoundingClientRect();
    view.x = r.width / 2 - (n.x + s.w / 2) * view.k;
    view.y = r.height / 2 - (n.y + s.h / 2) * view.k;
    applyView();
  });
}

/* ==========================================================
   GÓC NHÌN 3: BẢNG KANBAN THEO NHÂN VẬT
   ========================================================== */
let kbDragId = null;

function renderKanban() {
  const staff = allStaff();
  const bSel = $("#kbBranchFilter");
  const prevB = bSel.value;
  bSel.innerHTML = `<option value="">Tất cả nhân sự (${staff.length})</option>`
    + staff.map((e) => `<option value="${e.id}">${isLead(e.id) ? "🏛 " : "↳ 👤 "}${esc(e.text)}</option>`).join("");
  if (prevB && board.nodes[prevB]) bSel.value = prevB;

  const empFlt = bSel.value;
  const prFlt = $("#kbPrioFilter").value;
  const q = searchQ.trim().toLowerCase();

  const tasks = allLeafTasks().filter((n) => {
    const own = ownerOf(n.id);
    const ld = leadOf(n.id);
    if (empFlt && own?.id !== empFlt && ld?.id !== empFlt) return false;
    if (prFlt && (n.priority || "med") !== prFlt) return false;
    if (q && !(n.text || "").toLowerCase().includes(q) && !(own?.text || "").toLowerCase().includes(q)) return false;
    return true;
  });

  const groups = { todo: [], doing: [], done: [] };
  tasks.forEach((t) => (groups[t.status] || groups.todo).push(t));

  const renderCol = (st, listId, cntId) => {
    $(cntId).textContent = groups[st].length;
    const box = $(listId);
    if (!groups[st].length) {
      box.innerHTML = `<div class="muted sm-txt" style="text-align:center; padding:18px 6px;">Trống</div>`;
      return;
    }
    box.innerHTML = groups[st].map((n) => {
      const own = ownerOf(n.id);
      const col = branchColor(n.id);
      const d = daysDiff(n.due);
      const isLate = n.due && d < 0 && st !== "done";
      const dueHtml = n.due ? `<span class="chip ${isLate ? "late" : ""}">${isLate ? "⚠ " : "📅 "}${fmtDue(n.due)}</span>` : "";
      const prHtml = n.priority === "high" ? `<span class="chip pr-high">Cao</span>` : "";
      const prevSt = st === "done" ? "doing" : (st === "doing" ? "todo" : "");
      const nextSt = st === "todo" ? "doing" : (st === "doing" ? "done" : "");
      return `
        <div class="kb-card" draggable="true" style="border-left-color:${col};"
          ondragstart="kbDragStart(event,'${n.id}')" ondragend="kbDragEnd(event)">
          <div class="kb-card-title" onclick="jumpToNode('${n.id}')" style="cursor:pointer;">${esc(n.text)}</div>
          <div class="kb-card-path" style="color:${col}; font-weight:600;">👤 ${esc(own ? own.text : "Chưa phân công")}</div>
          <div class="kb-card-foot">
            <div class="row">${prHtml}${dueHtml}${n.note ? `<span title="${esc(n.note)}">📝</span>` : ""}</div>
            <div class="row">
              ${prevSt ? `<button class="btn sm" onclick="quickSetStatus('${n.id}','${prevSt}')" title="Lùi trạng thái">←</button>` : ""}
              ${nextSt ? `<button class="btn sm" onclick="quickSetStatus('${n.id}','${nextSt}')" title="Chuyển bước tiếp">→</button>` : ""}
            </div>
          </div>
        </div>`;
    }).join("");
  };

  renderCol("todo", "#kbListTodo", "#kbCntTodo");
  renderCol("doing", "#kbListDoing", "#kbCntDoing");
  renderCol("done", "#kbListDone", "#kbCntDone");
}

function kbDragStart(e, id) { kbDragId = id; e.currentTarget.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; }
function kbDragEnd(e) { e.currentTarget.classList.remove("dragging"); kbDragId = null; }
function kbAllowDrop(e) { e.preventDefault(); e.currentTarget.classList.add("drag-over"); }
function kbDragLeave(e) { e.currentTarget.classList.remove("drag-over"); }
function kbDrop(e, newSt) {
  e.preventDefault();
  e.currentTarget.classList.remove("drag-over");
  if (!kbDragId || !board.nodes[kbDragId]) return;
  quickSetStatus(kbDragId, newSt);
}
function kbQuickAdd(st) {
  const staff = allStaff();
  if (!staff.length) return addEmployee(true);
  const pid = $("#kbBranchFilter").value || staff[0].id;
  const emp = N(pid);
  const txt = prompt(`Giao đầu việc mới cho "${emp.text}":`);
  if (!txt || !txt.trim()) return;
  snap();
  const id = uid();
  board.nodes[id] = makeNode(id, txt.trim(), emp.id, emp.x + 220, emp.y + emp.children.length * 56, { kind: "task", status: st });
  emp.children.push(id);
  emp.collapsed = false;
  sel = id;
  autoLayout();
  renderAll();
  save();
}

/* ---------- Chuột, Zoom & Phím tắt ---------- */
stage.addEventListener("mousedown", (e) => {
  if (e.button !== 0 && e.button !== 1) return;
  if (e.target.closest('[contenteditable="true"]')) return;
  const ne = e.target.closest(".node");
  if (ne && e.button === 0) {
    const id = ne.dataset.id;
    select(id);
    const ids = [id].concat(descendants(id));
    const orig = {};
    ids.forEach((i) => { orig[i] = { x: N(i).x, y: N(i).y }; });
    drag = { type: "node", id, ids, orig, sx: e.clientX, sy: e.clientY, moved: false };
  } else {
    drag = { type: "pan", sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y };
    stage.classList.add("panning");
  }
  e.preventDefault();
});
window.addEventListener("mousemove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
  if (drag.type === "pan") { hasPositionedView = true; view.x = drag.vx + dx; view.y = drag.vy + dy; applyView(); return; }
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  if (!drag.moved) { drag.moved = true; drag.before = JSON.stringify(board.nodes); }
  drag.ids.forEach((i) => { N(i).x = drag.orig[i].x + dx / view.k; N(i).y = drag.orig[i].y + dy / view.k; });
  updatePositions();
});
window.addEventListener("mouseup", () => {
  if (!drag) return;
  if (drag.type === "node" && drag.moved) { undoStack.push(drag.before); redoStack = []; updateUndoBtns(); }
  stage.classList.remove("panning");
  drag = null;
  save();
});
stage.addEventListener("dblclick", (e) => {
  const ne = e.target.closest(".node");
  if (ne) startEdit(ne.dataset.id, false);
});
stage.addEventListener("wheel", (e) => {
  e.preventDefault();
  const r = stage.getBoundingClientRect();
  zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
}, { passive: false });

function zoomAt(f, mx, my) {
  const nk = Math.min(2.5, Math.max(0.2, view.k * f));
  const wx = (mx - view.x) / view.k, wy = (my - view.y) / view.k;
  view.k = nk; view.x = mx - wx * nk; view.y = my - wy * nk;
  hasPositionedView = true;
  applyView(); save();
}
function zoomBy(f) { const r = stage.getBoundingClientRect(); zoomAt(f, r.width / 2, r.height / 2); }
function fitView() {
  const vis = visibleIds();
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  vis.forEach((id) => {
    const n = N(id), s = sizes[id] || { w: 205, h: 56 };
    x1 = Math.min(x1, n.x); y1 = Math.min(y1, n.y); x2 = Math.max(x2, n.x + s.w); y2 = Math.max(y2, n.y + s.h);
  });
  const r = stage.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const bw = Math.max(1, x2 - x1), bh = Math.max(1, y2 - y1);
  view.k = Math.min(1.05, Math.max(0.25, Math.min((r.width - 80) / bw, (r.height - 90) / bh)));
  view.x = r.width / 2 - (x1 + bw / 2) * view.k;
  view.y = r.height / 2 - (y1 + bh / 2) * view.k;
  hasPositionedView = true;
  applyView(); save();
}

$("#globalSearch").addEventListener("input", (e) => { searchQ = e.target.value; renderAll(); });

window.addEventListener("keydown", (e) => {
  if (editingId) return;
  const tag = (e.target.tagName || "").toLowerCase();
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === "f") { e.preventDefault(); $("#globalSearch").focus(); return; }
  if (tag === "input" || tag === "textarea" || tag === "select") {
    if (e.key === "Escape") e.target.blur();
    return;
  }
  if (ctrl && e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; }
  if (ctrl && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) { e.preventDefault(); redo(); return; }
  if (ctrl && e.key.toLowerCase() === "s") { e.preventDefault(); save(); return; }
  if (currentView !== "mindmap" || ctrl) return;
  const n = board.nodes[sel]; if (!n) return;
  switch (e.key) {
    case "Tab": e.preventDefault(); addChild(sel); break;
    case "Enter": e.preventDefault(); addSibling(sel); break;
    case "Delete": case "Backspace": e.preventDefault(); delNode(sel); break;
    case " ": e.preventDefault(); cycleStatus(sel); break;
    case "F2": e.preventDefault(); startEdit(sel, false); break;
    case "ArrowLeft": e.preventDefault(); if (n.parent) select(n.parent); break;
    case "ArrowRight": e.preventDefault(); if (n.children.length && !n.collapsed) select(n.children[0]); break;
    case "ArrowUp": case "ArrowDown": {
      e.preventDefault();
      if (!n.parent) break;
      const sib = N(n.parent).children;
      const j = sib.indexOf(sel) + (e.key === "ArrowUp" ? -1 : 1);
      if (sib[j]) select(sib[j]);
      break;
    }
  }
});

/* ---------- Chia sẻ qua URL (#share=...) ---------- */
function encodeSharePayload(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeSharePayload(b64) {
  let s = b64.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function shareBoardLink() {
  const name = sharedPreview ? sharedPreview.name : curBoard().name;
  const enc = encodeSharePayload({ name, data: { root: board.root, layoutDir: board.layoutDir, nodes: board.nodes } });
  const url = `${location.origin}${location.pathname}#share=${enc}`;
  if (url.length > 16000) {
    toast("Sơ đồ khá lớn — hãy dùng nút ⇅ Dữ liệu → Xuất file .json để gửi.");
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
    toast("✓ Đã copy Link chia sẻ sơ đồ đội ngũ!");
  } catch (_) {
    prompt("Copy đường link chia sẻ bên dưới:", url);
  }
}
function importSharedIntoLocal() {
  if (!sharedPreview) return;
  const b = { id: uid(), name: sharedPreview.name, data: JSON.parse(JSON.stringify(sharedPreview.data)) };
  store.boards.push(b);
  history.replaceState(null, "", location.pathname);
  switchBoard(b.id, currentView);
  toast(`Đã lưu sơ đồ "${b.name}" vào máy!`);
}
function exitSharedPreview() {
  history.replaceState(null, "", location.pathname);
  switchBoard(store.current, currentView);
}

/* ---------- Xuất / Nhập dữ liệu ---------- */
function openDataModal() { $("#dataModal").classList.add("open"); }
function closeDataModal() { $("#dataModal").classList.remove("open"); }
function downloadFile(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function safeName(s) {
  return (s || "WorkPulse").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "") || "WorkPulse";
}
function exportCurrentJson() {
  const name = sharedPreview ? sharedPreview.name : curBoard().name;
  downloadFile(`${safeName(name)}.json`, JSON.stringify({ name, data: board }, null, 2), "application/json");
  closeDataModal();
}
function exportAllJson() {
  downloadFile("WorkPulse_KiemLai_Backup.json", JSON.stringify(store, null, 2), "application/json");
  closeDataModal();
}
function exportMarkdown() {
  const lines = [];
  (function walk(id, depth) {
    const n = N(id);
    if (isRoot(id)) lines.push(`# 👑 ${n.text}`);
    else if (isLead(id)) lines.push(`\n## 🏛 ${n.text} (${n.role})`);
    else if (isMember(id)) lines.push(`### 👤 ${n.text} — ${n.role}`);
    else {
      const box = n.status === "done" ? "[x]" : "[ ]";
      const extra = [
        n.status === "doing" ? "Đang làm" : "",
        n.priority === "high" ? "Ưu tiên Cao" : "",
        n.due ? "hạn " + fmtDue(n.due) : "",
      ].filter(Boolean).join(", ");
      lines.push(`${"  ".repeat(Math.max(0, depth - 3))}- ${box} ${n.text}${extra ? ` _(${extra})_` : ""}`);
    }
    if (n.note) lines.push(`> ${n.note.replace(/\n/g, " ")}`);
    n.children.forEach((c) => walk(c, depth + 1));
  })(board.root, 0);
  const name = sharedPreview ? sharedPreview.name : curBoard().name;
  downloadFile(`${safeName(name)}.md`, lines.join("\n"), "text/markdown");
  closeDataModal();
}
function triggerImportJson() { closeDataModal(); $("#fileIn").click(); }
$("#fileIn").addEventListener("change", async (e) => {
  const f = e.target.files[0]; e.target.value = "";
  if (!f) return;
  try {
    const obj = JSON.parse(await f.text());
    const added = [];
    const addOne = (name, data) => {
      if (!data || !data.root || !data.nodes || !data.nodes[data.root]) return;
      const b = { id: uid(), name: name || "Bảng nhập", data: normalizeBoard(data) };
      store.boards.push(b); added.push(b);
    };
    if (Array.isArray(obj.boards)) obj.boards.forEach((b) => addOne(b.name, b.data));
    else if (obj.data) addOne(obj.name, obj.data);
    else addOne(f.name.replace(/\.json$/i, ""), obj);
    if (!added.length) { toast("File JSON không đúng định dạng."); return; }
    switchBoard(added[0].id, currentView);
    toast(`✓ Đã nhập ${added.length} sơ đồ.`);
  } catch (err) { toast("Lỗi đọc file: " + err.message); }
});

/* ---------- Theme & Toast ---------- */
function toggleTheme() {
  document.body.classList.toggle("dark");
  store.theme = document.body.classList.contains("dark") ? "dark" : "light";
  renderAll(); save();
}
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.style.display = "block";
  clearTimeout(t._t); t._t = setTimeout(() => (t.style.display = "none"), 2600);
}
window.addEventListener("resize", () => { if (currentView === "mindmap") applyView(); });

load();
