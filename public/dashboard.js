const tabTitles = {
  contact: 'İletişim Formları',
  service: 'Hizmet Talepleri',
  test: 'Test Webhook',
};

const endpoints = {
  contact: '/api/admin/contact-forms',
  service: '/api/admin/service-requests',
};

let currentTab = 'contact';
let currentFilter = 'all';
let currentPage = 1;
const limit = 20;

const token = localStorage.getItem('enco_token');
if (!token) window.location.href = '/';

async function apiFetch(url) {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) { logout(); return null; }
  return res.json();
}

async function loadStats() {
  const data = await apiFetch('/api/admin/stats');
  if (!data) return;
  document.getElementById('s-contact-total').textContent = data.contactForm.total;
  document.getElementById('s-contact-new').textContent = data.contactForm.new + ' yeni';
  document.getElementById('s-contact-done').textContent = data.contactForm.completed + ' tamamlandı';
  document.getElementById('s-service-total').textContent = data.serviceRequest.total;
  document.getElementById('s-service-new').textContent = data.serviceRequest.new + ' yeni';
  document.getElementById('s-service-done').textContent = data.serviceRequest.completed + ' tamamlandı';
}

async function loadTable() {
  if (currentTab === 'test') return;
  document.getElementById('tableContainer').innerHTML = '<div class="loading">Yükleniyor...</div>';

  const url = `${endpoints[currentTab]}?status=${currentFilter}&page=${currentPage}&limit=${limit}`;
  const data = await apiFetch(url);
  if (!data) return;

  const totalPages = Math.ceil(data.total / limit);
  document.getElementById('pageInfo').textContent = `Sayfa ${currentPage} / ${totalPages || 1}  (${data.total} kayıt)`;
  document.getElementById('prevBtn').disabled = currentPage <= 1;
  document.getElementById('nextBtn').disabled = currentPage >= totalPages;

  if (data.data.length === 0) {
    document.getElementById('tableContainer').innerHTML = '<div class="empty">Kayıt bulunamadı.</div>';
    return;
  }

  document.getElementById('tableContainer').innerHTML = buildTable(currentTab, data.data);
}

function buildTable(tab, rows) {
  const fmt = (d) => d ? new Date(d).toLocaleString('tr-TR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '—';
  const status = (s) => s === 'completed'
    ? '<span class="badge badge-completed">Tamamlandı</span>'
    : '<span class="badge badge-new">Yeni</span>';
  const label = (l) => l ? `<span class="badge-label">${l}</span>` : '—';
  const yn = (v) => v ? '<span class="badge-yes">Evet</span>' : '<span class="badge-no">Hayır</span>';
  const trunc = (s, n=60) => s && s.length > n ? s.slice(0, n) + '…' : (s || '—');

  if (tab === 'contact') {
    return `<table>
      <thead><tr><th>Ad Soyad</th><th>E-posta</th><th>Mesaj</th><th>Etiket</th><th>Durum</th><th>Mail</th><th>Tarih</th></tr></thead>
      <tbody>${rows.map(r => `<tr>
        <td>${r.firstName} ${r.lastName}</td>
        <td>${r.email}</td>
        <td title="${r.message}">${trunc(r.message)}</td>
        <td>${label(r.label)}</td>
        <td>${status(r.status)}</td>
        <td>${yn(r.mailSent)}</td>
        <td>${fmt(r.createdAt)}</td>
      </tr>`).join('')}</tbody>
    </table>`;
  }

  if (tab === 'service') {
    return `<table>
      <thead><tr><th>Ad Soyad</th><th>E-posta</th><th>Hizmet Türü</th><th>Mesaj</th><th>Etiket</th><th>Durum</th><th>Tarih</th></tr></thead>
      <tbody>${rows.map(r => `<tr>
        <td>${r.firstName} ${r.lastName}</td>
        <td>${r.email}</td>
        <td>${r.serviceType || '—'}</td>
        <td title="${r.message}">${trunc(r.message)}</td>
        <td>${label(r.label)}</td>
        <td>${status(r.status)}</td>
        <td>${fmt(r.createdAt)}</td>
      </tr>`).join('')}</tbody>
    </table>`;
  }
}

function switchTab(tab) {
  currentTab = tab;
  currentFilter = 'all';
  currentPage = 1;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`.tab[data-tab="${tab}"]`).classList.add('active');
  document.getElementById('sectionTitle').textContent = tabTitles[tab];

  const isTest = tab === 'test';

  document.getElementById('filterGroup').style.display = isTest ? 'none' : '';
  document.querySelector('.pagination').style.display = isTest ? 'none' : '';

  if (isTest) {
    renderTestPanel();
    return;
  }

  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('.filter-btn[data-filter="all"]').classList.add('active');

  loadTable();
}

function setFilter(f) {
  currentFilter = f;
  currentPage = 1;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`.filter-btn[data-filter="${f}"]`).classList.add('active');
  loadTable();
}

function logout() {
  localStorage.removeItem('enco_token');
  window.location.href = '/';
}

const TEST_TEMPLATES = {
  contact: {
    firstName: 'Ahmet',
    lastName: 'Yılmaz',
    email: 'ahmet@test.com',
    phone: '05001234567',
    message: 'Merhaba, karayolu taşımacılığı hizmeti hakkında bilgi almak istiyorum.',
  },
  'service-request': {
    firstName: 'Mehmet',
    lastName: 'Demir',
    email: 'mehmet@test.com',
    phone: '05009876543',
    message: 'İthalat taşımacılığı için teklif almak istiyorum.',
    serviceType: 'Karayolu İthalat',
  },
};

function renderTestPanel() {
  const container = document.getElementById('tableContainer');
  container.innerHTML = `
    <div style="padding:24px;max-width:720px">
      <p style="color:#64748b;font-size:13px;margin-bottom:20px">
        Gerçek webhook isteği gibi form işler: DB'ye kaydeder, AI etiketler, mail gönderir, JobSense push yapar.
      </p>
      <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap">
        <button class="test-type-btn filter-btn active" data-type="contact">İletişim Formu</button>
        <button class="test-type-btn filter-btn" data-type="service-request">Hizmet Talebi</button>
      </div>
      <textarea id="testPayload" rows="12" style="
        width:100%;box-sizing:border-box;background:#0f172a;border:1px solid #334155;
        border-radius:8px;padding:16px;color:#e2e8f0;font-family:monospace;font-size:13px;
        resize:vertical;
      ">${JSON.stringify(TEST_TEMPLATES['contact'], null, 2)}</textarea>
      <div style="display:flex;gap:10px;margin-top:12px;align-items:center">
        <button id="testSendBtn" style="
          background:#3b82f6;color:#fff;border:none;padding:10px 24px;
          border-radius:8px;font-size:14px;cursor:pointer;font-weight:600;
        ">▶ Gönder</button>
        <span id="testStatus" style="font-size:13px;color:#64748b"></span>
      </div>
      <pre id="testResult" style="
        margin-top:16px;background:#0f172a;border:1px solid #334155;border-radius:8px;
        padding:16px;font-size:12px;color:#94a3b8;white-space:pre-wrap;display:none;
      "></pre>
    </div>
  `;

  let selectedType = 'contact';

  container.querySelectorAll('.test-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.test-type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedType = btn.dataset.type;
      document.getElementById('testPayload').value = JSON.stringify(TEST_TEMPLATES[selectedType] || {}, null, 2);
      document.getElementById('testResult').style.display = 'none';
      document.getElementById('testStatus').textContent = '';
    });
  });

  document.getElementById('testSendBtn').addEventListener('click', async () => {
    const btn = document.getElementById('testSendBtn');
    const statusEl = document.getElementById('testStatus');
    const resultEl = document.getElementById('testResult');

    let payload;
    try {
      payload = JSON.parse(document.getElementById('testPayload').value);
    } catch {
      statusEl.textContent = '❌ Geçersiz JSON';
      statusEl.style.color = '#ef4444';
      return;
    }

    btn.disabled = true;
    btn.textContent = '⏳ Gönderiliyor...';
    statusEl.textContent = '';
    resultEl.style.display = 'none';

    try {
      const res = await fetch('/api/admin/test-webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ type: selectedType, payload }),
      });
      const data = await res.json();
      resultEl.textContent = JSON.stringify(data, null, 2);
      resultEl.style.display = 'block';
      statusEl.textContent = res.ok ? '✅ Başarılı' : '❌ Hata';
      statusEl.style.color = res.ok ? '#22c55e' : '#ef4444';
      if (res.ok) loadStats();
    } catch (e) {
      statusEl.textContent = '❌ ' + e.message;
      statusEl.style.color = '#ef4444';
    } finally {
      btn.disabled = false;
      btn.textContent = '▶ Gönder';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
  });
  document.getElementById('prevBtn').addEventListener('click', () => { currentPage--; loadTable(); });
  document.getElementById('nextBtn').addEventListener('click', () => { currentPage++; loadTable(); });
  document.getElementById('refreshBtn').addEventListener('click', () => { loadStats(); loadTable(); });
  document.getElementById('logoutBtn').addEventListener('click', logout);

  loadStats();
  loadTable();
  setInterval(() => { loadStats(); loadTable(); }, 60000);
});
