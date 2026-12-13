/* =============================================
   ============== ADVANCED STOCK MODULE ========
   ============================================= */

// الدالة الرئيسية لرندرة واجهة إدارة المخزون المتقدمة
async function renderStock() {
  const app = document.getElementById("app");

  // 1) جلب البيانات كاملة من الـ Backend عبر قنوات preload.js الصريحة وتحديث الـ AppState
  AppState.data.products = await window.api.getProducts?.() || [];
  AppState.data.categories = await window.api.getCategories?.() || []; // في حال وجود موديول للفئات
  AppState.data.movements = await window.api.getMovements?.() || [];

  // 2) بناء الهيكل البصري للوحة المخزون
  app.innerHTML = `
    <div class="page-header" style="display: flex; justify-content: space-between; align-items: center;">
      <div>
        <h1>📦 إدارة المخزون المتقدم والسلع</h1>
        <p>متابعة الكوابل (بالمتر)، الكاميرات، السنترالات، وحد الطلب الأدنى لورشات OH TECH</p>
      </div>
      <div style="display: flex; gap: 10px;">
        <button class="btn btn-warning" onclick="openStockAdjustmentModal()">🔄 حركات / جرد يدوي</button>
        <button class="btn btn-primary" onclick="openProductForm()">➕ إضافة منتج جديد</button>
      </div>
    </div>

    <div id="stock-stats-panel"></div>

    <div class="card">
      <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
        <div class="card-title">📋 الكشف العام للمواد والقطع المتوفرة</div>
        <div>
          <select id="stock-filter-category" class="form-control" style="width: 200px; display: inline-block;" onchange="filterStockTable()">
            <option value="all">-- كل الفئات والأنواع --</option>
            <option value="Cables">كوابل (ألياف، شبكات، طاقة)</option>
            <option value="Cameras">كاميرات مراقبة (IP, Analog)</option>
            <option value="Networking">أجهزة شبكات وسنترالات PBX</option>
            <option value="Accessories">ملحقات وأدوات تثبيت</option>
          </select>
        </div>
      </div>
      <div style="padding: 15px;">
        <table>
          <thead>
            <tr>
              <th>الرمز / المرجع</th>
              <th>اسم المنتج / المادة</th>
              <th>الفئة</th>
              <th>الكمية الحالية</th>
              <th>وحدة القياس</th>
              <th>سعر الشراء المتوسط</th>
              <th>سعر البيع المقترح</th>
              <th>حالة الطلب الأدنى</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody id="stock-table-body">
            ${renderStockTableRows(AppState.data.products)}
          </tbody>
        </table>
      </div>
    </div>
  `;

  renderStockStats();
}

/* =============================================
   ============= دالات الرندرة الفرعية ============
   ============================================= */

// 1) حساب قيمة المخزن التلقائية وتنبيهات النقص وحالات العجز
function renderStockStats() {
  const products = AppState.data.products || [];
  
  // حساب القيمة الإجمالية للمخزن بناءً على (الكمية المتوفرة × سعر الشراء)
  const totalStockValue = products.reduce((sum, p) => sum + (Number(p.quantity || 0) * Number(p.purchasePrice || p.cost || 0)), 0);
  
  // تصفية المنتجات التي وصلت أو نزلت عن حد الطلب الأدنى المحدد لها
  const lowStockProducts = products.filter(p => Number(p.quantity || 0) <= Number(p.minStock || 5));

  document.getElementById("stock-stats-panel").innerHTML = `
    <div class="stats-row" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 15px; margin-bottom: 25px;">
      <div class="stat-card" style="border-right: 4px solid #16a34a; background: #f0fdf4;">
        <div class="stat-value" style="color: #16a34a;">${fmt(totalStockValue)} دج</div>
        <div class="stat-label">💰 القيمة المادية الإجمالية للمخزون الحالي</div>
      </div>
      
      <div class="stat-card" style="border-right: 4px solid #4f46e5;">
        <div class="stat-value">${products.length}</div>
        <div class="stat-label">📦 إجمالي الأصناف والمنتجات المسجلة</div>
      </div>

      <div class="stat-card ${lowStockProducts.length > 0 ? 'danger' : ''}" style="border-right: 4px solid #dc2626; ${lowStockProducts.length > 0 ? 'background: #fef2f2;' : ''}">
        <div class="stat-value" style="color: #dc2626;">${lowStockProducts.length}</div>
        <div class="stat-label">⚠️ أصناف تحت حد الطلب الأدنى (خطر النفاذ)</div>
      </div>
    </div>
  `;
}

// 2) توليد أسطر الجدول مع معالجة ذكية للألوان والوحدات واستخدام فئة table-actions الخاصة بك
function renderStockTableRows(productsList) {
  if (!productsList || productsList.length === 0) {
    return `<tr><td colspan="9" style="text-align:center; color:#94a3b8; padding:20px;">المخزن فارغ أو لا توجد منتجات تطابق البحث.</td></tr>`;
  }

  return productsList.map(p => {
    const qty = Number(p.quantity || 0);
    const minStock = Number(p.minStock || 5);
    const isLow = qty <= minStock;

    // شارة التنبيه التلقائي لحد الطلب الأدنى
    const alertBadge = isLow 
      ? `<span class="badge badge-danger" style="font-weight:bold;">⚠️ مطلوب شراء عاجل</span>` 
      : `<span class="badge badge-success">آمن / متوفر</span>`;

    return `
      <tr style="${isLow ? 'background-color: #fff1f2;' : ''}">
        <td><code>${safeHtml(p.code || p.id.substring(0,6).toUpperCase())}</code></td>
        <td>
          <strong>${safeHtml(p.name)}</strong>
          ${p.brand ? `<br><small style="color:#64748b;">الماركة: ${safeHtml(p.brand)}</small>` : ''}
        </td>
        <td><span class="badge" style="background:#e0f2fe; color:#0369a1;">${safeHtml(p.category || "عام")}</span></td>
        <td style="font-weight: bold; color: ${isLow ? '#dc2626' : '#1e293b'}; font-size: 15px;">${qty}</td>
        <td><small style="color: #64748b; font-weight:bold;">${safeHtml(p.unit || "قطعة")}</small></td>
        <td>${fmt(p.purchasePrice || p.cost || 0)} دج</td>
        <td style="font-weight: bold; color: #4f46e5;">${fmt(p.price || 0)} دج</td>
        <td>${alertBadge}</td>
        <td>
          <div class="table-actions">
            <button class="btn btn-sm btn-info" onclick="viewProductHistory('${p.id}')" title="سجل حركات السلعة">👁️ الحركات</button>
            <button class="btn btn-sm btn-warning" onclick="openProductForm('${p.id}')" title="تعديل">✏️</button>
            <button class="btn btn-sm btn-danger" onclick="deleteProductRecord('${p.id}')" title="حذف">🗑</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

/* =============================================
   ============== العمليات والإجراءات =============
   ============================================= */

// فتح نافذة منبثقة لإنشاء أو تعديل منتج
function openProductForm(id = null) {
  openModalHtml("modal-product", `
    <div class="modal" style="max-width: 700px; width:90%;">
      <div class="modal-header">
        <span class="modal-title" id="product-modal-title">📦 إضافة مادة / سلعة جديدة للمخزن</span>
        <button class="modal-close" onclick="closeModal('modal-product')">×</button>
      </div>

      <div class="form-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; padding: 20px;">
        <div>
          <label class="form-label">كود السلعة / الباركود:</label>
          <input type="text" id="prod-code" class="form-control" placeholder="مثال: CAB-CAT6-305">
        </div>
        <div>
          <label class="form-label">اسم المنتج بالكامل ومواصفاته:</label>
          <input type="text" id="prod-name" class="form-control" placeholder="مثال: سلك شبكة Dahua Cat6 UTP" required>
        </div>
        <div>
          <label class="form-label">فئة وتصنيف السلعة:</label>
          <select id="prod-category" class="form-control">
            <option value="Cables">كوابل (ألياف، شبكات، طاقة)</option>
            <option value="Cameras">كاميرات مراقبة (IP, Analog)</option>
            <option value="Networking">أجهزة شبكات وسنترالات PBX</option>
            <option value="Accessories">ملحقات وأدوات تثبيت</option>
          </select>
        </div>
        <div>
          <label class="form-label">علامة السلعة / المصنع (Brand):</label>
          <input type="text" id="prod-brand" class="form-control" placeholder="مثال: Dahua, Schneider, NEC">
        </div>
        <div>
          <label class="form-label">وحدة القياس والاستهلاك:</label>
          <select id="prod-unit" class="form-control">
            <option value="قطعة">قطعة (Pcs)</option>
            <option value="متر">متر (Meter)</option>
            <option value="علبة / بكرة">علبة / بكرة (Box/Coil)</option>
          </select>
        </div>
        <div>
          <label class="form-label">حد الطلب الأدنى للتنبيه البصري:</label>
          <input type="number" id="prod-min-stock" class="form-control" value="5">
        </div>
        <div>
          <label class="form-label">سعر الشراء المتوسط (دج):</label>
          <input type="number" id="prod-purchase" class="form-control" value="0">
        </div>
        <div>
          <label class="form-label">سعر البيع أو التركيب المقترح (دج):</label>
          <input type="number" id="prod-price" class="form-control" value="0">
        </div>
        <div style="grid-column: span 2;" id="initial-qty-container">
          <label class="form-label">الكمية الافتتاحية الحالية بالمخزن:</label>
          <input type="number" id="prod-qty" class="form-control" value="0">
        </div>
      </div>

      <input type="hidden" id="prod-id">

      <div class="modal-footer" style="padding: 15px; background: #f8fafc; border-top: 1px solid #e2e8f0; text-align: left;">
        <button class="btn btn-outline" onclick="closeModal('modal-product')">إلغاء</button>
        <button class="btn btn-primary" onclick="submitProductForm()">💾 حفظ السلعة بالمخزن</button>
      </div>
    </div>
  `);

  // تهيئة المدخلات
  document.getElementById("prod-id").value = "";
  document.getElementById("prod-code").value = "ART-" + Date.now().toString().substring(9);
  document.getElementById("prod-name").value = "";
  document.getElementById("prod-brand").value = "";
  document.getElementById("prod-min-stock").value = 5;
  document.getElementById("prod-purchase").value = 0;
  document.getElementById("prod-price").value = 0;
  document.getElementById("prod-qty").value = 0;
  document.getElementById("initial-qty-container").style.display = "block";

  // في حال تعديل صنف موجود
  if (id) {
    const p = AppState.data.products.find(x => String(x.id) === String(id));
    if (p) {
      document.getElementById("prod-id").value = p.id;
      document.getElementById("prod-code").value = p.code || "";
      document.getElementById("prod-name").value = p.name || "";
      document.getElementById("prod-category").value = p.category || "Cables";
      document.getElementById("prod-brand").value = p.brand || "";
      document.getElementById("prod-unit").value = p.unit || "قطعة";
      document.getElementById("prod-min-stock").value = p.minStock || 5;
      document.getElementById("prod-purchase").value = p.purchasePrice || p.cost || 0;
      document.getElementById("prod-price").value = p.price || 0;
      document.getElementById("prod-qty").value = p.quantity || 0;
      
      // إخفاء حقل تعديل الكمية المباشر لمنع التلاعب الحسابي بدون مستند تصحيحي رسمي
      document.getElementById("initial-qty-container").style.display = "none";
      document.getElementById("product-modal-title").textContent = "✏️ تعديل كارت صنف منتج";
    }
  }

  openModal("modal-product");
}

// معالجة وحفظ المنتج في قاعدة البيانات عبر قناة preload.js المباشرة والجديدة
async function submitProductForm() {
  const id = document.getElementById("prod-id").value;
  const name = document.getElementById("prod-name").value.trim();

  if (!name) {
    alert("يرجى إدخال اسم المادة أو السلعة بشكل واضح.");
    return;
  }

  const productData = {
    id: id || Date.now().toString(),
    code: document.getElementById("prod-code").value.trim(),
    name: name,
    category: document.getElementById("prod-category").value,
    brand: document.getElementById("prod-brand").value.trim(),
    unit: document.getElementById("prod-unit").value,
    minStock: Number(document.getElementById("prod-min-stock").value || 0),
    purchasePrice: Number(document.getElementById("prod-purchase").value || 0),
    price: Number(document.getElementById("prod-price").value || 0),
    quantity: Number(document.getElementById("prod-qty").value || 0)
  };

  // استدعاء دالة الجسر المحدثة والصريحة
  await window.api.saveProduct?.(productData);
  closeModal("modal-product");
  renderStock();
}

// فتح نافذة التصحيح والتسويات وحركات الإدخال والإخراج اليدوي (الجرد)
function openStockAdjustmentModal() {
  openModalHtml("modal-stock-adjustment", `
    <div class="modal" style="max-width: 500px;">
      <div class="modal-header">
        <span class="modal-title">🔄 حركة جرد / تسوية يدوية للمخزن</span>
        <button class="modal-close" onclick="closeModal('modal-stock-adjustment')">×</button>
      </div>
      <div style="padding:20px;">
        <div class="form-group" style="margin-bottom:15px;">
          <label>اختر المنتج / المادة المستهدفة:</label>
          <select id="adj-product-id" class="form-control">
            ${AppState.data.products.map(p => `<option value="${p.id}">${safeHtml(p.name)} [الحالي: ${p.quantity} ${p.unit}]</option>`).join("")}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:15px;">
          <label>نوع المعاملة الجردية:</label>
          <select id="adj-type" class="form-control">
            <option value="in">📥 حركة إدخال يدوي (+)</option>
            <option value="out">📤 حركة إخراج / استهلاك ورشة (-)</option>
          </select>
        </div>
        <div class="form-group" style="margin-bottom:15px;">
          <label>الكمية المستهدفة بالحركة:</label>
          <input type="number" id="adj-qty" class="form-control" value="1" min="1">
        </div>
        <div class="form-group">
          <label>السبب أو المبرر الإداري للعملية:</label>
          <input type="text" id="adj-reason" class="form-control" placeholder="مثال: تسوية جرد دوري، تالف ورشة، فائض تركيب">
        </div>
      </div>
      <div class="modal-footer" style="padding:15px; background:#f8fafc;">
        <button class="btn btn-outline" onclick="closeModal('modal-stock-adjustment')">إلغاء</button>
        <button class="btn btn-success" onclick="submitStockAdjustment()">تثبيت حركة المخزن</button>
      </div>
    </div>
  `);
  openModal("modal-stock-adjustment");
}

// تنفيذ التسوية الجردية وتحديث كميات المنتج وحفظ مستند الـ Movement عبر الدالة الجديدة
async function submitStockAdjustment() {
  const prodId = document.getElementById("adj-product-id").value;
  const type = document.getElementById("adj-type").value;
  const qtyInput = Number(document.getElementById("adj-qty").value || 0);
  const reason = document.getElementById("adj-reason").value.trim();

  if (qtyInput <= 0) {
    alert("الرجاء إدخال كمية صحيحة أكبر من الصفر.");
    return;
  }

  const p = AppState.data.products.find(x => String(x.id) === String(prodId));
  if (!p) return;

  // تعديل الحسابات ديناميكياً بناءً على اتجاه الحركة
  if (type === "in") {
    p.quantity = Number(p.quantity || 0) + qtyInput;
  } else {
    if (Number(p.quantity || 0) < qtyInput) {
      alert("خطأ: الكمية المتوفرة بالمخزن أقل من الكمية المراد إخراجها!");
      return;
    }
    p.quantity = Number(p.quantity || 0) - qtyInput;
  }

  // إنشاء كائن توثيقي منسق ومكتمل للحركة
  const movementRecord = {
    id: Date.now().toString(),
    productId: p.id,
    productName: p.name,
    type: type,
    quantity: qtyInput,
    date: new Date().toISOString().split('T')[0],
    reason: reason || "تسوية يدوية عامة"
  };

  // الحفظ والتوثيق المزدوج والمتزامن كلياً عبر قنوات preload.js المباشرة
  await window.api.saveProduct?.(p);
  await window.api.saveMovement?.(movementRecord);

  closeModal("modal-stock-adjustment");
  renderStock();
}

// تصفية وعرض المنتجات حسب الفئات المحددة بالقائمة المنسدلة
function filterStockTable() {
  const category = document.getElementById("stock-filter-category").value;
  if (category === "all") {
    document.getElementById("stock-table-body").innerHTML = renderStockTableRows(AppState.data.products);
  } else {
    const filtered = AppState.data.products.filter(p => p.category === category);
    document.getElementById("stock-table-body").innerHTML = renderStockTableRows(filtered);
  }
}

// استعراض سجل التاريخ الحركي للصنف المستهدف
function viewProductHistory(id) {
  const p = AppState.data.products.find(x => String(x.id) === String(id));
  if (!p) return;

  const productMovements = AppState.data.movements.filter(m => String(m.productId) === String(id));
  
  let text = `📜 السجل الحركي التاريخي للصنف [ ${p.name} ]:\n\n`;
  if (productMovements.length === 0) {
    text += "• لم يتم رصد أي حركات وارد أو صادر يدوي مسجلة لهذا الصنف حتى الآن.";
  } else {
    productMovements.forEach((m, idx) => {
      text += `${idx + 1}) التاريخ: ${m.date} | النوع: ${m.type === 'in' ? '📥 دخول (+)' : '📤 خروج (-)'} | الكمية: ${m.quantity} | السبب: ${m.reason || 'بدون مبرر'}\n`;
    });
  }
  
  alert(text);
}

// حذف كارت صنف منتج نهائياً من قيود النظام
async function deleteProductRecord(id) {
  if (!confirm("تحذير: هل أنت متأكد من حذف هذا المنتج تماماً من المخازن؟ سيؤدي ذلك لقطع روابط حركة المخزون التاريخية.")) return;

  await window.api.deleteProduct?.(id);
  renderStock();
}