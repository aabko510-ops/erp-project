async function getCustomers() {
  return await window.api.getCustomers();
}

async function saveCustomer(customer) {
  return await window.api.saveCustomer(customer);
}

async function deleteCustomer(id) {
  return await window.api.deleteCustomer(id);
}
async function renderCustomers() {
  const el = document.getElementById('customers-table');
  if (!el) return;

  const customers = await getCustomers();
  AppState.data.customers = customers;

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;gap:10px;margin-bottom:12px;">
      <input id="customer-search" placeholder="🔍 بحث عن عميل..." oninput="renderCustomersList()" style="flex:1;padding:9px;border:1px solid var(--border);border-radius:6px;">
      <button class="btn btn-primary" onclick="openCustomerForm()">+ إضافة عميل</button>
    </div>

    <div id="customers-list"></div>
  `;

  renderCustomersList();
}

function renderCustomersList() {
  const q = (document.getElementById('customer-search')?.value || '').toLowerCase();
  const customers = AppState.data.customers.filter(c =>
    (c.name || '').toLowerCase().includes(q) ||
    (c.phone || '').toLowerCase().includes(q)
  );

  document.getElementById('customers-list').innerHTML = `
    <table>
      <thead>
        <tr>
          <th>الاسم</th>
          <th>الهاتف</th>
          <th>البريد</th>
          <th>العنوان</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${customers.length ? customers.map(c => `
          <tr>
            <td>${safeHtml(c.name || '')}</td>
            <td>${safeHtml(c.phone || '')}</td>
            <td>${safeHtml(c.email || '')}</td>
            <td>${safeHtml(c.address || '')}</td>
            <td>
              <button onclick="openCustomerForm('${c.id}')">تعديل</button>
              <button onclick="removeCustomer('${c.id}')">حذف</button>
            </td>
          </tr>
        `).join('') : `
          <tr><td colspan="5" style="text-align:center;color:#777;">لا يوجد عملاء</td></tr>
        `}
      </tbody>
    </table>
  `;
}

function openCustomerForm(id) {
  document.getElementById('customer-id').value = '';
  document.getElementById('customer-name').value = '';
  document.getElementById('customer-phone').value = '';
  document.getElementById('customer-email').value = '';
  document.getElementById('customer-address').value = '';

  document.getElementById('customer-modal-title').textContent = 'عميل جديد';

  if (id) {
    const customer = AppState.data.customers.find(c => String(c.id) === String(id));
    if (!customer) return;

    document.getElementById('customer-id').value = customer.id;
    document.getElementById('customer-name').value = customer.name || '';
    document.getElementById('customer-phone').value = customer.phone || '';
    document.getElementById('customer-email').value = customer.email || '';
    document.getElementById('customer-address').value = customer.address || '';

    document.getElementById('customer-modal-title').textContent = 'تعديل عميل';
  }

  openModal('modal-customer');
}

async function submitCustomerForm() {
  const id = document.getElementById('customer-id').value;

  const customer = {
    id: id || Date.now(),
    name: document.getElementById('customer-name').value.trim(),
    phone: document.getElementById('customer-phone').value.trim(),
    email: document.getElementById('customer-email').value.trim(),
    address: document.getElementById('customer-address').value.trim()
  };

  if (!customer.name) {
    alert('اكتب اسم العميل');
    return;
  }

  await saveCustomer(customer);
  closeModal('modal-customer');
  renderCustomers();
}

async function removeCustomer(id) {
  if (!confirm('حذف هذا العميل؟')) return;
  await deleteCustomer(id);
  renderCustomers();
}