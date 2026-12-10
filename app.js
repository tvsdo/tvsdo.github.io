  // ==========================================================================
  // UNIVERSAL BACKEND BRIDGE (Apps Script Native OR GitHub Pages -> Apps Script)
  // ==========================================================================
  const DEFAULT_GAS_API_URL = localStorage.getItem('foms_gas_api_url') || 'https://script.google.com/macros/s/AKfycbypF16kpowY10MWq7kvC0ronnFlpUf9bbYC7lQocQqTe3NvIq0Wxbfs_ZKh4oEhSWNz/exec';

  function callBackend(action, args = []) {
    return new Promise((resolve, reject) => {
      if (window.google && google.script && google.script.run) {
        google.script.run
          .withSuccessHandler(resolve)
          .withFailureHandler(reject)[action](...args);
      } else {
        const apiUrl = localStorage.getItem('foms_gas_api_url') || DEFAULT_GAS_API_URL;
        if (!apiUrl) {
          reject(new Error('Apps Script Web App URL not configured.'));
          return;
        }
        fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action, args })
        })
          .then(r => r.json())
          .then(resolve)
          .catch(reject);
      }
    });
  }

  function configureGasApiUrl() {
    const cur = localStorage.getItem('foms_gas_api_url') || '';
    const url = prompt('Paste your Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec):', cur);
    if (url !== null) {
      localStorage.setItem('foms_gas_api_url', url.trim());
      location.reload();
    }
  }

  const STATE = {
    token: null,
    loginId: null,
    actor: null,
    myFoId: null,
    permissions: {},
    data: {
      users: [], foProfiles: [], customers: [], dos: [], docs: [],
      ocrs: [], followups: [], dealers: [], models: [], branches: [],
      auditLogs: [], loginHistory: []
    },
    scanPages: [],
    activePageIdx: 0,
    cameraStream: null,
    lastReportRows: []
  };

  window.addEventListener('DOMContentLoaded', async () => {
    window.addEventListener('online', () => {
      const b = document.getElementById('netBanner');
      b.className = ''; b.style.display = 'none';
      showToast('Back online');
    });
    window.addEventListener('offline', () => {
      const b = document.getElementById('netBanner');
      b.className = 'offline';
      b.innerText = 'Connection lost. Please retry.';
    });

    const today = new Date().toISOString().slice(0, 10);
    ['doDate', 'fuDate'].forEach(id => { const el = document.getElementById(id); if (el) el.value = today; });

    // If hosted on GitHub Pages without Apps Script URL set yet, show API connector banner
    const isGasNative = Boolean(window.google && google.script && google.script.run);
    if (!isGasNative && !(localStorage.getItem('foms_gas_api_url') || DEFAULT_GAS_API_URL)) {
      document.getElementById('githubApiSetupBox').style.display = 'block';
      document.getElementById('loginScreen').style.display = 'flex';
      return;
    }

    showLoader('Checking system configuration...');
    try {
      const res = await callBackend('checkSystemBootstrap');
      hideLoader();
      if (!res || !res.ok) return showToast('Unable to initialize system.');
      if (res.needsSetup) {
        document.getElementById('setupScreen').style.display = 'flex';
        return;
      }
      const savedToken = sessionStorage.getItem('foms_token') || localStorage.getItem('foms_token');
      const savedLoginId = sessionStorage.getItem('foms_loginId') || localStorage.getItem('foms_loginId');
      if (savedToken) {
        STATE.token = savedToken;
        STATE.loginId = savedLoginId;
        loadWorkspace();
      } else {
        document.getElementById('loginScreen').style.display = 'flex';
      }
    } catch (e) {
      hideLoader();
      document.getElementById('loginScreen').style.display = 'flex';
      showToast('Connection failed. Check Apps Script URL or network.');
    }
  });

  function showLoader(msg) {
    document.getElementById('loaderText').innerText = msg || 'Please wait...';
    document.getElementById('globalLoader').style.display = 'flex';
  }
  function hideLoader() { document.getElementById('globalLoader').style.display = 'none'; }
  function showToast(msg) {
    const t = document.getElementById('toastBox');
    t.innerText = msg;
    t.style.display = 'block';
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { t.style.display = 'none'; }, 3400);
  }
  function togglePass(id, btn) {
    const inp = document.getElementById(id);
    if (inp.type === 'password') { inp.type = 'text'; btn.innerText = 'HIDE'; }
    else { inp.type = 'password'; btn.innerText = 'SHOW'; }
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  async function submitFirstSetup() {
    const name = document.getElementById('setupName').value.trim();
    const mobile = document.getElementById('setupMobile').value.trim();
    const email = document.getElementById('setupEmail').value.trim();
    const password = document.getElementById('setupPass').value;
    const confirm = document.getElementById('setupConfirmPass').value;
    if (password !== confirm) return showToast('Passwords do not match.');

    showLoader('Creating Super Admin account...');
    try {
      const res = await callBackend('setupFirstSuperAdmin', [{ name, mobile, email, password }]);
      hideLoader();
      if (!res.ok) return showToast(res.error);
      showToast('Super Admin created! Please login.');
      document.getElementById('setupScreen').style.display = 'none';
      document.getElementById('loginScreen').style.display = 'flex';
    } catch (e) {
      hideLoader(); showToast('Connection lost. Please retry.');
    }
  }

  async function handleLogin() {
    const id = document.getElementById('loginUser').value.trim();
    const pass = document.getElementById('loginPass').value;
    if (!id || !pass) return showToast('Invalid login details.');

    const meta = {
      device: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
      browser: navigator.userAgent.split(' ').pop()
    };

    showLoader('Authenticating...');
    try {
      const res = await callBackend('loginUser', [id, pass, meta]);
      hideLoader();
      if (!res.ok) return showToast(res.error || 'Invalid login details.');
      STATE.token = res.token;
      STATE.loginId = res.loginId;
      if (document.getElementById('rememberSession').checked) {
        localStorage.setItem('foms_token', res.token);
        localStorage.setItem('foms_loginId', res.loginId);
      } else {
        sessionStorage.setItem('foms_token', res.token);
        sessionStorage.setItem('foms_loginId', res.loginId);
      }
      document.getElementById('loginScreen').style.display = 'none';
      loadWorkspace();
    } catch (e) {
      hideLoader(); showToast('Connection lost. Please retry.');
    }
  }

  async function handleLogout() {
    showLoader('Signing out...');
    try { await callBackend('logoutUser', [STATE.token, STATE.loginId]); } catch (e) {}
    hideLoader();
    localStorage.removeItem('foms_token');
    localStorage.removeItem('foms_loginId');
    sessionStorage.removeItem('foms_token');
    sessionStorage.removeItem('foms_loginId');
    location.reload();
  }

  async function loadWorkspace() {
    showLoader('Loading workspace...');
    try {
      const res = await callBackend('fetchAuthorizedWorkspace', [STATE.token]);
      hideLoader();
      if (!res.ok) {
        localStorage.removeItem('foms_token');
        sessionStorage.removeItem('foms_token');
        document.getElementById('appShell').style.display = 'none';
        document.getElementById('loginScreen').style.display = 'flex';
        return showToast(res.error || 'Session expired. Please login again.');
      }
      STATE.actor = res.actor;
      STATE.myFoId = res.myFoId;
      STATE.permissions = res.permissions;
      STATE.data = res.data;

      document.getElementById('appShell').style.display = 'block';
      setupRoleUI();
      populateDropdowns();
      renderAllViews();
    } catch (e) {
      hideLoader(); showToast('Connection lost. Please retry.');
    }
  }

  function setupRoleUI() {
    const a = STATE.actor;
    const role = a.Role;
    document.getElementById('headerGreeting').innerText = role === 'FO' ? ('Hello, ' + a.Name) : (role + ' DASHBOARD');
    document.getElementById('headerSub').innerText = a.UserID + ' • Branch: ' + a.BranchID;
    document.getElementById('headerRoleBadge').innerText = role;
    document.getElementById('drawerUserName').innerText = a.Name;
    document.getElementById('drawerUserMeta').innerText = a.UserID + ' (' + role + ')';

    const isViewer = (role === 'VIEWER');
    ['customerFormCard', 'doFormCard', 'followupFormCard', 'dealerFormCard', 'modelFormCard', 'branchFormCard'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = isViewer ? 'none' : 'block';
    });
    document.getElementById('fabNewDo').style.display = isViewer ? 'none' : 'block';
    document.getElementById('doStatusGroup').style.display = (role === 'SUPER ADMIN' || role === 'ADMIN') ? 'block' : 'none';

    const menuItems = [
      { id: 'dashboard', label: '📊 Dashboard' },
      { id: 'customers', label: '👥 Customers' },
      { id: 'dos', label: '📋 DO Management' }
    ];
    if (!isViewer) menuItems.push({ id: 'scanner', label: '📷 Sanction Letter Scanner' });
    menuItems.push({ id: 'documents', label: '📄 Sanction Documents' });
    menuItems.push({ id: 'followups', label: '📞 Follow-ups' });
    if (role === 'SUPER ADMIN' || role === 'ADMIN') {
      menuItems.push({ id: 'users', label: '🛡️ User & FO Management' });
      menuItems.push({ id: 'dealers', label: '🏪 Dealers' });
      menuItems.push({ id: 'models', label: '📱 Models' });
    }
    if (role === 'SUPER ADMIN') {
      menuItems.push({ id: 'branches', label: '🏢 Branches' });
      menuItems.push({ id: 'logs', label: '📜 Audit & Login Logs' });
    }
    menuItems.push({ id: 'reports', label: '📈 Reports & Export' });
    menuItems.push({ id: 'notifications', label: '🔔 Notifications' });
    menuItems.push({ id: 'profile', label: '👤 My Profile' });

    document.getElementById('drawerMenuList').innerHTML = menuItems
      .map(m => `<li onclick="navigate('${m.id}');toggleDrawer();">${m.label}</li>`).join('') +
      `<li style="color:#dc2626;font-weight:700;" onclick="handleLogout()">🚪 Logout</li>`;

    const quicks = isViewer ? [
      { ico: '📋', txt: 'View DO', sec: 'dos' },
      { ico: '👥', txt: 'Customers', sec: 'customers' },
      { ico: '📄', txt: 'Documents', sec: 'documents' },
      { ico: '📈', txt: 'Reports', sec: 'reports' }
    ] : [
      { ico: '➕', txt: 'New Customer', sec: 'customers' },
      { ico: '📋', txt: 'New DO', sec: 'dos' },
      { ico: '📷', txt: 'Scan Sanction', sec: 'scanner' },
      { ico: '👥', txt: 'Customers', sec: 'customers' },
      { ico: '📅', txt: "Today's DO", sec: 'dos' },
      { ico: '📞', txt: 'Follow-up', sec: 'followups' },
      { ico: '📈', txt: 'Reports', sec: 'reports' },
      { ico: '👤', txt: 'Profile', sec: 'profile' }
    ];
    document.getElementById('quickActionsGrid').innerHTML = quicks
      .map(q => `<div class="quick-tile" onclick="navigate('${q.sec}')"><span class="ico">${q.ico}</span>${q.txt}</div>`).join('');
  }

  function toggleDrawer() {
    const d = document.getElementById('appDrawer');
    const b = document.getElementById('drawerBackdrop');
    const open = !d.classList.contains('open');
    d.classList.toggle('open', open);
    b.style.display = open ? 'block' : 'none';
  }

  function navigate(secId) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    const target = document.getElementById('sec-' + secId);
    if (target) target.classList.add('active');
    document.querySelectorAll('.bnav-item').forEach(b => b.classList.remove('active'));
    const bn = document.getElementById('bn-' + secId);
    if (bn) bn.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function populateDropdowns() {
    const { branches, foProfiles, dealers, models, customers, dos } = STATE.data;
    fillSelect('dashBranchFilter', branches, 'Branch_ID', 'Branch_Name', 'ALL BRANCHES');
    fillSelect('uBranch', branches, 'Branch_ID', 'Branch_Name');
    fillSelect('dBranch', branches, 'Branch_ID', 'Branch_Name');
    fillSelect('dashFoFilter', foProfiles, 'FO_ID', 'Name', 'ALL FO');
    fillSelect('dashDealerFilter', dealers, 'Dealer_ID', 'Dealer_Name', 'ALL DEALERS');
    fillSelect('cDealer', dealers, 'Dealer_ID', 'Dealer_Name', '-- Select Dealer --');
    fillSelect('doDealerSelect', dealers, 'Dealer_ID', 'Dealer_Name', '-- Select Dealer --');
    fillSelect('dashModelFilter', models, 'Model_ID', 'Model_Name', 'ALL MODELS');
    fillSelect('doModelSelect', models, 'Model_ID', 'Model_Name', '-- Select Model --');
    fillSelect('doCustomerSelect', customers, 'Customer_ID', 'Customer_Name', '-- Select Existing Customer --');
    fillSelect('scanDoSelect', dos, 'DO_ID', 'Customer_Name', '-- Select DO Record --');
    fillSelect('fuDoSelect', dos, 'DO_ID', 'Customer_Name', '-- Select DO (Optional) --');
  }

  function fillSelect(elId, list, valKey, labelKey, firstOption) {
    const el = document.getElementById(elId);
    if (!el) return;
    let html = firstOption ? `<option value="${firstOption.startsWith('ALL') ? 'ALL' : ''}">${firstOption}</option>` : '';
    (list || []).forEach(item => {
      html += `<option value="${esc(item[valKey])}">${esc(item[valKey])} - ${esc(item[labelKey])}</option>`;
    });
    el.innerHTML = html;
  }

  function renderAllViews() {
    renderDashboard();
    renderCustomersTable();
    renderDosTable();
    renderDocumentsTable();
    renderFollowupsTable();
    renderUsersTable();
    renderDealersTable();
    renderModelsTable();
    renderBranchesTable();
    renderSelectedReport();
    renderLogsAndNotifications();
    renderProfileView();
  }

  function matchDatePreset(dateStr, preset, customFrom, customTo) {
    if (!preset || preset === 'ALL') return true;
    if (!dateStr) return false;
    const d = new Date(dateStr + 'T00:00:00');
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.floor((today - d) / 86400000);

    if (preset === 'TODAY') return diffDays === 0;
    if (preset === 'YESTERDAY') return diffDays === 1;
    if (preset === 'LAST7') return diffDays >= 0 && diffDays <= 7;
    if (preset === 'WEEK') return diffDays >= 0 && diffDays <= today.getDay();
    if (preset === 'MONTH') return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
    if (preset === 'LASTMONTH') {
      const lm = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      return d.getMonth() === lm.getMonth() && d.getFullYear() === lm.getFullYear();
    }
    if (preset === 'CUSTOM') {
      if (customFrom && dateStr < customFrom) return false;
      if (customTo && dateStr > customTo) return false;
      return true;
    }
    return true;
  }

  function onDashFilterChange() {
    const preset = document.getElementById('dashDatePreset').value;
    document.getElementById('dashFromDate').style.display = preset === 'CUSTOM' ? 'block' : 'none';
    document.getElementById('dashToDate').style.display = preset === 'CUSTOM' ? 'block' : 'none';
    renderDashboard();
  }

  function renderDashboard() {
    const preset = document.getElementById('dashDatePreset').value;
    const fromD = document.getElementById('dashFromDate').value;
    const toD = document.getElementById('dashToDate').value;
    const brF = document.getElementById('dashBranchFilter').value;
    const foF = document.getElementById('dashFoFilter').value;
    const dlF = document.getElementById('dashDealerFilter').value;
    const mdF = document.getElementById('dashModelFilter').value;
    const stF = document.getElementById('dashStatusFilter').value;

    const foBranchMap = {};
    STATE.data.foProfiles.forEach(f => { foBranchMap[f.FO_ID] = f.BranchID; });

    const dos = STATE.data.dos.filter(d => {
      if (!matchDatePreset(d.Date, preset, fromD, toD)) return false;
      if (brF !== 'ALL' && foBranchMap[d.FO_ID] !== brF) return false;
      if (foF !== 'ALL' && d.FO_ID !== foF) return false;
      if (dlF !== 'ALL' && d.Dealer_ID !== dlF) return false;
      if (mdF !== 'ALL' && d.Model_ID !== mdF) return false;
      if (stF !== 'ALL' && d.Status !== stF) return false;
      return true;
    });

    const todayStr = new Date().toISOString().slice(0, 10);
    const todaysDos = dos.filter(d => d.Date === todayStr);
    const sumAmt = list => list.reduce((s, x) => s + (Number(x.Finance_Amount) || 0), 0);

    const kpis = STATE.actor.Role === 'FO' ? [
      { label: "Today's DO", val: todaysDos.length, cls: '' },
      { label: "Today's Amount", val: '₹' + sumAmt(todaysDos).toLocaleString('en-IN'), cls: 'green' },
      { label: 'Approved', val: dos.filter(d => d.Status === 'Approved').length, cls: 'green' },
      { label: 'Pending', val: dos.filter(d => d.Status === 'Pending' || d.Status === 'New').length, cls: 'amber' },
      { label: 'Rejected', val: dos.filter(d => d.Status === 'Rejected').length, cls: 'red' }
    ] : [
      { label: 'Total Users', val: STATE.data.users.length, cls: '' },
      { label: 'Active FO', val: STATE.data.foProfiles.filter(f => f.Status === 'Active').length, cls: 'green' },
      { label: 'Total Customers', val: STATE.data.customers.length, cls: '' },
      { label: "Today's DO", val: todaysDos.length, cls: '' },
      { label: "Today's Finance", val: '₹' + sumAmt(todaysDos).toLocaleString('en-IN'), cls: 'green' },
      { label: 'Pending DO', val: dos.filter(d => d.Status === 'Pending' || d.Status === 'New').length, cls: 'amber' },
      { label: 'Approved DO', val: dos.filter(d => d.Status === 'Approved').length, cls: 'green' },
      { label: 'Rejected DO', val: dos.filter(d => d.Status === 'Rejected').length, cls: 'red' },
      { label: 'Disbursed DO', val: dos.filter(d => d.Status === 'Disbursed').length, cls: 'green' },
      { label: 'Total Documents', val: STATE.data.docs.length, cls: '' },
      { label: 'Pending Docs', val: STATE.data.docs.filter(d => d.Verification_Status === 'Pending Verification').length, cls: 'amber' }
    ];

    document.getElementById('dashboardKpis').innerHTML = kpis
      .map(k => `<div class="kpi-card ${k.cls}"><div class="kpi-label">${k.label}</div><div class="kpi-val">${k.val}</div></div>`).join('');

    const statuses = ['New', 'Pending', 'Approved', 'Disbursed', 'Rejected', 'Cancelled'];
    const maxS = Math.max(1, ...statuses.map(s => dos.filter(d => d.Status === s).length));
    document.getElementById('statusChartBox').innerHTML = statuses.map(s => {
      const cnt = dos.filter(d => d.Status === s).length;
      const pct = Math.round((cnt / maxS) * 100);
      return `<div class="chart-bar-row"><div class="chart-bar-meta"><span>${s}</span><span>${cnt}</span></div><div class="chart-track"><div class="chart-fill" style="width:${pct}%"></div></div></div>`;
    }).join('');

    const todayFu = STATE.data.followups.filter(f => f.Next_Followup_Date === todayStr || f.Followup_Date === todayStr);
    document.getElementById('todayFollowupsBox').innerHTML = todayFu.length
      ? todayFu.slice(0, 6).map(f => `<div style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:12.5px;"><b>${esc(f.Customer_Name)}</b> (${esc(f.DO_ID)}) • <span class="badge b-pending">${esc(f.Status)}</span><div style="color:#64748b;font-size:11.5px;">${esc(f.Remarks)}</div></div>`).join('')
      : '<div style="color:#64748b;font-size:12.5px;">No follow-ups scheduled for today.</div>';

    const groupCount = (arr, key) => {
      const map = {};
      arr.forEach(x => { const k = x[key] || 'Unknown'; map[k] = (map[k] || 0) + 1; });
      return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
    };
    const renderMiniBars = entries => {
      const mx = Math.max(1, ...entries.map(e => e[1]));
      return entries.length ? entries.map(([k, v]) => `<div class="chart-bar-row"><div class="chart-bar-meta"><span>${esc(k)}</span><span>${v}</span></div><div class="chart-track"><div class="chart-fill" style="width:${Math.round((v / mx) * 100)}%"></div></div></div>`).join('') : '<div style="color:#64748b;font-size:12px;">No data</div>';
    };
    document.getElementById('foDealerChartBox').innerHTML = renderMiniBars(groupCount(dos, 'Dealer_Name'));
    document.getElementById('modelDocChartBox').innerHTML = renderMiniBars(groupCount(dos, 'Model_Name'));
  }

  function runGlobalSearch() {
    const q = document.getElementById('globalSearchInput').value.trim().toLowerCase();
    const box = document.getElementById('globalSearchResults');
    if (!q) { box.style.display = 'none'; return; }

    const hits = [];
    STATE.data.customers.filter(c => `${c.Customer_ID} ${c.Customer_Name} ${c.Mobile}`.toLowerCase().includes(q))
      .slice(0, 4).forEach(c => hits.push(`👤 Customer: <b>${esc(c.Customer_Name)}</b> (${esc(c.Customer_ID)} • ${esc(c.Mobile)})`));
    STATE.data.dos.filter(d => `${d.DO_ID} ${d.Customer_Name} ${d.Dealer_Name} ${d.Model_Name} ${d.FO_Name}`.toLowerCase().includes(q))
      .slice(0, 4).forEach(d => hits.push(`📋 DO: <b>${esc(d.DO_ID)}</b> • ${esc(d.Customer_Name)} • ₹${d.Finance_Amount} (${esc(d.Status)})`));
    STATE.data.ocrs.filter(o => `${o.Loan_ID} ${o.Customer_Name} ${o.OCR_Text}`.toLowerCase().includes(q))
      .slice(0, 4).forEach(o => hits.push(`📄 Sanction OCR: <b>${esc(o.Document_ID)}</b> • Loan ID: ${esc(o.Loan_ID)} (${esc(o.Customer_Name)})`));

    box.style.display = 'block';
    box.innerHTML = hits.length
      ? hits.map(h => `<div style="padding:6px 8px;background:#f8fafc;border-radius:6px;margin-bottom:4px;font-size:12.5px;">${h}</div>`).join('')
      : '<div style="font-size:12px;color:#64748b;">No matching records found.</div>';
  }

  async function submitCustomerForm() {
    const payload = {
      Customer_ID: document.getElementById('editCustomerId').value,
      Customer_Name: document.getElementById('cName').value,
      Mobile: document.getElementById('cMobile').value,
      Alt_Mobile: document.getElementById('cAltMobile').value,
      DOB: document.getElementById('cDob').value,
      Gender: document.getElementById('cGender').value,
      Address: document.getElementById('cAddress').value,
      City: document.getElementById('cCity').value,
      District: document.getElementById('cDistrict').value,
      PIN: document.getElementById('cPin').value,
      PAN: document.getElementById('cPan').value,
      Aadhaar: document.getElementById('cAadhaar').value,
      Occupation: document.getElementById('cOccupation').value,
      Monthly_Income: document.getElementById('cIncome').value,
      Dealer_ID: document.getElementById('cDealer').value,
      Remarks: document.getElementById('cRemarks').value
    };
    if (!payload.Customer_Name || payload.Mobile.length !== 10) return showToast('Enter Customer Name & 10-digit Mobile.');
    showLoader('Saving customer...');
    const res = await callBackend('saveCustomer', [STATE.token, payload]);
    hideLoader();
    if (!res.ok) return showToast(res.error);
    showToast('Customer saved successfully');
    clearCustomerForm();
    loadWorkspace();
  }

  function clearCustomerForm() {
    ['editCustomerId','cName','cMobile','cAltMobile','cDob','cAddress','cCity','cDistrict','cPin','cPan','cAadhaar','cOccupation','cIncome','cRemarks']
      .forEach(id => { document.getElementById(id).value = ''; });
  }

  function editCustomerRow(custId) {
    const c = STATE.data.customers.find(x => x.Customer_ID === custId);
    if (!c) return;
    document.getElementById('editCustomerId').value = c.Customer_ID;
    document.getElementById('cName').value = c.Customer_Name;
    document.getElementById('cMobile').value = c.Mobile;
    document.getElementById('cAltMobile').value = c.Alt_Mobile;
    document.getElementById('cDob').value = c.DOB;
    document.getElementById('cGender').value = c.Gender || 'Male';
    document.getElementById('cAddress').value = c.Address;
    document.getElementById('cCity').value = c.City;
    document.getElementById('cDistrict').value = c.District;
    document.getElementById('cPin').value = c.PIN;
    document.getElementById('cPan').value = c.PAN;
    document.getElementById('cAadhaar').value = c.Aadhaar;
    document.getElementById('cOccupation').value = c.Occupation;
    document.getElementById('cIncome').value = c.Monthly_Income;
    document.getElementById('cDealer').value = c.Dealer_ID;
    document.getElementById('cRemarks').value = c.Remarks;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderCustomersTable() {
    const q = (document.getElementById('custSearch').value || '').toLowerCase();
    const rows = STATE.data.customers.filter(c => `${c.Customer_ID} ${c.Customer_Name} ${c.Mobile} ${c.PIN}`.toLowerCase().includes(q));
    const canEdit = STATE.actor.Role !== 'VIEWER';
    document.getElementById('customersTable').innerHTML = `
      <thead><tr><th>ID</th><th>Name</th><th>Mobile</th><th>City / PIN</th><th>PAN</th><th>Aadhaar</th><th>FO</th><th>Action</th></tr></thead>
      <tbody>${rows.map(c => `<tr>
        <td><b>${esc(c.Customer_ID)}</b></td><td>${esc(c.Customer_Name)}</td><td>${esc(c.Mobile)}</td>
        <td>${esc(c.City)} ${esc(c.PIN)}</td><td>${esc(c.PAN)}</td><td>${esc(c.Aadhaar)}</td><td>${esc(c.FO_ID)}</td>
        <td>${canEdit ? `<button class="btn btn-outline btn-sm" onclick="editCustomerRow('${c.Customer_ID}')">Edit</button>` : '-'}</td>
      </tr>`).join('')}</tbody>`;
  }

  function fillCustomerIntoDo() {
    const c = STATE.data.customers.find(x => x.Customer_ID === document.getElementById('doCustomerSelect').value);
    if (!c) return;
    document.getElementById('doCustName').value = c.Customer_Name;
    document.getElementById('doMobile').value = c.Mobile;
    if (c.Dealer_ID) document.getElementById('doDealerSelect').value = c.Dealer_ID;
  }

  function fillModelPrice() {
    const m = STATE.data.models.find(x => x.Model_ID === document.getElementById('doModelSelect').value);
    if (m) document.getElementById('doModelPrice').value = m.MRP;
  }

  async function submitDoForm() {
    const dealer = STATE.data.dealers.find(d => d.Dealer_ID === document.getElementById('doDealerSelect').value);
    const model = STATE.data.models.find(m => m.Model_ID === document.getElementById('doModelSelect').value);
    const payload = {
      DO_ID: document.getElementById('editDoId').value,
      Date: document.getElementById('doDate').value,
      Customer_ID: document.getElementById('doCustomerSelect').value,
      Customer_Name: document.getElementById('doCustName').value,
      Mobile: document.getElementById('doMobile').value,
      Dealer_ID: dealer ? dealer.Dealer_ID : '',
      Dealer_Name: dealer ? dealer.Dealer_Name : '',
      Dealer_Code: dealer ? dealer.Dealer_Code : '',
      Model_ID: model ? model.Model_ID : '',
      Model_Name: model ? model.Model_Name : '',
      Brand: model ? model.Brand : '',
      Model_Price: document.getElementById('doModelPrice').value,
      Finance_Amount: document.getElementById('doFinanceAmt').value,
      DP_Amount: document.getElementById('doDpAmt').value,
      Tenure: document.getElementById('doTenure').value,
      Status: document.getElementById('doStatus').value || 'New',
      Remarks: document.getElementById('doRemarks').value
    };
    if (!payload.Customer_Name || !payload.Finance_Amount) return showToast('Customer Name and Finance Amount are required.');
    showLoader('Saving DO...');
    const res = await callBackend('saveDO', [STATE.token, payload]);
    hideLoader();
    if (!res.ok) return showToast(res.error);
    showToast('DO Saved: ' + (res.doId || payload.DO_ID));
    clearDoForm();
    loadWorkspace();
  }

  function clearDoForm() {
    ['editDoId','doCustName','doMobile','doModelPrice','doFinanceAmt','doDpAmt','doRemarks'].forEach(id => document.getElementById(id).value = '');
  }

  function editDoRow(doId) {
    const d = STATE.data.dos.find(x => x.DO_ID === doId);
    if (!d) return;
    document.getElementById('editDoId').value = d.DO_ID;
    document.getElementById('doDate').value = d.Date;
    document.getElementById('doCustomerSelect').value = d.Customer_ID;
    document.getElementById('doCustName').value = d.Customer_Name;
    document.getElementById('doMobile').value = d.Mobile;
    document.getElementById('doDealerSelect').value = d.Dealer_ID;
    document.getElementById('doModelSelect').value = d.Model_ID;
    document.getElementById('doModelPrice').value = d.Model_Price;
    document.getElementById('doFinanceAmt').value = d.Finance_Amount;
    document.getElementById('doDpAmt').value = d.DP_Amount;
    document.getElementById('doTenure').value = d.Tenure;
    document.getElementById('doStatus').value = d.Status;
    document.getElementById('doRemarks').value = d.Remarks;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openScannerForDo(doId) {
    navigate('scanner');
    document.getElementById('scanDoSelect').value = doId;
    onScanDoChange();
  }

  function filterDosQuick(preset) {
    document.getElementById('doListPreset').value = preset;
    renderDosTable();
  }

  function renderDosTable() {
    const preset = document.getElementById('doListPreset').value;
    const st = document.getElementById('doListStatus').value;
    const q = (document.getElementById('doSearch').value || '').toLowerCase();
    const rows = STATE.data.dos.filter(d => {
      if (!matchDatePreset(d.Date, preset)) return false;
      if (st !== 'ALL' && d.Status !== st) return false;
      return `${d.DO_ID} ${d.Customer_Name} ${d.Dealer_Name} ${d.Model_Name} ${d.FO_Name}`.toLowerCase().includes(q);
    });
    const canEdit = STATE.actor.Role !== 'VIEWER';
    document.getElementById('dosTable').innerHTML = `
      <thead><tr><th>DO ID</th><th>Date</th><th>FO</th><th>Customer</th><th>Dealer</th><th>Model</th><th>Amount</th><th>Status</th><th>Sanction Doc</th><th>Action</th></tr></thead>
      <tbody>${rows.map(d => {
        const doc = STATE.data.docs.find(x => x.DO_ID === d.DO_ID);
        return `<tr>
          <td><b>${esc(d.DO_ID)}</b></td><td>${esc(d.Date)}</td><td>${esc(d.FO_Name)}</td>
          <td>${esc(d.Customer_Name)}</td><td>${esc(d.Dealer_Name)}</td><td>${esc(d.Model_Name)}</td>
          <td>₹${Number(d.Finance_Amount || 0).toLocaleString('en-IN')}</td>
          <td><span class="badge b-${String(d.Status).toLowerCase()}">${esc(d.Status)}</span></td>
          <td>${doc ? `<button class="btn btn-outline btn-sm" onclick="openDocViewer('${doc.Document_ID}')">View (${esc(doc.Verification_Status)})</button>` : (canEdit ? `<button class="btn btn-primary btn-sm" onclick="openScannerForDo('${d.DO_ID}')">Scan</button>` : 'None')}</td>
          <td>${canEdit ? `<button class="btn btn-dark btn-sm" onclick="editDoRow('${d.DO_ID}')">Edit</button>` : '-'}</td>
        </tr>`;
      }).join('')}</tbody>`;
  }

  function onScanDoChange() {
    const d = STATE.data.dos.find(x => x.DO_ID === document.getElementById('scanDoSelect').value);
    document.getElementById('scanDoMeta').value = d ? `${d.Customer_Name} • ${d.Dealer_Name} • ₹${d.Finance_Amount}` : '';
  }

  async function startScannerCamera() {
    try {
      stopScannerCamera();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      STATE.cameraStream = stream;
      const vid = document.getElementById('scannerVideo');
      vid.srcObject = stream;
      vid.style.display = 'block';
      document.getElementById('cropCanvas').style.display = 'none';
      document.getElementById('scannerPlaceholder').style.display = 'none';
      document.getElementById('docFrameGuide').style.display = 'block';
      document.getElementById('btnCaptureFrame').style.display = 'inline-flex';
      document.getElementById('btnRetakeFrame').style.display = 'none';
    } catch (e) {
      showToast('Camera unavailable or permission denied. Use UPLOAD FROM DEVICE.');
    }
  }

  function stopScannerCamera() {
    if (STATE.cameraStream) {
      STATE.cameraStream.getTracks().forEach(t => t.stop());
      STATE.cameraStream = null;
    }
  }

  function captureCameraFrame() {
    const vid = document.getElementById('scannerVideo');
    if (!vid.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = vid.videoWidth;
    c.height = vid.videoHeight;
    c.getContext('2d').drawImage(vid, 0, 0);
    const dataUrl = c.toDataURL('image/jpeg', 0.92);
    stopScannerCamera();
    vid.style.display = 'none';
    document.getElementById('docFrameGuide').style.display = 'none';
    document.getElementById('btnCaptureFrame').style.display = 'none';
    document.getElementById('btnRetakeFrame').style.display = 'inline-flex';
    addScanPage(dataUrl);
  }

  function handleScannerFileUpload(e) {
    const files = Array.from(e.target.files || []);
    files.forEach(file => {
      if (!file.type.startsWith('image/')) {
        showToast('Please upload JPG/PNG page images for enhancement & OCR.');
        return;
      }
      const reader = new FileReader();
      reader.onload = ev => addScanPage(ev.target.result);
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  }

  function addScanPage(dataUrl) {
    STATE.scanPages.push({
      originalUrl: dataUrl, dataUrl: dataUrl, rotation: 0,
      filter: 'enhanced', brightness: 105, contrast: 115, sharpen: 1
    });
    STATE.activePageIdx = STATE.scanPages.length - 1;
    document.getElementById('multiPagePanel').style.display = 'block';
    document.getElementById('scannerPlaceholder').style.display = 'none';
    renderActiveScanPage();
  }

  function renderActiveScanPage(forceOriginal) {
    const p = STATE.scanPages[STATE.activePageIdx];
    if (!p) {
      document.getElementById('multiPagePanel').style.display = 'none';
      document.getElementById('cropCanvas').style.display = 'none';
      document.getElementById('scannerPlaceholder').style.display = 'flex';
      return;
    }
    const img = new Image();
    img.onload = () => {
      const canvas = document.getElementById('cropCanvas');
      canvas.style.display = 'block';
      const rot = (p.rotation % 360 + 360) % 360;
      const swap = (rot === 90 || rot === 270);
      canvas.width = swap ? img.height : img.width;
      canvas.height = swap ? img.width : img.height;
      const ctx = canvas.getContext('2d');

      if (forceOriginal) {
        ctx.filter = 'none';
      } else {
        let f = `brightness(${p.brightness}%) contrast(${p.contrast}%)`;
        if (p.filter === 'grayscale') f += ' grayscale(100%)';
        if (p.filter === 'bw') f += ' grayscale(100%) contrast(175%)';
        if (p.filter === 'enhanced') f += ' contrast(120%) saturate(110%)';
        ctx.filter = f;
      }

      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      ctx.restore();

      p.dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      renderPageThumbnails();
    };
    img.src = p.originalUrl;
  }

  function renderPageThumbnails() {
    document.getElementById('scanPageCount').innerText = STATE.scanPages.length;
    document.getElementById('pageThumbsList').innerHTML = STATE.scanPages.map((pg, idx) => `
      <div class="thumb-item ${idx === STATE.activePageIdx ? 'active' : ''}" onclick="STATE.activePageIdx=${idx};renderActiveScanPage();">
        <img src="${pg.dataUrl}" />
        <div style="font-size:11px;font-weight:700;">Page ${idx + 1}</div>
      </div>`).join('');
  }

  function rotateActivePage() {
    const p = STATE.scanPages[STATE.activePageIdx];
    if (!p) return;
    p.rotation = (p.rotation + 90) % 360;
    renderActiveScanPage();
  }

  function autoTrimActivePage() {
    const p = STATE.scanPages[STATE.activePageIdx];
    if (!p) return;
    const img = new Image();
    img.onload = () => {
      const mx = Math.round(img.width * 0.04);
      const my = Math.round(img.height * 0.04);
      const c = document.createElement('canvas');
      c.width = img.width - mx * 2;
      c.height = img.height - my * 2;
      c.getContext('2d').drawImage(img, mx, my, c.width, c.height, 0, 0, c.width, c.height);
      p.originalUrl = c.toDataURL('image/jpeg', 0.92);
      renderActiveScanPage();
      showToast('Document edges trimmed.');
    };
    img.src = p.originalUrl;
  }

  function moveActivePage(dir) {
    const i = STATE.activePageIdx;
    const j = i + dir;
    if (j < 0 || j >= STATE.scanPages.length) return;
    const tmp = STATE.scanPages[i];
    STATE.scanPages[i] = STATE.scanPages[j];
    STATE.scanPages[j] = tmp;
    STATE.activePageIdx = j;
    renderActiveScanPage();
  }

  function deleteActivePage() {
    if (!STATE.scanPages.length) return;
    STATE.scanPages.splice(STATE.activePageIdx, 1);
    STATE.activePageIdx = Math.max(0, STATE.activePageIdx - 1);
    renderActiveScanPage();
  }

  function setPageFilter(mode) {
    const p = STATE.scanPages[STATE.activePageIdx];
    if (!p) return;
    p.filter = mode;
    renderActiveScanPage();
  }

  function applyManualAdjustments() {
    const p = STATE.scanPages[STATE.activePageIdx];
    if (!p) return;
    p.brightness = document.getElementById('rngBright').value;
    p.contrast = document.getElementById('rngContrast').value;
    p.sharpen = document.getElementById('rngSharp').value;
    document.getElementById('lblBright').innerText = p.brightness;
    document.getElementById('lblContrast').innerText = p.contrast;
    document.getElementById('lblSharp').innerText = p.sharpen;
    renderActiveScanPage();
  }

  function previewOriginalHold(showOrig) { renderActiveScanPage(showOrig); }

  async function runSanctionOCR() {
    if (!STATE.scanPages.length) return showToast('Scan or upload at least one page first.');
    showLoader('Running OCR across scanned page(s)...');
    try {
      const worker = await Tesseract.createWorker('eng');
      let fullText = '';
      for (let i = 0; i < STATE.scanPages.length; i++) {
        const res = await worker.recognize(STATE.scanPages[i].dataUrl);
        fullText += '\n' + res.data.text;
      }
      await worker.terminate();

      window._lastRawOcrText = fullText;
      const nameM = fullText.match(/Customer\s*Name\s*[:\-]\s*([^\r\n]+)/i);
      const loanM = fullText.match(/(?:Loan\s*ID|Prospect\s*No|Agreement\s*No)\s*[:\-]?\s*([A-Z0-9\/\-]+)/i) || fullText.match(/(3209CD[0-9]+)/i);
      const appM = fullText.match(/(?:Application\s*ID|App\s*No)\s*[:\-]?\s*([A-Z0-9\-]+)/i);
      const amtM = fullText.match(/(?:Sanction\s*Amount|Finance\s*Amount|Loan\s*Amount)\s*[:\-]?\s*(?:Rs\.?|₹)?\s*([0-9,]+)/i);
      const modM = fullText.match(/(?:Product\s*Model|Model)\s*[:\-]\s*([^\r\n]+)/i);
      const dlrM = fullText.match(/(?:Dealer\s*Name|Dealer)\s*[:\-]\s*([^\r\n]+)/i);
      const tenM = fullText.match(/(?:Tenure)\s*[:\-]\s*([0-9]+\s*(?:Months?|M)?)/i);
      const emiM = fullText.match(/(?:EMI)\s*[:\-]?\s*(?:Rs\.?|₹)?\s*([0-9,]+)/i);
      const dtM = fullText.match(/(?:Sanction\s*Date|Date)\s*[:\-]\s*([0-9]{2}[\/\-][0-9]{2}[\/\-][0-9]{4})/i);

      document.getElementById('ocrCustName').value = nameM ? nameM[1].trim() : '';
      document.getElementById('ocrLoanId').value = loanM ? loanM[1].trim() : '';
      document.getElementById('ocrAppId').value = appM ? appM[1].trim() : '';
      document.getElementById('ocrAmount').value = amtM ? amtM[1].replace(/,/g, '') : '';
      document.getElementById('ocrModel').value = modM ? modM[1].trim() : '';
      document.getElementById('ocrDealer').value = dlrM ? dlrM[1].trim() : '';
      document.getElementById('ocrTenure').value = tenM ? tenM[1].trim() : '';
      document.getElementById('ocrEmi').value = emiM ? emiM[1].replace(/,/g, '') : '';
      document.getElementById('ocrSanctionDate').value = dtM ? dtM[1].trim() : '';

      document.getElementById('ocrVerifyCard').style.display = 'block';
      compareOcrWithDo();
      hideLoader();
      showToast('OCR complete. Please verify fields before saving.');
    } catch (e) {
      hideLoader();
      showToast('OCR could not read this document. Please try again.');
    }
  }

  function compareOcrWithDo() {
    const doRec = STATE.data.dos.find(d => d.DO_ID === document.getElementById('scanDoSelect').value);
    const setCmp = (elId, isMatch) => {
      const el = document.getElementById(elId);
      if (!doRec) { el.innerHTML = ''; return; }
      el.innerHTML = isMatch ? '<span class="diff-ok">✓ Match</span>' : '<span class="diff-warn">⚠ Difference</span>';
    };
    if (!doRec) return;
    setCmp('cmpCustName', document.getElementById('ocrCustName').value.trim().toUpperCase() === String(doRec.Customer_Name).toUpperCase());
    setCmp('cmpAmount', Number(document.getElementById('ocrAmount').value) === Number(doRec.Finance_Amount));
    setCmp('cmpModel', String(doRec.Model_Name).toLowerCase().includes(document.getElementById('ocrModel').value.trim().toLowerCase()) && document.getElementById('ocrModel').value.trim() !== '');
    setCmp('cmpDealer', String(doRec.Dealer_Name).toLowerCase().includes(document.getElementById('ocrDealer').value.trim().toLowerCase()) && document.getElementById('ocrDealer').value.trim() !== '');
    setCmp('cmpTenure', document.getElementById('ocrTenure').value.trim().toLowerCase() === String(doRec.Tenure).toLowerCase());
  }

  async function buildSanctionPdfBytes() {
    const pdfDoc = await PDFLib.PDFDocument.create();
    for (const pg of STATE.scanPages) {
      const imgBytes = await fetch(pg.dataUrl).then(r => r.arrayBuffer());
      const jpg = await pdfDoc.embedJpg(imgBytes);
      const page = pdfDoc.addPage([jpg.width, jpg.height]);
      page.drawImage(jpg, { x: 0, y: 0, width: jpg.width, height: jpg.height });
    }
    return await pdfDoc.save();
  }

  async function previewGeneratedSanctionPDF() {
    if (!STATE.scanPages.length) return showToast('No scanned pages.');
    const bytes = await buildSanctionPdfBytes();
    window.open(URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), '_blank');
  }

  async function downloadGeneratedSanctionPDF() {
    if (!STATE.scanPages.length) return showToast('No scanned pages.');
    const bytes = await buildSanctionPdfBytes();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    a.download = (document.getElementById('scanDoSelect').value || 'Sanction_Letter') + '.pdf';
    a.click();
  }

  async function printGeneratedSanctionPDF() { await previewGeneratedSanctionPDF(); }

  async function saveSanctionPackage(ocrConfirmed) {
    const doId = document.getElementById('scanDoSelect').value;
    if (!doId) return showToast('Please select a DO record first.');
    if (!STATE.scanPages.length) return showToast('Scan at least one page.');

    showLoader('Generating PDF & uploading to secure Drive folder...');
    try {
      const pdfBytes = await buildSanctionPdfBytes();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const pdfBase64 = await new Promise(resolve => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.readAsDataURL(blob);
      });
      const doRec = STATE.data.dos.find(d => d.DO_ID === doId) || {};

      const payload = {
        doId: doId, customerId: doRec.Customer_ID || '', foId: doRec.FO_ID || STATE.myFoId,
        branchId: STATE.actor.BranchID, pdfBase64: pdfBase64, ocrConfirmedByUser: ocrConfirmed,
        pages: STATE.scanPages.map(p => ({ dataUrl: p.dataUrl, enhancement: p.filter })),
        ocrData: {
          customerName: document.getElementById('ocrCustName').value,
          loanId: document.getElementById('ocrLoanId').value,
          applicationId: document.getElementById('ocrAppId').value,
          sanctionAmount: document.getElementById('ocrAmount').value,
          model: document.getElementById('ocrModel').value,
          dealer: document.getElementById('ocrDealer').value,
          tenure: document.getElementById('ocrTenure').value,
          emi: document.getElementById('ocrEmi').value,
          sanctionDate: document.getElementById('ocrSanctionDate').value,
          rawText: window._lastRawOcrText || ''
        }
      };

      const res = await callBackend('saveSanctionDocument', [STATE.token, payload]);
      hideLoader();
      if (!res.ok) return showToast(res.error || 'Document upload failed.');
      showToast('Sanction Letter saved: ' + res.documentId);
      STATE.scanPages = [];
      document.getElementById('ocrVerifyCard').style.display = 'none';
      loadWorkspace();
      navigate('documents');
    } catch (e) {
      hideLoader();
      showToast('Document upload failed.');
    }
  }

  function renderDocumentsTable() {
    const docs = STATE.data.docs || [];
    const todayStr = new Date().toISOString().slice(0, 10);
    document.getElementById('docDashboardKpis').innerHTML = [
      { label: 'Total Documents', val: docs.length, cls: '' },
      { label: "Today's Uploads", val: docs.filter(d => String(d.Uploaded_At).startsWith(todayStr)).length, cls: '' },
      { label: 'Pending Verification', val: docs.filter(d => d.Verification_Status === 'Pending Verification').length, cls: 'amber' },
      { label: 'Verified', val: docs.filter(d => d.Verification_Status === 'Verified').length, cls: 'green' },
      { label: 'Rejected', val: docs.filter(d => d.Verification_Status === 'Rejected').length, cls: 'red' }
    ].map(k => `<div class="kpi-card ${k.cls}"><div class="kpi-label">${k.label}</div><div class="kpi-val">${k.val}</div></div>`).join('');

    const tab = document.getElementById('docTabFilter').value;
    const q = (document.getElementById('docSearchInput').value || '').toLowerCase();

    const filtered = docs.filter(d => {
      if (tab !== 'ALL' && d.Verification_Status !== tab) return false;
      const ocr = STATE.data.ocrs.find(o => o.Document_ID === d.Document_ID) || {};
      const hay = `${d.Document_ID} ${d.DO_ID} ${d.Customer_ID} ${d.FO_ID} ${ocr.Loan_ID || ''} ${ocr.Customer_Name || ''} ${ocr.Model || ''} ${ocr.Dealer || ''} ${ocr.OCR_Text || ''}`.toLowerCase();
      return hay.includes(q);
    });

    const canVerify = (STATE.actor.Role === 'SUPER ADMIN' || STATE.actor.Role === 'ADMIN');
    document.getElementById('documentsTable').innerHTML = `
      <thead><tr><th>Doc ID</th><th>DO ID</th><th>Loan ID (OCR)</th><th>Pages</th><th>OCR</th><th>Verification</th><th>Date</th><th>Action</th></tr></thead>
      <tbody>${filtered.map(d => {
        const ocr = STATE.data.ocrs.find(o => o.Document_ID === d.Document_ID) || {};
        return `<tr>
          <td><b>${esc(d.Document_ID)}</b></td><td>${esc(d.DO_ID)}</td><td>${esc(ocr.Loan_ID || '-')}</td>
          <td>${esc(d.Page_Count)}</td><td>${esc(d.OCR_Status)}</td>
          <td><span class="badge b-${d.Verification_Status === 'Verified' ? 'verified' : (d.Verification_Status === 'Rejected' ? 'rejected' : 'pending')}">${esc(d.Verification_Status)}</span></td>
          <td>${esc(String(d.Uploaded_At).slice(0, 10))}</td>
          <td style="white-space:nowrap;">
            <button class="btn btn-primary btn-sm" onclick="openDocViewer('${d.Document_ID}')">View</button>
            ${canVerify ? `<button class="btn btn-success btn-sm" onclick="verifyDocAction('${d.Document_ID}','Verified')">✓</button>
            <button class="btn btn-danger btn-sm" onclick="verifyDocAction('${d.Document_ID}','Rejected')">✕</button>` : ''}
          </td>
        </tr>`;
      }).join('')}</tbody>`;
  }

  async function openDocViewer(docId) {
    showLoader('Fetching authorized document...');
    const res = await callBackend('getAuthorizedDocumentBase64', [STATE.token, docId]);
    hideLoader();
    if (!res.ok) return showToast(res.error);
    const dataUrl = `data:${res.mimeType};base64,${res.base64}`;
    document.getElementById('docViewerTitle').innerText = res.fileName;
    document.getElementById('docPdfFrame').src = dataUrl;
    document.getElementById('docViewerActions').innerHTML = `
      <a class="btn btn-success btn-sm" href="${dataUrl}" download="${esc(res.fileName)}">Download PDF</a>
      <button class="btn btn-dark btn-sm" onclick="document.getElementById('docPdfFrame').contentWindow.print()">Print</button>`;
    document.getElementById('docViewerModal').style.display = 'flex';
  }

  function closeDocViewer() {
    document.getElementById('docPdfFrame').src = '';
    document.getElementById('docViewerModal').style.display = 'none';
  }

  async function verifyDocAction(docId, decision) {
    showLoader('Updating document status...');
    const res = await callBackend('verifyOrRejectDocument', [STATE.token, docId, decision, '']);
    hideLoader();
    if (!res.ok) return showToast(res.error);
    showToast('Document marked as ' + decision);
    loadWorkspace();
  }

  function syncFollowupCustomer() {
    const d = STATE.data.dos.find(x => x.DO_ID === document.getElementById('fuDoSelect').value);
    if (d) document.getElementById('fuCustName').value = d.Customer_Name;
  }

  async function submitFollowupForm() {
    const d = STATE.data.dos.find(x => x.DO_ID === document.getElementById('fuDoSelect').value) || {};
    const payload = {
      DO_ID: d.DO_ID || '', Customer_ID: d.Customer_ID || '',
      Customer_Name: document.getElementById('fuCustName').value,
      Followup_Date: document.getElementById('fuDate').value,
      Next_Followup_Date: document.getElementById('fuNextDate').value,
      Status: document.getElementById('fuStatus').value,
      Remarks: document.getElementById('fuRemarks').value
    };
    if (!payload.Customer_Name) return showToast('Customer Name is required.');
    showLoader('Saving follow-up...');
    const res = await callBackend('saveFollowup', [STATE.token, payload]);
    hideLoader();
    if (!res.ok) return showToast(res.error);
    showToast('Follow-up recorded');
    loadWorkspace();
  }

  function renderFollowupsTable() {
    document.getElementById('followupsTable').innerHTML = `
      <thead><tr><th>ID</th><th>DO ID</th><th>Customer</th><th>FO</th><th>Date</th><th>Next Date</th><th>Status</th><th>Remarks</th></tr></thead>
      <tbody>${STATE.data.followups.map(f => `<tr>
        <td>${esc(f.Followup_ID)}</td><td>${esc(f.DO_ID)}</td><td><b>${esc(f.Customer_Name)}</b></td>
        <td>${esc(f.FO_ID)}</td><td>${esc(f.Followup_Date)}</td><td>${esc(f.Next_Followup_Date)}</td>
        <td><span class="badge b-pending">${esc(f.Status)}</span></td><td>${esc(f.Remarks)}</td>
      </tr>`).join('')}</tbody>`;
  }

  async function submitUserForm() {
    const payload = {
      UserID: document.getElementById('editUserId').value,
      EmployeeID: document.getElementById('uEmpId').value,
      Name: document.getElementById('uName').value,
      Mobile: document.getElementById('uMobile').value,
      Email: document.getElementById('uEmail').value,
      Role: document.getElementById('uRole').value,
      BranchID: document.getElementById('uBranch').value,
      JoiningDate: document.getElementById('uJoinDate').value,
      EmergencyContact: document.getElementById('uEmergency').value,
      Status: document.getElementById('uStatus').value,
      Password: document.getElementById('uPassword').value,
      Address: document.getElementById('uAddress').value
    };
    showLoader('Saving user...');
    const res = await callBackend('registerOrUpdateUser', [STATE.token, payload]);
    hideLoader();
    if (!res.ok) return showToast(res.error);
    showToast('User saved');
    clearUserForm();
    loadWorkspace();
  }

  function clearUserForm() {
    ['editUserId','uEmpId','uName','uMobile','uEmail','uJoinDate','uEmergency','uPassword','uAddress'].forEach(id => document.getElementById(id).value = '');
  }

  function editUserRow(uid) {
    const u = STATE.data.users.find(x => x.UserID === uid);
    if (!u) return;
    document.getElementById('editUserId').value = u.UserID;
    document.getElementById('uEmpId').value = u.EmployeeID;
    document.getElementById('uName').value = u.Name;
    document.getElementById('uMobile').value = u.Mobile;
    document.getElementById('uEmail').value = u.Email;
    document.getElementById('uRole').value = u.Role;
    document.getElementById('uBranch').value = u.BranchID;
    document.getElementById('uJoinDate').value = u.JoiningDate;
    document.getElementById('uEmergency').value = u.EmergencyContact;
    document.getElementById('uStatus').value = u.Status;
    document.getElementById('uAddress').value = u.Address;
  }

  function renderUsersTable() {
    document.getElementById('usersTable').innerHTML = `
      <thead><tr><th>User ID</th><th>Emp ID</th><th>Name</th><th>Mobile</th><th>Role</th><th>Branch</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>${STATE.data.users.map(u => `<tr>
        <td><b>${esc(u.UserID)}</b></td><td>${esc(u.EmployeeID)}</td><td>${esc(u.Name)}</td>
        <td>${esc(u.Mobile)}</td><td>${esc(u.Role)}</td><td>${esc(u.BranchID)}</td>
        <td><span class="badge ${u.Status === 'Active' ? 'b-active' : 'b-inactive'}">${esc(u.Status)}</span></td>
        <td><button class="btn btn-outline btn-sm" onclick="editUserRow('${u.UserID}')">Edit</button></td>
      </tr>`).join('')}</tbody>`;
  }

  async function submitDealerForm() {
    const payload = {
      Dealer_ID: document.getElementById('editDealerId').value,
      Dealer_Code: document.getElementById('dCode').value,
      Dealer_Name: document.getElementById('dName').value,
      Contact_Person: document.getElementById('dContactPerson').value,
      Mobile: document.getElementById('dMobile').value,
      GSTIN: document.getElementById('dGstin').value,
      Branch_ID: document.getElementById('dBranch').value,
      Status: document.getElementById('dStatus').value,
      Address: document.getElementById('dAddress').value
    };
    showLoader('Saving dealer...');
    const res = await callBackend('saveDealer', [STATE.token, payload]);
    hideLoader();
    if (!res.ok) return showToast(res.error);
    showToast('Dealer saved');
    document.getElementById('editDealerId').value = '';
    loadWorkspace();
  }

  function renderDealersTable() {
    document.getElementById('dealersTable').innerHTML = `
      <thead><tr><th>ID</th><th>Code</th><th>Dealer Name</th><th>Contact</th><th>Mobile</th><th>Total DO</th><th>Total Finance</th><th>Status</th></tr></thead>
      <tbody>${STATE.data.dealers.map(d => {
        const dDos = STATE.data.dos.filter(x => x.Dealer_ID === d.Dealer_ID);
        const amt = dDos.reduce((s, x) => s + (Number(x.Finance_Amount) || 0), 0);
        return `<tr><td>${esc(d.Dealer_ID)}</td><td>${esc(d.Dealer_Code)}</td><td><b>${esc(d.Dealer_Name)}</b></td>
          <td>${esc(d.Contact_Person)}</td><td>${esc(d.Mobile)}</td><td>${dDos.length}</td>
          <td>₹${amt.toLocaleString('en-IN')}</td><td>${esc(d.Status)}</td></tr>`;
      }).join('')}</tbody>`;
  }

  async function submitModelForm() {
    const payload = {
      Model_ID: document.getElementById('editModelId').value,
      Brand: document.getElementById('mBrand').value,
      Model_Name: document.getElementById('mName').value,
      Category: document.getElementById('mCategory').value,
      MRP: document.getElementById('mMrp').value,
      Status: document.getElementById('mStatus').value
    };
    showLoader('Saving model...');
    const res = await callBackend('saveModel', [STATE.token, payload]);
    hideLoader();
    if (!res.ok) return showToast(res.error);
    showToast('Model saved');
    document.getElementById('editModelId').value = '';
    loadWorkspace();
  }

  function renderModelsTable() {
    document.getElementById('modelsTable').innerHTML = `
      <thead><tr><th>ID</th><th>Brand</th><th>Model</th><th>Category</th><th>MRP</th><th>Status</th></tr></thead>
      <tbody>${STATE.data.models.map(m => `<tr>
        <td>${esc(m.Model_ID)}</td><td><b>${esc(m.Brand)}</b></td><td>${esc(m.Model_Name)}</td>
        <td>${esc(m.Category)}</td><td>₹${Number(m.MRP || 0).toLocaleString('en-IN')}</td><td>${esc(m.Status)}</td>
      </tr>`).join('')}</tbody>`;
  }

  async function submitBranchForm() {
    const payload = {
      Branch_ID: document.getElementById('editBranchId').value,
      Branch_Code: document.getElementById('bCode').value,
      Branch_Name: document.getElementById('bName').value,
      District: document.getElementById('bDistrict').value,
      State: document.getElementById('bState').value,
      Manager: document.getElementById('bManager').value,
      Mobile: document.getElementById('bMobile').value,
      Status: document.getElementById('bStatus').value,
      Address: document.getElementById('bAddress').value
    };
    showLoader('Saving branch...');
    const res = await callBackend('saveBranch', [STATE.token, payload]);
    hideLoader();
    if (!res.ok) return showToast(res.error);
    showToast('Branch saved');
    document.getElementById('editBranchId').value = '';
    loadWorkspace();
  }

  function renderBranchesTable() {
    document.getElementById('branchesTable').innerHTML = `
      <thead><tr><th>Branch ID</th><th>Code</th><th>Branch Name</th><th>District</th><th>Manager</th><th>Mobile</th><th>Status</th></tr></thead>
      <tbody>${STATE.data.branches.map(b => `<tr>
        <td><b>${esc(b.Branch_ID)}</b></td><td>${esc(b.Branch_Code)}</td><td>${esc(b.Branch_Name)}</td>
        <td>${esc(b.District)}</td><td>${esc(b.Manager)}</td><td>${esc(b.Mobile)}</td><td>${esc(b.Status)}</td>
      </tr>`).join('')}</tbody>`;
  }

  function renderSelectedReport() {
    const type = document.getElementById('reportTypeSelect').value;
    const q = (document.getElementById('reportSearchInput').value || '').toLowerCase();
    const todayStr = new Date().toISOString().slice(0, 10);
    let rows = [];

    if (type === 'FO_PERF') {
      rows = STATE.data.foProfiles.map(f => {
        const fDos = STATE.data.dos.filter(d => d.FO_ID === f.FO_ID);
        const app = fDos.filter(d => d.Status === 'Approved' || d.Status === 'Disbursed').length;
        return {
          FO_ID: f.FO_ID, FO_Name: f.Name, Branch: f.BranchID,
          Todays_DO: fDos.filter(d => d.Date === todayStr).length,
          Monthly_DO: fDos.filter(d => matchDatePreset(d.Date, 'MONTH')).length,
          Total_DO: fDos.length,
          Approved: fDos.filter(d => d.Status === 'Approved').length,
          Pending: fDos.filter(d => d.Status === 'Pending' || d.Status === 'New').length,
          Rejected: fDos.filter(d => d.Status === 'Rejected').length,
          Disbursed: fDos.filter(d => d.Status === 'Disbursed').length,
          Finance_Amount: fDos.reduce((s, x) => s + (Number(x.Finance_Amount) || 0), 0),
          Approval_Rate: fDos.length ? Math.round((app / fDos.length) * 100) + '%' : '0%'
        };
      });
    } else if (['DAILY_DO', 'WEEKLY_DO', 'MONTHLY_DO', 'FINANCE_RPT'].includes(type)) {
      const preset = type === 'DAILY_DO' ? 'TODAY' : (type === 'WEEKLY_DO' ? 'WEEK' : (type === 'MONTHLY_DO' ? 'MONTH' : 'ALL'));
      rows = STATE.data.dos.filter(d => matchDatePreset(d.Date, preset)).map(d => ({
        DO_ID: d.DO_ID, Date: d.Date, FO: d.FO_Name, Customer: d.Customer_Name,
        Dealer: d.Dealer_Name, Model: d.Model_Name, Finance_Amount: d.Finance_Amount, Status: d.Status
      }));
    } else if (type === 'DEALER_PERF') {
      rows = STATE.data.dealers.map(dl => {
        const dDos = STATE.data.dos.filter(d => d.Dealer_ID === dl.Dealer_ID);
        return { Dealer_ID: dl.Dealer_ID, Dealer_Name: dl.Dealer_Name, Total_DO: dDos.length, Approved: dDos.filter(d => d.Status === 'Approved').length, Total_Amount: dDos.reduce((s, x) => s + (Number(x.Finance_Amount) || 0), 0) };
      });
    } else if (type === 'MODEL_PERF') {
      rows = STATE.data.models.map(m => {
        const mDos = STATE.data.dos.filter(d => d.Model_ID === m.Model_ID);
        return { Model_ID: m.Model_ID, Brand: m.Brand, Model: m.Model_Name, Units: mDos.length, Finance_Amount: mDos.reduce((s, x) => s + (Number(x.Finance_Amount) || 0), 0) };
      });
    } else if (type === 'BRANCH_PERF') {
      rows = STATE.data.branches.map(b => ({ Branch_ID: b.Branch_ID, Branch_Name: b.Branch_Name, District: b.District, Status: b.Status }));
    } else if (type === 'CUSTOMER_RPT') {
      rows = STATE.data.customers.map(c => ({ Customer_ID: c.Customer_ID, Name: c.Customer_Name, Mobile: c.Mobile, City: c.City, PAN: c.PAN, Aadhaar: c.Aadhaar, FO: c.FO_ID }));
    } else if (type === 'DOC_RPT') {
      rows = STATE.data.docs;
    } else if (type === 'OCR_RPT') {
      rows = STATE.data.ocrs.map(o => ({ Document_ID: o.Document_ID, DO_ID: o.DO_ID, Customer: o.Customer_Name, Loan_ID: o.Loan_ID, Amount: o.Sanction_Amount, Verified_By: o.Verified_By }));
    } else if (type === 'FOLLOWUP_RPT') {
      rows = STATE.data.followups;
    } else if (type === 'AUDIT_RPT') {
      rows = STATE.data.auditLogs;
    } else if (type === 'LOGIN_RPT') {
      rows = STATE.data.loginHistory;
    }

    rows = rows.filter(r => JSON.stringify(r).toLowerCase().includes(q));
    STATE.lastReportRows = rows;

    if (!rows.length) {
      document.getElementById('reportTable').innerHTML = '<tbody><tr><td>No records found for this report.</td></tr></tbody>';
      return;
    }
    const cols = Object.keys(rows[0]).filter(k => !k.startsWith('_'));
    document.getElementById('reportTable').innerHTML = `
      <thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr>${cols.map(c => `<td>${esc(r[c])}</td>`).join('')}</tr>`).join('')}</tbody>`;
  }

  function exportActiveReportCSV() {
    const rows = STATE.lastReportRows || [];
    if (!rows.length) return showToast('No data to export.');
    const cols = Object.keys(rows[0]).filter(k => !k.startsWith('_'));
    const csv = [cols.join(',')].concat(rows.map(r => cols.map(c => `"${String(r[c] == null ? '' : r[c]).replace(/"/g, '""')}"`).join(','))).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = document.getElementById('reportTypeSelect').value + '_' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    callBackend('logReportExport', [STATE.token, document.getElementById('reportTypeSelect').value, '']).catch(() => {});
  }

  function exportModuleCSV(mod) {
    document.getElementById('reportTypeSelect').value = mod === 'customers' ? 'CUSTOMER_RPT' : 'FINANCE_RPT';
    renderSelectedReport();
    exportActiveReportCSV();
  }

  function renderLogsAndNotifications() {
    document.getElementById('auditTable').innerHTML = `
      <thead><tr><th>Log ID</th><th>Date/Time</th><th>User</th><th>Role</th><th>Action</th><th>Module</th><th>Record</th><th>Remarks</th></tr></thead>
      <tbody>${(STATE.data.auditLogs || []).map(l => `<tr>
        <td>${esc(l.Log_ID)}</td><td>${esc(l.Date)} ${esc(l.Time)}</td><td>${esc(l.User_Name)}</td>
        <td>${esc(l.Role)}</td><td><b>${esc(l.Action)}</b></td><td>${esc(l.Module)}</td>
        <td>${esc(l.Record_ID)}</td><td>${esc(l.Remarks)}</td>
      </tr>`).join('')}</tbody>`;

    document.getElementById('loginHistoryTable').innerHTML = `
      <thead><tr><th>Login ID</th><th>User ID</th><th>Name</th><th>Role</th><th>Date/Time</th><th>Status</th><th>Device</th><th>Logout</th></tr></thead>
      <tbody>${(STATE.data.loginHistory || []).map(l => `<tr>
        <td>${esc(l.Login_ID)}</td><td>${esc(l.User_ID)}</td><td>${esc(l.Name)}</td><td>${esc(l.Role)}</td>
        <td>${esc(l.Date)} ${esc(l.Time)}</td><td>${esc(l.Login_Status)}</td><td>${esc(l.Device)}</td><td>${esc(l.Logout_Time || '-')}</td>
      </tr>`).join('')}</tbody>`;

    const notes = [];
    STATE.data.docs.filter(d => d.Verification_Status === 'Pending Verification')
      .forEach(d => notes.push(`📄 Document verification required: <b>${esc(d.Document_ID)}</b> (DO: ${esc(d.DO_ID)})`));
    const todayStr = new Date().toISOString().slice(0, 10);
    STATE.data.followups.filter(f => f.Next_Followup_Date === todayStr)
      .forEach(f => notes.push(`📞 Follow-up due today: <b>${esc(f.Customer_Name)}</b> (${esc(f.DO_ID)})`));
    STATE.data.dos.slice(-5).reverse()
      .forEach(d => notes.push(`📋 DO ${esc(d.DO_ID)} — Status: <b>${esc(d.Status)}</b> (${esc(d.Customer_Name)})`));

    document.getElementById('notifCount').innerText = notes.length;
    document.getElementById('notificationsList').innerHTML = notes.length
      ? notes.map(n => `<div style="padding:10px;border-bottom:1px solid #e2e8f0;font-size:13px;">${n}</div>`).join('')
      : '<div style="color:#64748b;font-size:13px;">No new notifications.</div>';
  }

  function renderProfileView() {
    const a = STATE.actor;
    const myDos = STATE.data.dos;
    const todayStr = new Date().toISOString().slice(0, 10);
    document.getElementById('profileInfoBox').innerHTML = `
      <div style="display:flex;align-items:center;gap:14px;background:#f8fafc;padding:14px;border-radius:10px;border:1px solid #cbd5e1;">
        <div style="width:52px;height:52px;border-radius:50%;background:#0073C0;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;">${esc(a.Name.charAt(0))}</div>
        <div>
          <div style="font-size:16px;font-weight:800;">${esc(a.Name)} <span class="badge b-active">${esc(a.Status)}</span></div>
          <div style="font-size:12px;color:#475569;">User ID: ${esc(a.UserID)} • Emp ID: ${esc(a.EmployeeID)} • Role: ${esc(a.Role)}</div>
          <div style="font-size:12px;color:#475569;">Mobile: ${esc(a.Mobile)} • Branch: ${esc(a.BranchID)} • Joined: ${esc(a.JoiningDate || '-')}</div>
        </div>
      </div>`;

    document.getElementById('profileKpis').innerHTML = [
      { label: "Today's DO", val: myDos.filter(d => d.Date === todayStr).length, cls: '' },
      { label: 'This Week DO', val: myDos.filter(d => matchDatePreset(d.Date, 'WEEK')).length, cls: '' },
      { label: 'This Month DO', val: myDos.filter(d => matchDatePreset(d.Date, 'MONTH')).length, cls: '' },
      { label: 'Total DO', val: myDos.length, cls: '' },
      { label: 'Approved', val: myDos.filter(d => d.Status === 'Approved').length, cls: 'green' },
      { label: 'Pending', val: myDos.filter(d => d.Status === 'Pending' || d.Status === 'New').length, cls: 'amber' },
      { label: 'Rejected', val: myDos.filter(d => d.Status === 'Rejected').length, cls: 'red' },
      { label: 'Disbursed', val: myDos.filter(d => d.Status === 'Disbursed').length, cls: 'green' },
      { label: 'Total Finance', val: '₹' + myDos.reduce((s, x) => s + (Number(x.Finance_Amount) || 0), 0).toLocaleString('en-IN'), cls: 'green' }
    ].map(k => `<div class="kpi-card ${k.cls}"><div class="kpi-label">${k.label}</div><div class="kpi-val">${k.val}</div></div>`).join('');

    document.getElementById('profEmail').value = a.Email || '';
  }

  async function saveOwnProfileChanges() {
    const payload = {
      Email: document.getElementById('profEmail').value,
      EmergencyContact: document.getElementById('profEmergency').value,
      Address: document.getElementById('profAddress').value
    };
    showLoader('Updating profile...');
    const res = await callBackend('updateOwnProfile', [STATE.token, payload]);
    hideLoader();
    if (!res.ok) return showToast(res.error);
    showToast('Profile updated');
    loadWorkspace();
  }