async function getUsers() {
  let users = await window.api.getUsers();

  if (!users || users.length === 0) {
    const admin = {
      id: "1",
      username: "admin",
      password: "admin",
      role: "admin",
      name: "Administrator"
    };

    await window.api.saveUser(admin);
    users = [admin];
  }

  return users;
}

async function saveUsers(users) {
  for (const user of users) {
    await window.api.saveUser(user);
  }
}

function getCurrentUser() {
  const raw = localStorage.getItem("ohtech_current_user");
  return raw ? JSON.parse(raw) : null;
}

function isLoggedIn() {
  return localStorage.getItem("ohtech_logged_in") === "yes";
}

async function renderLogin() {
  const app = document.getElementById("app");

  app.innerHTML = `
    <div class="card" style="max-width:420px;margin:80px auto;">
      <div class="card-header">
        <div class="card-title">🔐 تسجيل الدخول</div>
      </div>

      <div class="form-group">
        <label>اسم المستخدم</label>
        <input id="login-username" value="admin">
      </div>

      <br>

      <div class="form-group">
        <label>كلمة المرور</label>
        <input id="login-password" type="password" value="admin">
      </div>

      <br>

      <button class="btn btn-primary" style="width:100%" onclick="submitLogin()">
        دخول
      </button>

      <p style="color:#777;margin-top:15px;text-align:center;">
        الافتراضي: admin / admin
      </p>
    </div>
  `;
}

async function submitLogin() {
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value.trim();

  const users = await getUsers();

  const user = users.find(u => {
    return u.username === username && u.password === password;
  });

  if (!user) {
    alert("اسم المستخدم أو كلمة المرور غير صحيحة");
    return;
  }

  localStorage.setItem("ohtech_logged_in", "yes");
  localStorage.setItem("ohtech_current_user", JSON.stringify(user));

  if (typeof refreshMenuByRole === "function") {
    refreshMenuByRole();
  }

  showPage("dashboard");
}

function logout() {
  localStorage.removeItem("ohtech_logged_in");
  localStorage.removeItem("ohtech_current_user");
  renderLogin();
}

function lockApp() {
  localStorage.removeItem("ohtech_logged_in");
  renderLogin();
}

function requireAdmin() {
  const user = getCurrentUser();

  if (!user || user.role !== "admin") {
    alert("هذه الصفحة خاصة بالمدير فقط");
    return false;
  }

  return true;
}

async function renderUsers() {
  if (!requireAdmin()) {
    showPage("dashboard");
    return;
  }

  const app = document.getElementById("app");
  const users = await getUsers();

  app.innerHTML = `
    <div class="page-header">
      <h1>👥 المستخدمون</h1>
      <p>إدارة حسابات الدخول والصلاحيات</p>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">قائمة المستخدمين</div>
        <button class="btn btn-primary" onclick="openUserForm()">+ مستخدم جديد</button>
      </div>

      <div id="users-table"></div>
    </div>
  `;

  renderUsersTable(users);
}

function renderUsersTable(users) {
  const el = document.getElementById("users-table");

  el.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>الاسم</th>
          <th>اسم المستخدم</th>
          <th>الدور</th>
          <th>إجراءات</th>
        </tr>
      </thead>

      <tbody>
        ${
          users.map(user => `
            <tr>
              <td>${safeHtml(user.name || "")}</td>
              <td>${safeHtml(user.username || "")}</td>
              <td>${safeHtml(user.role || "")}</td>
              <td>
                <button class="btn btn-sm btn-outline" onclick="openUserForm('${user.id}')">
                  تعديل
                </button>

                ${
                  user.username !== "admin"
                    ? `<button class="btn btn-sm btn-danger" onclick="removeUser('${user.id}')">حذف</button>`
                    : ""
                }
              </td>
            </tr>
          `).join("")
        }
      </tbody>
    </table>
  `;
}

async function openUserForm(id) {
  const users = await getUsers();
  const user = users.find(u => String(u.id) === String(id));

  openModalHtml("modal-user", `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">${id ? "تعديل مستخدم" : "مستخدم جديد"}</span>
        <button class="modal-close" onclick="closeModal('modal-user')">×</button>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label>الاسم</label>
          <input id="user-name">
        </div>

        <div class="form-group">
          <label>اسم المستخدم</label>
          <input id="user-username">
        </div>

        <div class="form-group">
          <label>كلمة المرور</label>
          <input id="user-password" type="password">
        </div>

        <div class="form-group">
          <label>الدور</label>
          <select id="user-role">
            <option value="admin">Admin</option>
            <option value="accountant">Accountant</option>
            <option value="employee">Employee</option>
            <option value="viewer">Viewer</option>
          </select>
        </div>
      </div>

      <input id="user-id" type="hidden">

      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal('modal-user')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitUserForm()">حفظ</button>
      </div>
    </div>
  `);

  document.getElementById("user-id").value = id || "";
  document.getElementById("user-name").value = user ? user.name || "" : "";
  document.getElementById("user-username").value = user ? user.username || "" : "";
  document.getElementById("user-password").value = user ? user.password || "" : "";
  document.getElementById("user-role").value = user ? user.role || "viewer" : "viewer";

  openModal("modal-user");
}

async function submitUserForm() {
  const id = document.getElementById("user-id").value;
  const users = await getUsers();

  const user = {
    id: id || Date.now().toString(),
    name: document.getElementById("user-name").value.trim(),
    username: document.getElementById("user-username").value.trim(),
    password: document.getElementById("user-password").value.trim(),
    role: document.getElementById("user-role").value
  };

  if (!user.name || !user.username || !user.password) {
    alert("أكمل جميع البيانات");
    return;
  }

  const duplicate = users.find(u => {
    return u.username === user.username && String(u.id) !== String(user.id);
  });

  if (duplicate) {
    alert("اسم المستخدم موجود من قبل");
    return;
  }

  await window.api.saveUser(user);

  closeModal("modal-user");
  renderUsers();
}

async function removeUser(id) {
  if (!confirm("حذف هذا المستخدم؟")) return;

  await window.api.deleteUser(id);
  renderUsers();
}

const ROLE_PAGES = {
  admin: "all",

  accountant: [
    "dashboard",
    "reports",
    "profitloss",
    "customers",
    "invoices",
    "quotes",
    "pos",
    "purchases",
    "supplierdebts",
    "supplierorders",
    "customerorders",
    "deliverynotes",
    "cash",
    "bank",
    "checks",
    "vouchers",
    "csvexport",
    "backup",
    "search",
    "settings"
  ],

  employee: [
    "dashboard",
    "projects",
    "workorders",
    "attendance",
    "tools",
    "documents",
    "services",
    "search",
    "change-password"
  ],

  viewer: [
    "dashboard",
    "reports",
    "search",
    "about",
    "change-password"
  ]
};

function canAccessPage(pageName) {
  const user = getCurrentUser();

  if (!user) return false;

  if (user.role === "admin") return true;

  const allowed = ROLE_PAGES[user.role] || [];

  return allowed.includes(pageName);
}

function refreshMenuByRole() {
  if (typeof canAccessPage !== "function") return;

  document.querySelectorAll(".nav-item[data-page]").forEach(btn => {
    const page = btn.getAttribute("data-page");

    btn.style.display = canAccessPage(page) ? "block" : "none";
  });
}

async function renderChangePassword() {
  const user = getCurrentUser();

  if (!user) {
    renderLogin();
    return;
  }

  const app = document.getElementById("app");

  app.innerHTML = `
    <div class="page-header">
      <h1>🔑 تغيير كلمة المرور</h1>
      <p>تغيير كلمة مرور المستخدم الحالي</p>
    </div>

    <div class="card" style="max-width:500px;">
      <div class="form-group">
        <label>كلمة المرور الحالية</label>
        <input id="old-password" type="password">
      </div>

      <br>

      <div class="form-group">
        <label>كلمة المرور الجديدة</label>
        <input id="new-password" type="password">
      </div>

      <br>

      <div class="form-group">
        <label>تأكيد كلمة المرور الجديدة</label>
        <input id="confirm-password" type="password">
      </div>

      <br>

      <button class="btn btn-primary" onclick="submitChangePassword()">
        حفظ كلمة المرور
      </button>
    </div>
  `;
}

async function submitChangePassword() {
  const currentUser = getCurrentUser();
  const users = await getUsers();

  const oldPassword = document.getElementById("old-password").value.trim();
  const newPassword = document.getElementById("new-password").value.trim();
  const confirmPassword = document.getElementById("confirm-password").value.trim();

  if (!currentUser) {
    renderLogin();
    return;
  }

  if (oldPassword !== currentUser.password) {
    alert("كلمة المرور الحالية غير صحيحة");
    return;
  }

  if (!newPassword || newPassword.length < 4) {
    alert("كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل");
    return;
  }

  if (newPassword !== confirmPassword) {
    alert("تأكيد كلمة المرور غير مطابق");
    return;
  }

  const index = users.findIndex(u => String(u.id) === String(currentUser.id));

  if (index < 0) {
    alert("المستخدم غير موجود");
    return;
  }

  users[index].password = newPassword;

  await window.api.saveUser(users[index]);

  localStorage.setItem("ohtech_current_user", JSON.stringify(users[index]));

  alert("تم تغيير كلمة المرور بنجاح");
  showPage("dashboard");
}

window.getUsers = getUsers;
window.renderLogin = renderLogin;
window.submitLogin = submitLogin;
window.logout = logout;
window.lockApp = lockApp;
window.isLoggedIn = isLoggedIn;
window.canAccessPage = canAccessPage;
window.refreshMenuByRole = refreshMenuByRole;
window.renderUsers = renderUsers;
window.renderChangePassword = renderChangePassword;
window.submitChangePassword = submitChangePassword;