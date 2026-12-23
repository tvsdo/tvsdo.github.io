// ==========================================
// INSTANT SESSION CHECK + COLLECT MASTER QR FIX
// ==========================================
(function() {
    try {
        const sess = localStorage.getItem("imp_auth_user");
        const isAuth = !!sess || localStorage.getItem("app_activated") === "true";
        if (isAuth) {
            const st = document.createElement("style");
            st.textContent = "#lockScreen { display: none !important; } #appLayout { display: flex !important; }";
            document.head.appendChild(st);
        }
    } catch (e) {}
})();

// Guarantee Collect Master QR renders cleanly even if QRious wasn't initialized yet
window.cmInit = (function(origCmInit) {
    return function() {
        try {
            const c1 = document.getElementById('cmQrCanvas');
            const c2 = document.getElementById('cmHistQrCanvas');
            if (window.QRious) {
                if (c1 && !window.cmQr) window.cmQr = new QRious({ element: c1, size: 400, level: 'H' });
                if (c2 && !window.cmHistQr) window.cmHistQr = new QRious({ element: c2, size: 320, level: 'H' });
            }
        } catch (e) {}
        if (typeof origCmInit === 'function') origCmInit();
    };
})(window.cmInit);

const _origCmProceed = window.cmProceedToStandee;
window.cmProceedToStandee = function() {
    try {
        const c1 = document.getElementById('cmQrCanvas');
        if (c1 && window.QRious && !cmQr) {
            cmQr = new QRious({ element: c1, size: 400, level: 'H' });
        }
    } catch (e) {}
    if (typeof _origCmProceed === 'function') _origCmProceed();
    try {
        const c1 = document.getElementById('cmQrCanvas');
        if (c1 && window.QRious && cmActiveUpiUri) {
            new QRious({ element: c1, value: cmActiveUpiUri, size: 400, level: 'H' });
        }
    } catch (e) {}
};

// ==========================================
// SAFE SPLASH FAILSAFE & NON-USER GUARD
// ==========================================
(function() {
    function hideSplashSafely() {
        const splash = document.getElementById('loadingScreen');
        if (splash) {
            splash.style.opacity = '0';
            setTimeout(() => { splash.style.display = 'none'; }, 300);
        }
    }
    // Always hide splash within 1.8s even if an external script or backend call stalls
    setTimeout(hideSplashSafely, 1800);
    window.addEventListener('error', () => setTimeout(hideSplashSafely, 300));
    window.addEventListener('unhandledrejection', () => setTimeout(hideSplashSafely, 300));
})();

// Check if current visitor is an activated (logged-in) user
function isActivatedUser() {
    return localStorage.getItem("app_activated") === "true" || sessionStorage.getItem("demo_mode") === "true";
}

function showSajoLoader(text = "Biswajit AI is analyzing document...") {
            document.getElementById('sajoAiStatus').innerText = text;
            document.getElementById('sajoAiLoader').style.display = 'flex';
        }
        function hideSajoLoader() {
            document.getElementById('sajoAiLoader').style.display = 'none';
        }

        window.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => {
                let splash = document.getElementById('loadingScreen');
                if(splash) {
                    splash.style.opacity = '0';
                    setTimeout(() => splash.style.display = 'none', 500);
                }
                checkActivation();
                startRoamingAiAgent();
                updateQuickChips('en');
                hypSaveState();
                hypPopulateHistory();
                cmInit();
            }, 1000);
        });

        // ROAMING AI AGENT
        const roamingPhrases = [
            "Biswajit AI: Namaste! How can I help?",
            "बिस्वजीत AI: नमस्ते! बिल कैसे बनाएं?",
            "বিশ্বজিৎ AI: নমস্কার! ইনভয়েস তৈরি করুন।",
            "Biswajit AI: Vanakkam! Need assistance?",
            "Biswajit AI: Click here to chat with me!"
        ];
        let roamingIndex = 0;
        function startRoamingAiAgent() {
            setInterval(() => {
                roamingIndex = (roamingIndex + 1) % roamingPhrases.length;
                let bubble = document.getElementById('roamingBubbleText');
                if(bubble) bubble.innerText = roamingPhrases[roamingIndex];
            }, 5000);
        }

        // NAVIGATION & PC MODE
        let isPcMode = false;
        function togglePcMode() {
            isPcMode = !isPcMode;
            let btn = document.getElementById('pcModeToggleBtn');
            if(isPcMode) {
                document.body.classList.add('desktop-app-mode');
                btn.innerText = "📱 Mobile View";
            } else {
                document.body.classList.remove('desktop-app-mode');
                btn.innerText = "💻 PC Mode";
            }
        }

        function toggleSidebar() {
            document.getElementById('sidebar').classList.toggle('active');
            document.getElementById('sidebarOverlay').classList.toggle('active');
        }

        function switchView(viewName) {
            document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
            document.querySelectorAll('.sidebar-menu li').forEach(el => el.classList.remove('active'));
            
            document.getElementById('view-' + viewName).classList.add('active');
            let menuEl = document.getElementById('menu-' + viewName);
            if(menuEl) menuEl.classList.add('active');
            
            const titles = {
                home: "Enterprise Home",
                dashboard: "Dashboard",
                apply: "Apply Invoice",
                ach: "ACH Check Signature",
                hyp: "HYP Stamp & Seal Tool",
                collect: "Collect Master (UPI)",
                customers: "Sanction Scanner",
                sanctiondocs: "Sanction Documents",
                followups: "Follow-ups",
                models: "Models",
                branches: "Branches",
                reports: "Reports & Excel",
                notifications: "Notifications",
                profile: "Profile",
                terms: "Terms & Conditions",
                connect: "Connect Me"
            };
            document.getElementById('pageTitleText').innerText = titles[viewName] || "InvoiceWala";
            if(viewName === 'dashboard') renderDashboardCards();
            
            document.getElementById('sidebar').classList.remove('active');
            document.getElementById('sidebarOverlay').classList.remove('active');
        }

        function logoutApp() {
            if(confirm("Are you sure you want to logout?")) location.reload(); 
        }

        function hardResetApp() {
            if(confirm("🚨 FACTORY RESET!\nThis will delete ALL data (History, Custom Dealers, Activation).\nAre you completely sure?")) {
                if(confirm("FINAL WARNING: This cannot be undone!")) {
                    localStorage.clear();
                    sessionStorage.clear();
                    alert("App Hard Reset Complete.");
                    window.location.reload();
                }
            }
        }

        // BISWAJIT AI CHAT
        let currentChatLang = 'en';
        function openSajoChatModal() {
            document.getElementById('sajoChatModal').style.display = 'block';
            let sidebar = document.getElementById('sidebar');
            if(sidebar.classList.contains('active')) toggleSidebar();
        }
        function changeChatLanguage(lang) { currentChatLang = lang; updateQuickChips(lang); }
        function updateQuickChips(lang) {
            let container = document.getElementById('quickChipsContainer');
            let welcomeBubble = document.getElementById('welcomeAiBubble');
            if (lang === 'hi') {
                container.innerHTML = `<div class="chip" onclick="askSajoQuick('ऐप का उपयोग कैसे करें?')">❓ ऐप कैसे उपयोग करें?</div><div class="chip" onclick="askSajoQuick('सेंशन लेटर कैसे स्कैन करें?')">📄 सेंशन लेटर स्कैन</div>`;
                welcomeBubble.innerHTML = "नमस्ते! मैं <b>बिस्वजीत एआई</b> हूँ। आप मुझसे हिंदी में कोई भी सवाल पूछ सकते हैं!";
            } else if (lang === 'bn') {
                container.innerHTML = `<div class="chip" onclick="askSajoQuick('অ্যাপটি কীভাবে ব্যবহার করব?')">❓ অ্যাপ ব্যবহার বিধি</div><div class="chip" onclick="askSajoQuick('কীভাবে ইনভয়েস তৈরি করব?')">📄 ইনভয়েস তৈরি</div>`;
                welcomeBubble.innerHTML = "নমস্কার! আমি <b>বিশ্বজিৎ এআই</b>। আপনি বাংলায় যেকোনো প্রশ্ন করতে পারেন!";
            } else {
                container.innerHTML = `<div class="chip" onclick="askSajoQuick('How do I use this app?')">❓ How do I use this app?</div><div class="chip" onclick="askSajoQuick('How do I scan sanction letters?')">📄 Scan Sanction Letter</div>`;
                welcomeBubble.innerHTML = "Hello! I am <b>Biswajit AI</b>. Ask me anything about billing, app navigation, or upload an invoice above!";
            }
        }
        function askSajoQuick(q) { document.getElementById('chatUserInput').value = q; sendSajoChat(); }
        function sendSajoChat() {
            let inputField = document.getElementById('chatUserInput');
            let query = inputField.value.trim();
            if(!query) return;
            let chatBox = document.getElementById('chatMessagesBox');
            chatBox.innerHTML += `<div class="chat-bubble user">${escapeHtml(query)}</div>`;
            inputField.value = "";
            chatBox.scrollTop = chatBox.scrollHeight;
            setTimeout(() => {
                chatBox.innerHTML += `<div class="chat-bubble ai">${getMultilingualSajoResponse(query, currentChatLang)}</div>`;
                chatBox.scrollTop = chatBox.scrollHeight;
            }, 400);
        }
        function getMultilingualSajoResponse(q, lang) {
            let lower = q.toLowerCase();
            if(lower.includes('code') || lower.includes('pin') || lower.includes('secret') || lower.includes('password') || lower.includes('admin') || lower.includes('1999') || lower.includes('2000538')) {
                if (lang === 'hi') return "क्षमा करें, सुरक्षा कारणों से गोपनीय कोड या पिन साझा नहीं किए जा सकते।";
                if (lang === 'bn') return "দুঃখিত, নিরাপত্তার কারণে গোপন কোড বা পিন জানানো যাবে না।";
                return "Security credentials, access codes, and administrative PINs are confidential.";
            }
            if (lang === 'hi') return "बिस्वजीत एआई आपकी बिलिंग में मदद के लिए तैयार है।";
            if (lang === 'bn') return "বিশ্বজিৎ এআই আপনার বিলিং সংক্রান্ত যেকোনো সাহায্যে প্রস্তুত!";
            return `I am Biswajit AI. Regarding "${escapeHtml(q)}", use the sidebar menu to switch between Invoice Generator, ACH Check Signature, and HYP Stamp & Seal Tool!`;
        }
        function escapeHtml(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

        async function sajoUploadAndConvertInvoice(e) {
            const file = e.target.files[0]; if(!file) return;
            showSajoLoader("Biswajit AI is converting invoice & extracting dealer details...");
            try {
                const worker = await Tesseract.createWorker("eng");
                const { data: { text } } = await worker.recognize(file);
                await worker.terminate();
                const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 2);
                let validLines = lines.filter(l => !/tax\s*invoice|invoice|gstin/i.test(l));
                let gstinMatch = text.match(/\d{2}[A-Z]{5}\d{4}[A-Z]{1}[1-9A-Z]{1}[Z]{1}[0-9A-Z]{1}/i);
                let phoneMatch = text.match(/(?:(?:\+|0{0,2})91[\s-]?)?[6-9]\d{9}/);
                document.getElementById('rev_name').value = validLines[0] ? validLines[0].toUpperCase() : "DIGITAL DEALER";
                document.getElementById('rev_prop').value = "Proprietor / Auth. Signatory";
                document.getElementById('rev_address').value = validLines.slice(1, 4).join(", ") || "West Bengal, India";
                document.getElementById('rev_short_addr').value = "Malda";
                document.getElementById('rev_contact').value = phoneMatch ? phoneMatch[0].replace(/\D/g, '').slice(-10) : "9876543210";
                document.getElementById('rev_gstin').value = gstinMatch ? gstinMatch[0].toUpperCase() : "19DIGITAL0001Z1";
                hideSajoLoader();
                document.getElementById('sajoChatModal').style.display = 'none';
                document.getElementById('dealerReviewModal').style.display = 'block';
            } catch(err) { hideSajoLoader(); alert("❌ Failed to process uploaded invoice."); }
        }

        function confirmAndSaveScannedDealer() {
            const name = document.getElementById('rev_name').value.trim();
            const address = document.getElementById('rev_address').value.trim();
            const contact = document.getElementById('rev_contact').value.trim();
            if(!name || !address || !contact) return alert("Please fill Name, Address, and Contact.");
            const newDealer = {
                id: "DIGI_" + Date.now(), name: name.toUpperCase(),
                prop: document.getElementById('rev_prop').value.trim() || "Proprietor / Auth. Signatory",
                address: address, short_addr: document.getElementById('rev_short_addr').value.trim() || "Malda",
                contact: contact, gstin: document.getElementById('rev_gstin').value.trim() || "N/A"
            };
            let customDealers = JSON.parse(localStorage.getItem("custom_dealers")) || [];
            customDealers.push(newDealer);
            localStorage.setItem("custom_dealers", JSON.stringify(customDealers));
            initDealersList();
            document.getElementById('dealerSelect').value = newDealer.id;
            updateDealerInfo();
            document.getElementById('dealerReviewModal').style.display = 'none';
            switchView('apply');
            alert(`✅ Dealer "${name}" Registered Successfully!`);
        }

        // ACTIVATION & DEALERS
        const KEY_DATABASE = {};
        KEY_DATABASE["IMP-MASTER-9999"] = { limit: 9999, type: "Unlimited Master Key" };
        for(let i = 1; i <= 100; i++) {
            KEY_DATABASE[`IMP10-${String(i).padStart(3,'0')}-${String((i*17)%999).padStart(3,'0')}X`] = { limit: 10, type: "10 Dealers (₹500)" };
        }
        const initialDealers = [
            { id: "skg", name: "SRI KRISHNA GLOBAL", short_addr: "Harishchandrapur, Malda", prop: "Proprietor: N/A", address: "Vill PO:-Harishchandrapur Thanamor, Near Coparative Bank", contact: "9434048196 / 7864012686", gstin: "19AXVPS4018A1Z8" },
            { id: "sonu", name: "M/S SONU ELECTRONICS", short_addr: "Harishchandrapur, Malda", prop: "Proprietor: Tejaswani Sha", address: "Dag No-661, Mouja-128, Harishchandrapur, Malda", contact: "9832916214 / 9073248504", gstin: "19GCQPS0204A1ZQ" },
            { id: "mobsol", name: "MOBILE SOLUTION", short_addr: "H.C.Pur, Malda", prop: "Proprietor: Chinmoy Ghosh", address: "Vill+P.O.- Kushida (School Road), P.S.- H.C.Pur, Dist.- Malda", contact: "9635401252", gstin: "19BUSPG5051N1ZY" },
            { id: "mistore", name: "MI STORE / SAKIB TELECOM", short_addr: "Malda", prop: "Proprietor: Jamiul Aktar", address: "Near H.C.Pur Electric Office, Malda, 732125", contact: "9635667517 / 9734168156", gstin: "19BSHPA3091H2ZR" },
            { id: "mobzone", name: "MOBILE ZONE & ELECTRIC", short_addr: "Chanchal, Malda", prop: "Proprietor: Abdul Kabir", address: "Jalalpur (Near PNB Bank), Chanchal, Malda", contact: "8637384700", gstin: "19CNKPN4726M1ZA" },
            { id: "mishba", name: "MISHBA MOBILE CENTRE", short_addr: "H.C.Pur, Malda", prop: "Proprietor: N/A", address: "Samukha (Near Rail gate) H.C.Pur Dist- Malda", contact: "9733494546", gstin: "19CTDPA9730M1ZC" },
            { id: "srabani", name: "SRABANI MOBILE CENTRE", short_addr: "Harishchandrapur, Malda", prop: "Proprietor: Gopiharan Saha", address: "Opposite Harishchandrapur Post Office, Malda", contact: "8116563137", gstin: "19FQSPS5954Q1Z8" },
            { id: "samim", name: "SAMIM MOBILE CENTRE", short_addr: "H.C.Pur, Malda", prop: "Proprietor: Samim Akhter", address: "Vill. & P.O-Dahua (Near Bisram Ghar) H.C.Pur, Malda", contact: "9734149621 / 7001397843", gstin: "19BTIPA4451K1ZK" },
            { id: "sahil", name: "SAHIL ELECTRONICS", short_addr: "Tulshihata, Malda", prop: "Proprietor: Afajuddin", address: "Bhabanipur Bridge, Tulshihata New Market", contact: "9800022016 / 6294410493", gstin: "19DMPPA3521L1ZU" }
        ];

        let allDealers = [], isDemoMode = false, userAllowedLimit = 0, rowCount = 0;

        window.onload = function() {
            if (!document.getElementById("currentDate")) return;
            const today = new Date();
            if (document.getElementById("currentDate")) if (document.getElementById("currentDate")) document.getElementById("currentDate").value = String(today.getDate()).padStart(2,'0') + "/" + String(today.getMonth()+1).padStart(2,'0') + "/" + today.getFullYear();
            if (document.getElementById("invoiceNo")) if (document.getElementById("invoiceNo")) document.getElementById("invoiceNo").value = "INV-" + Math.floor(100000 + Math.random() * 900000);
            if (document.getElementById("itemBody")) addRow();
        };

        function checkActivation() {
            if (localStorage.getItem("app_activated") === "true" || sessionStorage.getItem("demo_mode") === "true" || isDemoMode) {
                document.getElementById("lockScreen").style.display = "none";
                document.getElementById("appLayout").style.display = "flex";
                userAllowedLimit = parseInt(localStorage.getItem("app_limit")) || (isDemoMode ? 99 : 0);
                initDealersList(); renderDashboardCards(); updateInvoiceWatermark();
            } else {
                document.getElementById("lockScreen").style.display = "flex";
            }
        }
        function activateSoftware() {
            let key = document.getElementById("activationKeyInput").value.trim().toUpperCase();
            if (KEY_DATABASE[key]) {
                localStorage.setItem("app_activated", "true"); localStorage.setItem("app_limit", KEY_DATABASE[key].limit); localStorage.setItem("app_used_key", key);
                alert("🎉 Activation Successful!"); location.reload();
            } else { alert("❌ Invalid Activation Key!"); }
        }
        function startDemoMode() {
            isDemoMode = true; sessionStorage.setItem("demo_mode", "true"); localStorage.setItem("app_used_key", "DEMO-MODE");
            document.getElementById("lockScreen").style.display = "none"; document.getElementById("appLayout").style.display = "flex";
            initDealersList(); renderDashboardCards(); updateInvoiceWatermark();
        }
        function updateInvoiceWatermark() {
            let wmArea = document.getElementById("watermarkArea"), wmText = document.getElementById("watermarkKeyText");
            if(wmArea && wmText) { wmArea.style.display = "block"; wmText.innerText = localStorage.getItem("app_used_key") || "DEMO-MODE"; }
        }
        function openAdminLogin() { document.getElementById("adminLoginModal").style.display = "block"; }
        function verifyAdminCode() {
            if(document.getElementById("adminSecretCode").value === "1999") {
                document.getElementById("adminLoginModal").style.display = "none";
                let html = `<thead><tr><th>Key</th><th>Capacity</th></tr></thead><tbody>`;
                for(let k in KEY_DATABASE) html += `<tr><td><b>${k}</b></td><td>${KEY_DATABASE[k].type}</td></tr>`;
                document.getElementById("adminKeysTable").innerHTML = html + `</tbody>`;
                isSuperAdminSession = true;
                logUserActivity("system", "Super Admin Login", "Super Admin accessed the full activity & user data panel.");
                switchSaTab('keys');
                document.getElementById("adminPanelModal").style.display = "block";
            } else alert("❌ Access Denied!");
        }
        function unlockDealers() {
            let code = prompt("Enter PIN to unlock default dealers:");
            if (code === "2000538") { sessionStorage.setItem("unlocked_dealers", "true"); initDealersList(); alert("Default Dealers Unlocked!"); }
            else if (code !== null) alert("Incorrect PIN!");
        }
        function initDealersList() {
            let customDealers = JSON.parse(localStorage.getItem("custom_dealers")) || [];
            allDealers = [...initialDealers, ...customDealers];
            if (document.getElementById("lockBtn")) document.getElementById("lockBtn").style.display = "none";
            document.getElementById("quotaText").innerText = `(Quota: ${customDealers.length}/${isDemoMode ? 'Demo' : userAllowedLimit})`;
            const select = document.getElementById("dealerSelect"), dashSelect = document.getElementById("dashDealerFilter");
            select.innerHTML = '<option value="">-- Choose a Dealer --</option>'; dashSelect.innerHTML = '<option value="ALL">All Dealers</option>';
            allDealers.forEach(d => { select.appendChild(new Option(d.name, d.id)); dashSelect.appendChild(new Option(d.name, d.id)); });
        }
        function checkQuotaBeforeAdd() {
            if(isDemoMode) return true;
            return true;
        }
        function openDealerModal() { if(checkQuotaBeforeAdd()) document.getElementById("dealerModal").style.display = "block"; }
        function closeDealerModal() { document.getElementById("dealerModal").style.display = "none"; }
        function saveNewDealer() {
            if(!checkQuotaBeforeAdd()) return;
            const name = document.getElementById("new_name").value.trim(), address = document.getElementById("new_address").value.trim(), contact = document.getElementById("new_contact").value.trim();
            if(!name || !address || !contact) return alert("Please fill Name, Address, and Contact.");
            const newDealer = { id: "DLR_" + Date.now(), name: name.toUpperCase(), prop: document.getElementById("new_prop").value.trim() ? "Proprietor: " + document.getElementById("new_prop").value.trim() : "Proprietor / Auth. Signatory", address, short_addr: document.getElementById("new_short_addr").value.trim() || "Location", contact, gstin: document.getElementById("new_gstin").value.trim() || "N/A" };
            let cd = JSON.parse(localStorage.getItem("custom_dealers")) || []; cd.push(newDealer); localStorage.setItem("custom_dealers", JSON.stringify(cd));
            initDealersList(); if (document.getElementById("dealerSelect")) document.getElementById("dealerSelect").value = newDealer.id; updateDealerInfo(); closeDealerModal(); alert("New Dealer added!");
        }

        // DASHBOARD & OCR
        function setDashTab(t) {
            document.querySelectorAll('.dash-tab').forEach(el => el.classList.remove('active'));
            document.getElementById('tab-' + t).classList.add('active');
            document.getElementById('dashSearchInput').style.display = t === 'SEARCH' ? 'block' : 'none';
            document.getElementById('dashDateFilter').style.display = t === 'SEARCH' ? 'none' : 'block';
            document.getElementById('dashDealerFilter').style.display = t === 'SEARCH' ? 'none' : 'block';
            if(t !== 'SEARCH') document.getElementById('dashSearchInput').value = "";
            renderDashboardCards();
        }
        function renderDashboardCards() {
            let arr = Object.values(JSON.parse(localStorage.getItem("saved_invoices_history")) || {}).sort((a,b) => b.timestamp - a.timestamp);
            let df = document.getElementById("dashDealerFilter")?.value || "", dtf = document.getElementById("dashDateFilter")?.value || "", sf = (document.getElementById("dashSearchInput")?.value || "").toLowerCase(), html = "";
            arr.forEach(d => {
                if(df !== "ALL" && d.dealerId !== df) return;
                if(dtf) { let p = d.currentDate.split('/'); if(p.length===3 && `${p[2]}-${p[1]}-${p[0]}` !== dtf) return; }
                if(sf && !d.invoiceNo.toLowerCase().includes(sf)) return;
                html += `<div class="dash-card"><div class="card-group"><span class="card-label">Invoice Ref No.</span><span class="card-value">${d.invoiceNo}</span></div><div class="card-group"><span class="card-label">Date</span><span class="card-value">${d.currentDate}</span></div><div class="card-group"><span class="card-label">Dealership Name</span><span class="card-value">${d.dealerName}</span></div><div class="card-group"><span class="card-label">Customer Name</span><span class="card-value large">${d.customerName}</span></div><div class="card-group"><span class="card-label">Finance / Total Amt</span><span class="card-value">₹ ${d.totalAmount}</span></div><div class="card-group"><span class="card-label">Stage</span><span class="card-value" style="color:var(--success-green); font-weight:bold;">SUBMITTED</span></div><div class="card-actions"><button style="background:var(--primary-blue);" onclick="openInvoiceForEdit('${d.invoiceNo}')">✏️ EDIT & VIEW</button><button style="background:#dc3545;" onclick="openInvoiceForPdf('${d.invoiceNo}')">📥 DOWNLOAD PDF</button></div></div>`;
            });
            if (document.getElementById("dashCardsContainer")) document.getElementById("dashCardsContainer").innerHTML = html || "<div style='text-align:center; padding:30px; color:#888; font-weight:bold;'>No System Invoices Found. Add from Apply Tab.</div>";
        }
        async function runSanctionLetterOCR() {
            const file = document.getElementById('sanctionLetterInput').files[0];
            if(!file) return alert("Please select a Sanction Letter image first.");
            showSajoLoader("Biswajit AI is analyzing sanction letter...");
            try {
                const worker = await Tesseract.createWorker("eng");
                const { data: { text } } = await worker.recognize(file);
                await worker.terminate();
                let nameMatch = text.match(/Customer\s*Name\s*[:\-]\s*([^\n\r]+)/i) || text.match(/our\s*Customer\s+([A-Z\s]+)\.\s*Pursuant/i);
                let custName = nameMatch ? nameMatch[1].replace(/Mobile\s*Number.*$/i, '').replace(/Phone.*$/i, '').trim() : "";
                let mobMatch = text.match(/Mobile\s*Number\s*[:\-]\s*([0-9]{10})/i) || text.match(/([6-9]\d{9})/);
                let addrMatch = text.match(/Customer\s*Address\s*[:\-]\s*([^\n\r]+(?:\r?\n[^\n\r]+)*)/i);
                let brandMatch = text.match(/Product\s*Brand\s*[:\-]\s*([^\n\r]+)/i);
                let modelMatch = text.match(/Product\s*Model\s*[:\-]\s*([^\n\r]+)/i);
                let costMatch = text.match(/A\.Product\s*Cost\s*([0-9]+)/i) || text.match(/Product\s*Cost[^\d]*([0-9]+)/i);
                let dpMatch = text.match(/E\.Total\s*Amount\s*to\s*be\s*collected[^\d]*([0-9]+)/i) || text.match(/Total\s*Amount\s*to\s*be\s*collected[^\d]*([0-9]+)/i);
                let loanMatch = text.match(/(?:Sub-Sanction\s*Letter|Loan\s*ID|Ref|Agreement)[^\w]*([A-Z0-9\/\-]+)/i) || text.match(/(TVS\/[A-Z0-9\/\-]+)/i) || text.match(/(3209CD[0-9]+)/i);
                let rawLoan = loanMatch ? loanMatch[1].trim() : "3209CD" + Math.floor(100000 + Math.random() * 900000);
                let imeiMatch = text.match(/IMEI(?:\s*\/\s*Serial(?:\s*No)?)?\s*[:\-]\s*([A-Z0-9]+)/i);
                document.getElementById('prevLoanId').value = "WB" + rawLoan.replace(/^.*?(?:TVS\/CDL\/DO\/)/i, '').replace(/[^A-Z0-9]/gi, '').toUpperCase().replace(/^WB/, '');
                document.getElementById('prevCustName').value = custName;
                document.getElementById('prevCustMob').value = mobMatch ? mobMatch[1].trim() : "";
                document.getElementById('prevCustAddr').value = addrMatch ? addrMatch[1].replace(/\s+/g, ' ').trim() : "";
                document.getElementById('prevProductModel').value = `${brandMatch ? brandMatch[1].trim() : "VIVO"} - ${modelMatch ? modelMatch[1].trim() : ""}`.trim();
                document.getElementById('prevImei').value = imeiMatch ? imeiMatch[1].trim() : "";
                document.getElementById('prevProductRate').value = costMatch ? costMatch[1].trim() : "0";
                document.getElementById('prevDpAmount').value = dpMatch ? dpMatch[1].trim() : "";
                hideSajoLoader();
                document.getElementById('sanctionPreviewModal').style.display = 'block';
            } catch(err) { hideSajoLoader(); alert("❌ Biswajit AI Scan failed."); }
        }
        function applySanctionDataToInvoice() {
            let loanId = (document.getElementById('prevLoanId')?.value || '').trim();
            let name = (document.getElementById('prevCustName')?.value || '').trim();
            let mob = (document.getElementById('prevCustMob')?.value || '').trim();
            let addr = (document.getElementById('prevCustAddr')?.value || '').trim();
            let product = (document.getElementById('prevProductModel')?.value || '').trim();
            let imei = (document.getElementById('prevImei')?.value || '').trim();
            let rate = (document.getElementById('prevProductRate')?.value || '').trim();
            let dp = (document.getElementById('prevDpAmount')?.value || '').trim();
            if (name || addr || mob || loanId) {
                const cd = document.getElementById('customerDetails');
                if (cd) cd.value = `Loan ID: ${loanId}\nCustomer Name: ${name}\nMobile Number: ${mob}\nCustomer Address: ${addr}`;
            }
            if (dp) {
                const dpEl = document.getElementById('dpAmount');
                const tvsEl = document.getElementById('tvsToggle');
                if (dpEl) dpEl.value = dp;
                if (tvsEl) { tvsEl.checked = true; if (typeof toggleTVSStamp === 'function') toggleTVSStamp(); }
            }
            let desc = imei ? (product ? `${product}\nIMEI / Serial: ${imei}` : `IMEI / Serial: ${imei}`) : product;
            let firstRow = document.querySelector("#itemBody tr");
            if (firstRow) {
                if (desc && firstRow.querySelector("textarea")) firstRow.querySelector("textarea").value = desc;
                if (rate && firstRow.querySelector(".rate")) firstRow.querySelector(".rate").value = rate;
            }
            if (typeof calculateTotal === 'function') calculateTotal();
            const modal = document.getElementById('sanctionPreviewModal');
            if (modal) { modal.style.display = 'none'; }
            alert("✅ Applied successfully!");
        }
        async function runAI_OCR() {
            const file = document.getElementById('ocrImageInput').files[0]; if(!file) return alert("Select an image.");
            const statusText = document.getElementById('ocrStatus'), pFill = document.getElementById('ocrProgressFill');
            statusText.innerText = "⏳ Biswajit AI initializing..."; document.getElementById('ocrProgressBg').style.display = "block";
            try {
                const worker = await Tesseract.createWorker("eng", 1, { logger: m => { if (m.status === 'recognizing text') pFill.style.width = Math.round(m.progress * 100) + "%"; } });
                const { data: { text } } = await worker.recognize(file); await worker.terminate();
                const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 2);
                let validLines = lines.filter(l => !/tax\s*invoice|invoice|gstin/i.test(l));
                let g = text.match(/\d{2}[A-Z]{5}\d{4}[A-Z]{1}[1-9A-Z]{1}[Z]{1}[0-9A-Z]{1}/i), p = text.match(/(?:(?:\+|0{0,2})91[\s-]?)?[6-9]\d{9}/);
                if(g) document.getElementById('new_gstin').value = g[0].toUpperCase();
                if(p) document.getElementById('new_contact').value = p[0].replace(/\D/g, '').slice(-10);
                if(validLines.length > 0) document.getElementById('new_name').value = validLines[0];
                document.getElementById('new_address').value = validLines.slice(1, 5).join(", ");
                statusText.style.color = "green"; statusText.innerText = "✅ Extraction Complete!";
            } catch (e) { statusText.style.color = "red"; statusText.innerText = "❌ Scan Failed."; }
        }
        function exportDealersExcel() {
            let cd = JSON.parse(localStorage.getItem("custom_dealers")) || [];
            if(cd.length === 0) return alert("Empty Custom DB");
            XLSX.writeFile(XLSX.utils.book_append_sheet(XLSX.utils.book_new(), XLSX.utils.json_to_sheet(cd), "Dealers"), "DB.xlsx");
        }
        function importDealersExcel(e) {
            let file = e.target.files[0]; if(!file) return;
            let reader = new FileReader();
            reader.onload = function(evt) {
                let wb = XLSX.read(new Uint8Array(evt.target.result), {type: 'array'});
                let json = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
                let cd = JSON.parse(localStorage.getItem("custom_dealers")) || [];
                json.forEach((row, idx) => {
                    if(cd.length < userAllowedLimit && row.name) cd.push({id: "IMP_"+Date.now()+"_"+idx, name: String(row.name).toUpperCase(), prop: row.prop||"", address: row.address||"", short_addr: row.short_addr||"", contact: row.contact||"", gstin: row.gstin||""});
                });
                localStorage.setItem("custom_dealers", JSON.stringify(cd)); initDealersList(); alert("Imported!");
            }; reader.readAsArrayBuffer(file);
        }

        // INVOICE CORE & DRAGGABLE TVS STAMP
        const tvsStamp = document.getElementById('tvsStampBox');
        let isDragging = false, offX = 0, offY = 0;
        function startDrag(x, y) { isDragging = true; const r = tvsStamp.getBoundingClientRect(); offX = x - r.left; offY = y - r.top; }
        function moveDrag(x, y) {
            if (!isDragging) return;
            const c = document.getElementById('invoiceArea').getBoundingClientRect();
            tvsStamp.style.left = Math.max(0, Math.min(x - c.left - offX, c.width - tvsStamp.offsetWidth)) + 'px';
            tvsStamp.style.top = Math.max(0, Math.min(y - c.top - offY, c.height - tvsStamp.offsetHeight)) + 'px';
            tvsStamp.style.right = 'auto';
        }
        tvsStamp?.addEventListener('mousedown', e => { if (e.target.tagName !== 'INPUT') startDrag(e.clientX, e.clientY); });
        document.addEventListener('mousemove', e => { if (isDragging) { e.preventDefault(); moveDrag(e.clientX, e.clientY); } });
        document.addEventListener('mouseup', () => isDragging = false);
        tvsStamp?.addEventListener('touchstart', e => { if (e.target.tagName !== 'INPUT' && e.touches.length === 1) startDrag(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
        document.addEventListener('touchmove', e => { if (isDragging && e.touches.length === 1) { e.preventDefault(); moveDrag(e.touches[0].clientX, e.touches[0].clientY); } }, { passive: false });
        document.addEventListener('touchend', () => isDragging = false);

        function toggleTVSStamp() { document.getElementById("tvsStampBox").style.display = document.getElementById("tvsToggle").checked ? "block" : "none"; }
        function updateDealerInfo() {
            const d = allDealers.find(x => x.id === document.getElementById("dealerSelect")?.value || "");
            if (d) {
                document.getElementById("h_name").innerText = d.name; document.getElementById("h_address").innerText = d.address; document.getElementById("h_contact").innerText = d.contact; document.getElementById("h_gstin").innerText = d.gstin;
                document.getElementById("dealerStampBox").style.display = "block"; document.getElementById("auth_name_fallback").style.display = "none";
                document.getElementById("ds_name").innerText = d.name; document.getElementById("ds_addr").innerText = d.short_addr; document.getElementById("ds_prop").innerText = d.prop;
            } else { document.getElementById("dealerStampBox").style.display = "none"; document.getElementById("auth_name_fallback").style.display = "block"; }
        }
        function addRow() {
            rowCount++;
            const tr = document.createElement("tr");
            tr.innerHTML = `<td class="col-sno text-center">${rowCount}</td><td class="col-desc"><textarea class="print-input" placeholder="Item description (Model, IMEI, HSN)..."></textarea></td><td class="col-qty"><input type="number" value="1" min="1" class="qty print-input text-center" oninput="calculateTotal()"></td><td class="col-rate"><input type="number" value="0" min="0" class="rate print-input text-right" oninput="calculateTotal()"></td><td class="col-amt amount">0.00</td>`;
            document.getElementById("itemBody").appendChild(tr);
        }
        function calculateTotal() {
            const isInc = document.getElementById("inclusiveGst").checked, gstRate = parseFloat(document.getElementById("gstRate").value), div = 1 + (gstRate/100);
            let taxVal = 0;
            document.querySelectorAll("#itemBody tr").forEach(row => {
                let amt = (parseFloat(row.querySelector(".qty").value)||0) * (isInc ? ((parseFloat(row.querySelector(".rate").value)||0)/div) : (parseFloat(row.querySelector(".rate").value)||0));
                row.querySelector(".amount").innerText = amt.toFixed(2); taxVal += amt;
            });
            document.getElementById("subTotal").innerText = taxVal.toFixed(2);
            let cgst = gstRate > 0 ? taxVal * ((gstRate/2)/100) : 0, sgst = cgst;
            document.getElementById("cgstPerc").innerText = document.getElementById("sgstPerc").innerText = gstRate > 0 ? gstRate/2 : "0";
            document.getElementById("cgstAmt").innerText = cgst.toFixed(2); document.getElementById("sgstAmt").innerText = sgst.toFixed(2);
            let raw = taxVal + cgst + sgst;
            document.getElementById("roundOff").innerText = (Math.round(raw) - raw).toFixed(2);
            if (document.getElementById("grandTotal")) document.getElementById("grandTotal").innerText = Math.round(raw).toFixed(2);
            document.getElementById("wordsText").innerText = "Rupees " + inWords(Math.round(raw));
        }
        function inWords(num) {
            num = parseInt(num, 10) || 0;
            if (num === 0) return 'Zero Only';
            let a = ['','One ','Two ','Three ','Four ','Five ','Six ','Seven ','Eight ','Nine ','Ten ','Eleven ','Twelve ','Thirteen ','Fourteen ','Fifteen ','Sixteen ','Seventeen ','Eighteen ','Nineteen '];
            let b = ['', '', 'Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
            let s = num.toString();
            if (s.length > 9) return 'Overflow';
            let n = ('000000000' + s).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
            if (!n) return 'Zero Only';
            let str = '';
            str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
            str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
            str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
            str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
            str += (n[5] != 0) ? ((str !== '' ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) + 'Only') : 'Only';
            return str.trim();
        }
        function saveInvoice() {
            const invNo = document.getElementById("invoiceNo")?.value || ""; if(!invNo) return alert("Need Invoice No!");
            showSajoLoader("Saving ledger entry...");
            setTimeout(() => {
                let db = JSON.parse(localStorage.getItem("saved_invoices_history")) || {}, items = [];
                document.querySelectorAll("#itemBody tr").forEach(r => items.push({ desc: r.querySelector("textarea").value, qty: r.querySelector(".qty").value, rate: r.querySelector(".rate").value }));
                db[invNo] = { timestamp: Date.now(), currentDate: document.getElementById("currentDate")?.value || "", invoiceNo: invNo, customerName: document.getElementById("customerDetails").value.split('\n')[0]||"Unknown", customerDetails: document.getElementById("customerDetails").value, dealerId: document.getElementById("dealerSelect")?.value || "", dealerName: allDealers.find(d=>d.id===document.getElementById("dealerSelect")?.value || "")?.name||"N/A", totalAmount: document.getElementById("grandTotal")?.innerText || "0.00", gstRate: document.getElementById("gstRate").value, inclusiveGst: document.getElementById("inclusiveGst").checked, tvsToggle: document.getElementById("tvsToggle").checked, dpAmount: document.getElementById("dpAmount").value, items };
                localStorage.setItem("saved_invoices_history", JSON.stringify(db));
                hideSajoLoader(); alert("Saved successfully!"); renderDashboardCards();
            }, 300);
        }
        function openHistoryModal() {
            document.getElementById("historyModal").style.display = "block";
            let arr = Object.values(JSON.parse(localStorage.getItem("saved_invoices_history")) || {}).sort((a,b)=>b.timestamp-a.timestamp);
            let h = `<thead><tr><th>Date</th><th>Inv No</th><th>Customer</th><th>Dealer</th><th>Total</th><th>Action</th></tr></thead><tbody>`;
            if(arr.length===0) h+=`<tr><td colspan="6">No Records</td></tr>`;
            arr.forEach(d => { h+=`<tr><td>${d.currentDate}</td><td><b>${d.invoiceNo}</b></td><td>${d.customerName}</td><td>${d.dealerName}</td><td>₹ ${d.totalAmount}</td><td><button style="background:var(--primary-blue); color:white; border:none; padding:4px 8px; border-radius:3px;" onclick="loadInvoice('${d.invoiceNo}'); closeHistoryModal(); switchView('apply');">Load</button></td></tr>`; });
            document.getElementById("historyTable").innerHTML = h + `</tbody>`;
        }
        function closeHistoryModal() { document.getElementById("historyModal").style.display = "none"; }
        function loadInvoice(inv) {
            let data = (JSON.parse(localStorage.getItem("saved_invoices_history")) || {})[inv];
            if(!data) return;
            if (document.getElementById("dealerSelect")) document.getElementById("dealerSelect").value = data.dealerId || ""; updateDealerInfo();
            document.getElementById("gstRate").value=data.gstRate; document.getElementById("inclusiveGst").checked=data.inclusiveGst;
            document.getElementById("customerDetails").value=data.customerDetails; if (document.getElementById("invoiceNo")) document.getElementById("invoiceNo").value = data.invoiceNo || "";
            if (document.getElementById("currentDate")) document.getElementById("currentDate").value = data.currentDate || ""; document.getElementById("tvsToggle").checked=data.tvsToggle;
            toggleTVSStamp(); document.getElementById("dpAmount").value=data.dpAmount;
            document.getElementById("itemBody").innerHTML=""; rowCount=0;
            (data.items||[]).forEach(i => { if (document.getElementById("itemBody")) addRow(); let tr=document.getElementById("itemBody").lastElementChild; tr.querySelector("textarea").value=i.desc; tr.querySelector(".qty").value=i.qty; tr.querySelector(".rate").value=i.rate; });
            calculateTotal();
        }
        function downloadCurrentAsPDF() {
            updateInvoiceWatermark(); showSajoLoader("Generating single-page A4 PDF...");
            setTimeout(() => {
                html2pdf().set({ margin: 0, filename: (document.getElementById('invoiceNo').value || 'Invoice') + '.pdf', image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } }).from(document.getElementById('invoiceArea')).save().then(() => hideSajoLoader());
            }, 300);
        }
        function loadAndDownloadPDF(invNo) { loadInvoice(invNo); setTimeout(() => downloadCurrentAsPDF(), 400); }

        // ==========================================
        // ACH CHECK SIGNATURE (NACH SIGNER)
        // ==========================================
        if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
        let achPdfDoc = null;
        const achCanvas = document.getElementById('achPdfCanvas'), achCtx = achCanvas ? achCanvas.getContext('2d') : null;
        function resetAchUpload() {
            document.getElementById('achWorkspaceArea').style.display = 'none';
            document.getElementById('achUploadBox').style.display = 'block';
            document.getElementById('achPdfFile').value = '';
            document.getElementById('achFileNameDisplay').textContent = 'No file chosen';
        }
        document.getElementById('achPdfFile')?.addEventListener('change', function(e) {
            const file = e.target.files[0]; if (!file) return;
            document.getElementById('achFileNameDisplay').textContent = 'Selected: ' + file.name;
            if (file.type === 'application/pdf') {
                const reader = new FileReader();
                reader.onload = function() {
                    pdfjsLib.getDocument(new Uint8Array(this.result)).promise.then(pdf => {
                        achPdfDoc = pdf;
                        achPdfDoc.getPage(1).then(page => {
                            const vp = page.getViewport({ scale: 2.5 });
                            achCanvas.height = vp.height; achCanvas.width = vp.width;
                            page.render({ canvasContext: achCtx, viewport: vp });
                        });
                        document.getElementById('achUploadBox').style.display = 'none';
                        document.getElementById('achWorkspaceArea').style.display = 'block';
                    });
                };
                reader.readAsArrayBuffer(file);
            } else alert('Please select a valid PDF file.');
        });
        function updateAchSignatures() {
            const val = document.getElementById('achSignerName').value, size = document.getElementById('achFontSizeRange').value + 'px';
            document.querySelectorAll('.ach-sig-box').forEach(b => { b.innerText = val; b.style.fontSize = size; });
        }
        let achActive = null, achSX, achSY, achIL, achIT;
        document.querySelectorAll('.ach-sig-box').forEach(box => {
            box.addEventListener('pointerdown', e => {
                achActive = box; achSX = e.clientX; achSY = e.clientY;
                const r = box.getBoundingClientRect(), wr = document.getElementById('achCanvasWrap').getBoundingClientRect();
                achIL = r.left - wr.left; achIT = r.top - wr.top; box.setPointerCapture(e.pointerId); e.preventDefault();
            });
            box.addEventListener('pointermove', e => {
                if (!achActive) return;
                const w = document.getElementById('achCanvasWrap');
                box.style.left = ((achIL + (e.clientX - achSX)) / w.clientWidth) * 100 + '%';
                box.style.top = ((achIT + (e.clientY - achSY)) / w.clientHeight) * 100 + '%';
            });
            box.addEventListener('pointerup', e => { achActive = null; box.releasePointerCapture(e.pointerId); });
        });
        function downloadAchPhoto() {
            const boxes = document.querySelectorAll('.ach-sig-box'); boxes.forEach(b => b.style.border = 'none');
            const wr = document.getElementById('achCanvasWrap').getBoundingClientRect(), cv = parseInt(document.getElementById('achCropMargin').value);
            const cx = (cv/100)*(achCanvas.width*0.08), cy = (cv/100)*(achCanvas.height*0.05), tw = achCanvas.width - cx*2, th = achCanvas.height - cy*2;
            const fc = document.createElement('canvas'); fc.width = tw; fc.height = th; const fx = fc.getContext('2d');
            fx.save(); fx.translate(tw/2, th/2); fx.rotate(-0.007); fx.translate(-tw/2, -th/2);
            fx.drawImage(achCanvas, cx, cy, tw, th, 0, 0, tw, th);
            boxes.forEach(box => {
                const br = box.getBoundingClientRect(), rx = ((br.left - wr.left)/wr.width*achCanvas.width)-cx, ry = ((br.top - wr.top + 12)/wr.height*achCanvas.height)-cy;
                const sf = parseInt(window.getComputedStyle(box).fontSize)*(achCanvas.width/wr.width);
                fx.save(); fx.font = `400 ${sf}px 'Reenie Beanie', cursive`; fx.fillStyle = '#0c2340'; fx.translate(rx, ry);
                fx.rotate(box.id==='achSig1'?-0.02:box.id==='achSig2'?0.008:-0.012); fx.fillText(box.innerText, 0, 0); fx.restore();
            });
            fx.restore();
            boxes.forEach(b => b.style.border = '1px dashed rgba(0,115,192,0.7)');
            const a = document.createElement('a'); a.download = 'NACH_Signed_' + (document.getElementById('achSignerName').value.trim()||'Form') + '.png'; a.href = fc.toDataURL('image/png', 1.0); a.click();
        }
        function saveAchToMemory() {
            const rec = { id: Date.now(), name: document.getElementById('achSignerName').value, date: new Date().toLocaleString(), s1: document.getElementById('achSig1').style.cssText, s2: document.getElementById('achSig2').style.cssText, s3: document.getElementById('achSig3').style.cssText };
            let v = JSON.parse(localStorage.getItem('ach_memory_vault') || '[]'); v.unshift(rec); if(v.length>100) v.pop();
            localStorage.setItem('ach_memory_vault', JSON.stringify(v)); alert('✅ Saved to ACH Memory Vault!');
        }
        function openAchVault() {
            const v = JSON.parse(localStorage.getItem('ach_memory_vault') || '[]');
            document.getElementById('achVaultList').innerHTML = v.length===0 ? '<p style="font-size:12px; color:#666;">No saved records found.</p>' : v.map((item, i) => `<div class="ach-vault-item"><span><b>#${i+1}</b> - ${item.name}<br><small>${item.date}</small></span><button class="btn btn-blue" style="flex:0; min-width:60px; padding:5px 8px;" onclick="loadAchFromVault(${item.id})">Load</button></div>`).join('');
            document.getElementById('achVaultModal').style.display = 'block';
        }
        function loadAchFromVault(id) {
            const f = (JSON.parse(localStorage.getItem('ach_memory_vault') || '[]')).find(i => i.id === id);
            if(f) { document.getElementById('achSignerName').value = f.name; document.getElementById('achSig1').style.cssText = f.s1; document.getElementById('achSig2').style.cssText = f.s2; document.getElementById('achSig3').style.cssText = f.s3; updateAchSignatures(); document.getElementById('achVaultModal').style.display = 'none'; alert('🔄 Loaded!'); }
        }

        // ==========================================
        // HYP STAMP & SEAL TOOL (NO QR / NO LOCK)
        // ==========================================
        let hypHistory = [], hypHistIdx = -1, hypApplying = false;

        function hypGetState() {
            return {
                dpAmount: document.getElementById('hypDpInput').value,
                tvsSize: document.getElementById('hypTvsSize').value,
                tvsScale: document.getElementById('hypTvsScale').value,
                tvsRotate: document.getElementById('hypTvsRotate').value,
                tvsTop: document.getElementById('hypTvsSeal').style.top,
                tvsLeft: document.getElementById('hypTvsSeal').style.left,
                tvsVisible: document.getElementById('hypToggleTvs').checked,
                shopName: document.getElementById('hypShopNameInput').value,
                signText: document.getElementById('hypSignInput').value,
                hwSign: document.getElementById('hypHwSignInput').value,
                dealerSize: document.getElementById('hypDealerSize').value,
                dealerScale: document.getElementById('hypDealerScale').value,
                dealerRotate: document.getElementById('hypDealerRotate').value,
                dealerTop: document.getElementById('hypDealerSeal').style.top,
                dealerLeft: document.getElementById('hypDealerSeal').style.left,
                dealerVisible: document.getElementById('hypToggleDealer').checked,
                removeBorder: document.getElementById('hypRemoveBorder').checked
            };
        }
        function hypSaveState() {
            if (hypApplying) return;
            hypHistory = hypHistory.slice(0, hypHistIdx + 1);
            hypHistory.push(hypGetState());
            hypHistIdx = hypHistory.length - 1;
            hypUpdateUndoRedo();
        }
        function hypApplyState(s) {
            hypApplying = true;
            document.getElementById('hypDpInput').value = s.dpAmount;
            document.getElementById('hypTvsSize').value = s.tvsSize;
            document.getElementById('hypTvsScale').value = s.tvsScale;
            document.getElementById('hypTvsRotate').value = s.tvsRotate;
            document.getElementById('hypTvsSeal').style.top = s.tvsTop;
            document.getElementById('hypTvsSeal').style.left = s.tvsLeft;
            document.getElementById('hypToggleTvs').checked = s.tvsVisible;
            document.getElementById('hypTvsSeal').style.display = s.tvsVisible ? 'flex' : 'none';
            document.getElementById('hypShopNameInput').value = s.shopName;
            document.getElementById('hypSignInput').value = s.signText;
            document.getElementById('hypHwSignInput').value = s.hwSign;
            document.getElementById('hypDealerSize').value = s.dealerSize;
            document.getElementById('hypDealerScale').value = s.dealerScale;
            document.getElementById('hypDealerRotate').value = s.dealerRotate;
            document.getElementById('hypDealerSeal').style.top = s.dealerTop;
            document.getElementById('hypDealerSeal').style.left = s.dealerLeft;
            document.getElementById('hypToggleDealer').checked = s.dealerVisible;
            document.getElementById('hypDealerSeal').style.display = s.dealerVisible ? 'flex' : 'none';
            document.getElementById('hypRemoveBorder').checked = s.removeBorder;
            hypUpdateTvs(); hypUpdateDealer();
            hypApplying = false;
        }
        function hypUndoAction() { if(hypHistIdx > 0) { hypHistIdx--; hypApplyState(hypHistory[hypHistIdx]); hypUpdateUndoRedo(); } }
        function hypRedoAction() { if(hypHistIdx < hypHistory.length - 1) { hypHistIdx++; hypApplyState(hypHistory[hypHistIdx]); hypUpdateUndoRedo(); } }
        function hypUpdateUndoRedo() {
            document.getElementById('hypUndoBtn').disabled = hypHistIdx <= 0;
            document.getElementById('hypRedoBtn').disabled = hypHistIdx >= hypHistory.length - 1;
        }
        function hypPopulateHistory() {
            const sel = document.getElementById('hypHistorySelect');
            let bills = JSON.parse(localStorage.getItem('hypSavedBillsMemory') || '[]');
            sel.innerHTML = '<option value="">Saved Bills (Last 10)</option>';
            bills.forEach((b, i) => sel.appendChild(new Option(`${b.title} [${b.date}]`, i)));
        }
        function hypLoadFromHistory(idx) {
            if (idx === "") return;
            let bills = JSON.parse(localStorage.getItem('hypSavedBillsMemory') || '[]');
            if (bills[idx]) { hypApplyState(bills[idx].data); hypSaveState(); }
        }
        document.getElementById('hypImageUpload')?.addEventListener('change', e => {
            const file = e.target.files[0]; if (!file) return;
            const r = new FileReader();
            r.onload = ev => { document.getElementById('hypMainImage').src = ev.target.result; hypSaveState(); };
            r.readAsDataURL(file);
        });
        function hypUpdateTvs() {
            const dp = document.getElementById('hypDpInput').value, sz = document.getElementById('hypTvsSize').value, sc = document.getElementById('hypTvsScale').value, rt = document.getElementById('hypTvsRotate').value;
            document.getElementById('hypTvsDpDisplay').innerText = dp;
            document.getElementById('hypTvsSizeVal').innerText = sz;
            document.getElementById('hypTvsScaleVal').innerText = sc;
            document.getElementById('hypTvsRotateVal').innerText = rt;
            const box = document.getElementById('hypTvsSeal');
            box.style.fontSize = sz + 'px'; box.style.transform = `scale(${sc}) rotate(${rt}deg)`; box.style.transformOrigin = 'center center';
        }
        function hypUpdateDealer() {
            const sn = document.getElementById('hypShopNameInput').value, st = document.getElementById('hypSignInput').value, hw = document.getElementById('hypHwSignInput').value;
            const sz = document.getElementById('hypDealerSize').value, sc = document.getElementById('hypDealerScale').value, rt = document.getElementById('hypDealerRotate').value, rb = document.getElementById('hypRemoveBorder').checked;
            document.getElementById('hypShopNameDisplay').innerText = sn;
            document.getElementById('hypSignDisplay').innerText = st;
            document.getElementById('hypHwSignDisplay').innerText = hw;
            document.getElementById('hypDealerSizeVal').innerText = sz;
            document.getElementById('hypDealerScaleVal').innerText = sc;
            document.getElementById('hypDealerRotateVal').innerText = rt;
            const box = document.getElementById('hypDealerSeal');
            box.style.fontSize = sz + 'px'; box.style.transform = `scale(${sc}) rotate(${rt}deg)`; box.style.transformOrigin = 'center center';
            box.style.border = rb ? 'none' : '1.5px solid #154c79';
            document.getElementById('hypDealerDivider').style.display = rb ? 'none' : 'block';
        }
        function hypToggleSeal(id) {
            const el = document.getElementById(id), cb = document.getElementById(id === 'hypTvsSeal' ? 'hypToggleTvs' : 'hypToggleDealer');
            el.style.display = cb.checked ? 'flex' : 'none'; hypSaveState();
        }
        document.querySelectorAll('.hyp-draggable').forEach(elm => {
            let drag = false, sx, sy, il, it;
            elm.addEventListener('pointerdown', e => { drag = true; sx = e.clientX; sy = e.clientY; il = elm.offsetLeft; it = elm.offsetTop; elm.setPointerCapture(e.pointerId); e.stopPropagation(); });
            elm.addEventListener('pointermove', e => { if (!drag) return; elm.style.left = (il + (e.clientX - sx)) + 'px'; elm.style.top = (it + (e.clientY - sy)) + 'px'; });
            elm.addEventListener('pointerup', e => { if (drag) { drag = false; hypSaveState(); } try { elm.releasePointerCapture(e.pointerId); } catch(err) {} });
        });
        function hypDownloadFinalImage() {
            const st = hypGetState();
            let bills = JSON.parse(localStorage.getItem('hypSavedBillsMemory') || '[]');
            bills.unshift({ title: `DP: ₹${st.dpAmount} (${st.shopName})`, date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), data: st });
            if (bills.length > 10) bills.pop();
            localStorage.setItem('hypSavedBillsMemory', JSON.stringify(bills));
            hypPopulateHistory();
                cmInit();
            html2canvas(document.getElementById('hypCaptureArea'), { useCORS: true, scale: 2 }).then(c => {
                const a = document.createElement('a'); a.download = `sealed-bill-${Date.now()}.png`; a.href = c.toDataURL('image/png'); a.click();
            }).catch(() => alert('Download failed, please try again.'));
        }

        // ==========================================
        // COLLECT MASTER (UPI PAYMENT GATEWAY)
        // ==========================================
        let cmActiveUpiUri = "", cmLogoBase64 = localStorage.getItem('cm_custom_logo') || "", cmQr = null, cmHistQr = null;

        function cmInit() {
            if (window.QRious) {
                cmQr = new QRious({ element: document.getElementById('cmQrCanvas'), size: 400, level: 'H' });
                cmHistQr = new QRious({ element: document.getElementById('cmHistQrCanvas'), size: 320, level: 'H' });
            }
            if (document.getElementById('cmMetricImpressions')) document.getElementById('cmMetricImpressions').textContent = parseInt(localStorage.getItem('cm_impressions') || '0', 10);
            let profiles = JSON.parse(localStorage.getItem('cm_profiles') || '[]');
            if (profiles.length === 0) {
                profiles = [{ id: '1', name: 'MOBILE AND MORE', upi: 'mobileandmoreshop@axl', agent: 'Rahul Verma' }];
                localStorage.setItem('cm_profiles', JSON.stringify(profiles));
            }
            cmRenderProfiles(profiles);
            if (cmLogoBase64) cmSetLogoUI(cmLogoBase64);
            cmRenderHistory();
        }
        function cmToggleVpaVisibility() {
            const inp = document.getElementById('cmUpiId'), btn = document.getElementById('cmVpaEyeBtn');
            inp.type = inp.type === 'password' ? 'text' : 'password';
            btn.textContent = inp.type === 'password' ? '🙈' : '👁️';
        }
        function cmHandleLogoUpload(e) {
            const file = e.target.files[0]; if (!file) return;
            if (file.size > 2 * 1024 * 1024) return alert('Please select an image smaller than 2MB');
            const r = new FileReader();
            r.onload = ev => { cmLogoBase64 = ev.target.result; localStorage.setItem('cm_custom_logo', cmLogoBase64); cmSetLogoUI(cmLogoBase64); };
            r.readAsDataURL(file);
        }
        function cmSetLogoUI(src) {
            [['cmLogoPreviewImg','cmLogoDefaultIcon'],['cmCardLogoImg','cmCardLogoDef'],['cmQrCenterImg','cmQrCenterDef']].forEach(([imgId, defId]) => {
                const img = document.getElementById(imgId), def = document.getElementById(defId);
                if (img && def) { img.src = src; img.style.display = 'block'; def.style.display = 'none'; }
            });
        }
        function cmRemoveLogo() {
            cmLogoBase64 = ""; localStorage.removeItem('cm_custom_logo');
            [['cmLogoPreviewImg','cmLogoDefaultIcon'],['cmCardLogoImg','cmCardLogoDef'],['cmQrCenterImg','cmQrCenterDef']].forEach(([imgId, defId]) => {
                const img = document.getElementById(imgId), def = document.getElementById(defId);
                if (img && def) { img.src = ''; img.style.display = 'none'; def.style.display = 'inline'; }
            });
            document.getElementById('cmLogoFileInput').value = "";
        }
        function cmRenderProfiles(profiles) {
            const dd = document.getElementById('cmProfileDropdown');
            if (dd) dd.innerHTML = profiles.map(p => `<option value="${p.id}">${p.name} - ${p.agent}</option>`).join('');
        }
        function cmSaveProfile() {
            const name = document.getElementById('cmCompanyName').value.trim(), agent = document.getElementById('cmAgentName').value.trim(), upi = document.getElementById('cmUpiId').value.trim();
            if (!name || !upi) return alert('Enter Company and UPI ID');
            let profiles = JSON.parse(localStorage.getItem('cm_profiles') || '[]');
            const np = { id: Date.now().toString(), name, agent, upi };
            profiles.push(np); localStorage.setItem('cm_profiles', JSON.stringify(profiles));
            cmRenderProfiles(profiles); document.getElementById('cmProfileDropdown').value = np.id;
            alert('✅ Profile saved!');
        }
        function cmLoadSelectedProfile() {
            const id = document.getElementById('cmProfileDropdown').value;
            const found = (JSON.parse(localStorage.getItem('cm_profiles') || '[]')).find(p => p.id === id);
            if (found) { document.getElementById('cmCompanyName').value = found.name; document.getElementById('cmAgentName').value = found.agent; document.getElementById('cmUpiId').value = found.upi; }
        }
        function cmDeleteProfile() {
            const id = document.getElementById('cmProfileDropdown').value;
            let profiles = JSON.parse(localStorage.getItem('cm_profiles') || '[]');
            if (profiles.length <= 1) return alert('Keep at least 1 profile');
            profiles = profiles.filter(p => p.id !== id); localStorage.setItem('cm_profiles', JSON.stringify(profiles));
            cmRenderProfiles(profiles); cmLoadSelectedProfile();
        }
        function cmToggleCompliance() {
            const el = document.getElementById('cmComplianceContent');
            el.style.display = el.style.display === 'block' ? 'none' : 'block';
        }
        function cmGenerateCoffeeQR() {
            document.getElementById('cmAmount').value = '50';
            document.getElementById('cmLoanId').value = 'DEV-TIP';
            document.getElementById('cmCustomerName').value = 'Developer Supporter';
            cmProceedToStandee();
        }
        function cmProceedToStandee() {
            const upi = document.getElementById('cmUpiId').value.trim(), amount = document.getElementById('cmAmount').value.trim();
            if (!upi || !amount) return alert('Please provide valid UPI ID and Amount');
            const agent = document.getElementById('cmAgentName').value.trim(), company = document.getElementById('cmCompanyName').value.trim();
            const loanId = document.getElementById('cmLoanId').value.trim(), customer = document.getElementById('cmCustomerName').value.trim() || "Customer";
            const note = encodeURIComponent(`Cust:${customer} Loan:${loanId} Ag:${agent}`);
            cmActiveUpiUri = `upi://pay?pa=${upi}&pn=${encodeURIComponent(company)}&am=${amount}&cu=INR&tn=${note}&mode=02&purpose=00`;
            if (cmQr) cmQr.value = cmActiveUpiUri;
            document.getElementById('cmCardCompany').textContent = company || 'N/A';
            document.getElementById('cmCardAgent').textContent = `Agent: ${agent || 'Direct'}`;
            document.getElementById('cmCardCustomerName').textContent = customer;
            document.getElementById('cmCardAmount').textContent = `₹${amount}`;
            document.getElementById('cmCardLoanId').textContent = loanId || 'N/A';
            let imp = parseInt(localStorage.getItem('cm_impressions') || '0', 10) + 1;
            localStorage.setItem('cm_impressions', imp.toString());
            if (document.getElementById('cmMetricImpressions')) document.getElementById('cmMetricImpressions').textContent = imp;
            let hist = JSON.parse(localStorage.getItem('cm_history') || '[]');
            hist.unshift({ company, agent, customer, amount, loanId, upi, date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
            if (hist.length > 10) hist = hist.slice(0, 10);
            localStorage.setItem('cm_history', JSON.stringify(hist));
            cmRenderHistory();
            document.getElementById('cmSetupArea').style.display = 'none';
            document.getElementById('cmStandeeArea').style.display = 'block';
        }
        function cmBackToSetup() {
            document.getElementById('cmStandeeArea').style.display = 'none';
            document.getElementById('cmSetupArea').style.display = 'block';
        }
        function cmLaunchUpi(appType, customUri = "") {
            let baseUri = customUri || cmActiveUpiUri; if (!baseUri) return;
            let targetUri = appType === 'gpay' ? baseUri.replace('upi://pay', 'tez://upi/pay') : appType === 'phonepe' ? baseUri.replace('upi://pay', 'phonepe://pay') : appType === 'paytm' ? baseUri.replace('upi://pay', 'paytmmp://pay') : baseUri;
            const a = document.createElement('a'); a.href = targetUri; a.rel = 'noopener noreferrer';
            document.body.appendChild(a); a.click(); document.body.removeChild(a);
        }
        function cmDownloadStandee() {
            const card = document.querySelector('.cm-standee-card');
            html2canvas(card, { useCORS: true, scale: 2 }).then(c => {
                const a = document.createElement('a');
                a.download = `CollectMaster_Standee_${document.getElementById('cmCardLoanId').textContent || 'QR'}.png`;
                a.href = c.toDataURL('image/png'); a.click();
            }).catch(() => alert('Download failed, please try again.'));
        }
        function cmOpenHistoryModal() { cmRenderHistory(); document.getElementById('cmHistoryModal').style.display = 'block'; }
        function cmRenderHistory() {
            const list = document.getElementById('cmHistoryList');
            const hist = JSON.parse(localStorage.getItem('cm_history') || '[]');
            if (!list) return;
            list.innerHTML = hist.length === 0 ? '<p style="font-size:12px; color:#666; text-align:center; padding:16px;">No recent transactions saved.</p>' :
                hist.map((h, i) => `<div class="cm-hist-item"><div><b>${h.company}</b> <span style="color:#0073C0; font-weight:800;">₹${h.amount}</span><br><small style="color:#64748b;">Payer: ${h.customer || 'Customer'} • Loan: ${h.loanId} (${h.date})</small></div><button class="btn btn-blue" style="flex:0; min-width:75px; padding:6px 10px;" onclick="cmOpenHistoryQr(${i})">View QR</button></div>`).join('');
        }
        function cmOpenHistoryQr(idx) {
            const item = (JSON.parse(localStorage.getItem('cm_history') || '[]'))[idx]; if (!item) return;
            const cust = item.customer || "Customer";
            const uri = `upi://pay?pa=${item.upi}&pn=${encodeURIComponent(item.company)}&am=${item.amount}&cu=INR&tn=${encodeURIComponent(`Cust:${cust} Loan:${item.loanId} Ag:${item.agent}`)}&mode=02&purpose=00`;
            if (cmHistQr) cmHistQr.value = uri;
            document.getElementById('cmHistModalCompany').textContent = item.company;
            document.getElementById('cmHistModalCustomer').textContent = `Payer: ${cust}`;
            document.getElementById('cmHistModalLoan').textContent = `Loan ID: ${item.loanId} | Agent: ${item.agent}`;
            document.getElementById('cmHistModalAmount').textContent = `₹${item.amount}`;
            document.getElementById('cmHistQrBox').onclick = () => cmLaunchUpi('generic', uri);
            document.getElementById('cmHistPayBtn').onclick = () => cmLaunchUpi('generic', uri);
            document.getElementById('cmHistoryQrModal').style.display = 'block';
        }
        function cmClearHistory() { localStorage.removeItem('cm_history'); cmRenderHistory(); }


        // ==========================================
        // USER PROFILE SCOPING & ACTIVITY AUDIT LOG
        // (Only Super Admin can access everyone's data)
        // ==========================================
        let isSuperAdminSession = false;

        function getActiveUserProfileId() {
            let key = localStorage.getItem("app_used_key");
            if (key) return key.toUpperCase();
            let guestId = localStorage.getItem("app_guest_profile_id");
            if (!guestId) {
                guestId = "USER-" + Math.random().toString(36).substring(2, 8).toUpperCase();
                localStorage.setItem("app_guest_profile_id", guestId);
            }
            return guestId;
        }

        function registerOrUpdateUserProfile(profileId) {
            let profiles = JSON.parse(localStorage.getItem("sa_user_profiles") || "{}");
            let now = new Date().toLocaleString();
            if (!profiles[profileId]) {
                profiles[profileId] = {
                    profileId: profileId,
                    firstSeen: now,
                    lastActive: now,
                    actionCount: 0,
                    limit: localStorage.getItem("app_limit") || "Demo"
                };
            }
            profiles[profileId].lastActive = now;
            profiles[profileId].limit = localStorage.getItem("app_limit") || (isDemoMode ? "Demo" : "0");
            localStorage.setItem("sa_user_profiles", JSON.stringify(profiles));
        }

        function logUserActivity(module, action, details = "") {
            try {
                const profileId = getActiveUserProfileId();
                registerOrUpdateUserProfile(profileId);

                let logs = JSON.parse(localStorage.getItem("sa_activity_logs") || "[]");
                logs.unshift({
                    id: Date.now() + "_" + Math.floor(Math.random() * 1000),
                    timestamp: Date.now(),
                    timeStr: new Date().toLocaleString(),
                    userId: profileId,
                    module: module,
                    action: action,
                    details: String(details || "")
                });
                // Keep up to 1000 activities in browser memory
                if (logs.length > 1000) logs = logs.slice(0, 1000);
                localStorage.setItem("sa_activity_logs", JSON.stringify(logs));

                // Update user's action count
                let profiles = JSON.parse(localStorage.getItem("sa_user_profiles") || "{}");
                if (profiles[profileId]) {
                    profiles[profileId].actionCount = (profiles[profileId].actionCount || 0) + 1;
                    profiles[profileId].lastActive = new Date().toLocaleString();
                    localStorage.setItem("sa_user_profiles", JSON.stringify(profiles));
                }

                // Snapshot key user data under their profile
                syncUserDataSnapshot(profileId);
            } catch (err) {
                console.warn("Activity log error:", err);
            }
        }

        function syncUserDataSnapshot(profileId) {
            try {
                let allUserData = JSON.parse(localStorage.getItem("sa_user_data_store") || "{}");
                allUserData[profileId] = {
                    updatedAt: new Date().toLocaleString(),
                    invoices: JSON.parse(localStorage.getItem("saved_invoices_history") || "{}"),
                    dealers: JSON.parse(localStorage.getItem("custom_dealers") || "[]"),
                    achVault: JSON.parse(localStorage.getItem("ach_memory_vault") || "[]"),
                    hypHistory: JSON.parse(localStorage.getItem("hypSavedBillsMemory") || "[]"),
                    collectHistory: JSON.parse(localStorage.getItem("cm_history") || "[]"),
                    collectProfiles: JSON.parse(localStorage.getItem("cm_profiles") || "[]"),
                    customerRecords: (JSON.parse(localStorage.getItem("cdm_customers_db") || "[]")).filter(c => c.ownerId === profileId)
                };
                localStorage.setItem("sa_user_data_store", JSON.stringify(allUserData));
            } catch (err) {
                console.warn("Snapshot sync skipped (storage limit):", err);
            }
        }

        // Hook into existing actions WITHOUT changing their original code
        function installActivityHooks() {
            const origSwitchView = switchView;
            switchView = function(viewName) {
                origSwitchView(viewName);
                logUserActivity("system", "Opened View", viewName.toUpperCase());
            };

            const origSaveInvoice = saveInvoice;
            saveInvoice = function() {
                const invNo = document.getElementById("invoiceNo")?.value || "";
                const amt = document.getElementById("grandTotal")?.innerText || "0.00";
                origSaveInvoice();
                if (invNo) logUserActivity("invoice", "Saved Invoice", `Inv: ${invNo} | Total: ₹${amt}`);
            };

            const origDownloadPdf = downloadCurrentAsPDF;
            downloadCurrentAsPDF = function() {
                const invNo = document.getElementById("invoiceNo")?.value || "";
                logUserActivity("invoice", "Downloaded Invoice PDF", `Inv: ${invNo || 'Invoice'}`);
                origDownloadPdf();
            };

            const origSaveNewDealer = saveNewDealer;
            saveNewDealer = function() {
                const name = document.getElementById("new_name").value.trim();
                origSaveNewDealer();
                if (name) logUserActivity("dealer", "Added Dealer", name.toUpperCase());
            };

            const origSaveAch = saveAchToMemory;
            saveAchToMemory = function() {
                const name = document.getElementById("achSignerName").value;
                origSaveAch();
                logUserActivity("ach", "Saved ACH Form", `Signer: ${name}`);
            };

            const origDlAch = downloadAchPhoto;
            downloadAchPhoto = function() {
                const name = document.getElementById("achSignerName").value;
                logUserActivity("ach", "Downloaded ACH Signed Photo", `Signer: ${name}`);
                origDlAch();
            };

            const origHypDl = hypDownloadFinalImage;
            hypDownloadFinalImage = function() {
                const shop = document.getElementById("hypShopNameInput").value;
                const dp = document.getElementById("hypDpInput").value;
                logUserActivity("hyp", "Downloaded HYP Sealed Bill", `Shop: ${shop} | DP: ₹${dp}`);
                origHypDl();
            };

            const origCmProceed = cmProceedToStandee;
            cmProceedToStandee = function() {
                const cust = document.getElementById("cmCustomerName").value;
                const amt = document.getElementById("cmAmount").value;
                const loan = document.getElementById("cmLoanId").value;
                origCmProceed();
                logUserActivity("collect", "Generated UPI Standee", `Payer: ${cust} | Loan: ${loan} | ₹${amt}`);
            };

            const origCmDl = cmDownloadStandee;
            cmDownloadStandee = function() {
                const loan = document.getElementById("cmCardLoanId").textContent;
                logUserActivity("collect", "Downloaded UPI Standee Card", `Loan: ${loan}`);
                origCmDl();
            };

            const origCmSaveProf = cmSaveProfile;
            cmSaveProfile = function() {
                const name = document.getElementById("cmCompanyName").value;
                origCmSaveProf();
                if (name) logUserActivity("collect", "Saved Collect Profile", name);
            };
        }

        function switchSaTab(tab) {
            if (!isSuperAdminSession) return alert("⛔ Super Admin access required!");
            ['keys', 'users', 'logs', 'data', 'customers'].forEach(t => {
                document.getElementById('saSection' + t.charAt(0).toUpperCase() + t.slice(1)).style.display = (t === tab) ? 'block' : 'none';
                document.getElementById('saTab' + t.charAt(0).toUpperCase() + t.slice(1)).classList.toggle('active', t === tab);
            });
            if (tab === 'users') renderSuperAdminUsers();
            if (tab === 'logs') { populateSaUserFilters(); renderSuperAdminLogs(); }
            if (tab === 'data') { populateSaUserFilters(); renderSuperAdminAllData(); }
            if (tab === 'customers') { populateSaUserFilters(); renderSuperAdminCustomers(); }
        }

        function populateSaUserFilters() {
            const profiles = JSON.parse(localStorage.getItem("sa_user_profiles") || "{}");
            const ids = Object.keys(profiles);
            const opts = '<option value="ALL">All Users (' + ids.length + ')</option>' + ids.map(id => `<option value="${id}">${id}</option>`).join('');
            document.getElementById('saUserFilter').innerHTML = opts;
            document.getElementById('saDataUserFilter').innerHTML = opts;
            if (document.getElementById('saCustUserFilter')) document.getElementById('saCustUserFilter').innerHTML = opts;
        }

        function renderSuperAdminUsers() {
            const profiles = JSON.parse(localStorage.getItem("sa_user_profiles") || "{}");
            const ids = Object.keys(profiles);
            const container = document.getElementById("saUsersList");
            if (ids.length === 0) {
                container.innerHTML = '<p style="font-size:12px; color:#666; text-align:center; padding:16px;">No user profiles recorded yet.</p>';
                return;
            }
            container.innerHTML = ids.map(id => {
                const p = profiles[id];
                return `<div class="sa-profile-card">
                    <div>
                        <b>👤 ${id}</b> <span class="sa-badge">Limit: ${p.limit}</span><br>
                        <small style="color:#64748b;">First Seen: ${p.firstSeen} | Last Active: ${p.lastActive}</small>
                    </div>
                    <div style="text-align:right;">
                        <b>${p.actionCount || 0} activities</b><br>
                        <button class="btn btn-blue" style="min-width:auto; padding:4px 10px; font-size:10px; margin-top:4px;" onclick="viewSingleUserLogs('${id}')">View Logs</button>
                    </div>
                </div>`;
            }).join('');
        }

        function viewSingleUserLogs(userId) {
            switchSaTab('logs');
            document.getElementById('saUserFilter').value = userId;
            renderSuperAdminLogs();
        }

        function renderSuperAdminLogs() {
            const logs = JSON.parse(localStorage.getItem("sa_activity_logs") || "[]");
            const uFilter = document.getElementById("saUserFilter").value;
            const mFilter = document.getElementById("saModuleFilter").value;
            const filtered = logs.filter(l => (uFilter === "ALL" || l.userId === uFilter) && (mFilter === "ALL" || l.module === mFilter));

            let html = `<thead><tr><th>Time</th><th>User Profile</th><th>Module</th><th>Activity</th><th>Details</th></tr></thead><tbody>`;
            if (filtered.length === 0) {
                html += `<tr><td colspan="5" style="text-align:center; color:#888;">No matching activity found.</td></tr>`;
            } else {
                filtered.forEach(l => {
                    html += `<tr>
                        <td style="white-space:nowrap; font-size:11px;">${l.timeStr}</td>
                        <td><b>${l.userId}</b></td>
                        <td><span class="sa-badge ${l.module}">${l.module.toUpperCase()}</span></td>
                        <td>${l.action}</td>
                        <td style="font-size:11px; color:#475569;">${l.details}</td>
                    </tr>`;
                });
            }
            document.getElementById("saActivityTable").innerHTML = html + `</tbody>`;
        }

        function renderSuperAdminAllData() {
            const allData = JSON.parse(localStorage.getItem("sa_user_data_store") || "{}");
            const uFilter = document.getElementById("saDataUserFilter").value;
            const targetIds = uFilter === "ALL" ? Object.keys(allData) : (allData[uFilter] ? [uFilter] : []);
            const container = document.getElementById("saAllDataSummary");

            if (targetIds.length === 0) {
                container.innerHTML = '<p style="text-align:center; color:#888; padding:16px;">No data snapshots recorded yet.</p>';
                return;
            }
            container.innerHTML = targetIds.map(id => {
                const d = allData[id];
                const invCount = Object.keys(d.invoices || {}).length;
                const dlrCount = (d.dealers || []).length;
                const achCount = (d.achVault || []).length;
                const hypCount = (d.hypHistory || []).length;
                const cmCount = (d.collectHistory || []).length;
                return `<div class="sa-profile-card" style="flex-direction:column; align-items:flex-start;">
                    <div style="width:100%; display:flex; justify-content:space-between; border-bottom:1px solid #e2e8f0; padding-bottom:6px; margin-bottom:6px;">
                        <b>👤 Profile: ${id}</b>
                        <small style="color:#64748b;">Updated: ${d.updatedAt}</small>
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:6px;">
                        <span class="sa-badge invoice">Invoices: ${invCount}</span>
                        <span class="sa-badge dealer">Dealers: ${dlrCount}</span>
                        <span class="sa-badge ach">ACH Vault: ${achCount}</span>
                        <span class="sa-badge hyp">HYP Bills: ${hypCount}</span>
                        <span class="sa-badge collect">UPI Txns: ${cmCount}</span>
                    </div>
                </div>`;
            }).join('');
        }

        function exportAllActivityJSON() {
            if (!isSuperAdminSession) return;
            const payload = {
                exportedAt: new Date().toISOString(),
                profiles: JSON.parse(localStorage.getItem("sa_user_profiles") || "{}"),
                activityLogs: JSON.parse(localStorage.getItem("sa_activity_logs") || "[]"),
                allUserData: JSON.parse(localStorage.getItem("sa_user_data_store") || "{}")
            };
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `SuperAdmin_AllData_${Date.now()}.json`;
            a.click();
        }

        // Install hooks after DOM ready
        window.addEventListener('DOMContentLoaded', () => {
            installActivityHooks();
            logUserActivity("system", "App Loaded", "Session initialized for profile " + getActiveUserProfileId());
        });


        // ==========================================
        // CUSTOMER DATA MANAGEMENT SYSTEM (OCR + PROFILE SCOPED)
        // Only Super Admin can see all users' records;
        // regular users can only see their own records.
        // ==========================================
        function cdmGetAllRecords() {
            return JSON.parse(localStorage.getItem("cdm_customers_db") || "[]");
        }

        function cdmSaveAllRecords(records) {
            localStorage.setItem("cdm_customers_db", JSON.stringify(records));
        }

        function cdmGetVisibleRecords() {
            const all = cdmGetAllRecords();
            const currentProfile = getActiveUserProfileId();
            if (isSuperAdminSession) {
                const ownerSel = document.getElementById("cdmOwnerFilter");
                const filterVal = ownerSel ? ownerSel.value : "ALL";
                return filterVal === "ALL" ? all : all.filter(r => r.ownerId === filterVal);
            }
            return all.filter(r => r.ownerId === currentProfile);
        }

        function cdmRefreshHeader() {
            const profileBadge = document.getElementById("cdmActiveProfileBadge");
            const ownerFilter = document.getElementById("cdmOwnerFilter");
            if (profileBadge) {
                profileBadge.innerText = isSuperAdminSession
                    ? "🛡️ Super Admin (Viewing All Users)"
                    : "Profile: " + getActiveUserProfileId();
            }
            if (ownerFilter) {
                if (isSuperAdminSession) {
                    ownerFilter.style.display = "block";
                    const owners = [...new Set(cdmGetAllRecords().map(r => r.ownerId))];
                    const cur = ownerFilter.value || "ALL";
                    ownerFilter.innerHTML = '<option value="ALL">All Users (' + owners.length + ')</option>' +
                        owners.map(o => `<option value="${o}">${o}</option>`).join('');
                    ownerFilter.value = owners.includes(cur) ? cur : "ALL";
                } else {
                    ownerFilter.style.display = "none";
                }
            }
        }

        async function cdmRunOCR() {
            const file = document.getElementById("cdmOcrInput").files[0];
            if (!file) return alert("Please select a Sanction Letter, Bill, or Customer Document image first.");
            showSajoLoader("Biswajit AI OCR is reading customer details...");
            try {
                const worker = await Tesseract.createWorker("eng");
                const { data: { text } } = await worker.recognize(file);
                await worker.terminate();

                let nameMatch = text.match(/Customer\s*Name\s*[:\-]\s*([^\n\r]+)/i) || text.match(/our\s*Customer\s+([A-Z\s]+)\.\s*Pursuant/i);
                let custName = nameMatch ? nameMatch[1].replace(/Mobile\s*Number.*$/i, '').replace(/Phone.*$/i, '').trim() : "";

                let mobMatch = text.match(/Mobile\s*Number\s*[:\-]\s*([0-9]{10})/i) || text.match(/([6-9]\d{9})/);
                let addrMatch = text.match(/Customer\s*Address\s*[:\-]\s*([^\n\r]+(?:\r?\n[^\n\r]+)*)/i);
                let brandMatch = text.match(/Product\s*Brand\s*[:\-]\s*([^\n\r]+)/i);
                let modelMatch = text.match(/Product\s*Model\s*[:\-]\s*([^\n\r]+)/i);
                let costMatch = text.match(/A\.Product\s*Cost\s*([0-9]+)/i) || text.match(/Product\s*Cost[^\d]*([0-9]+)/i);
                let dpMatch = text.match(/E\.Total\s*Amount\s*to\s*be\s*collected[^\d]*([0-9]+)/i) || text.match(/Total\s*Amount\s*to\s*be\s*collected[^\d]*([0-9]+)/i);
                let loanMatch = text.match(/(?:Sub-Sanction\s*Letter|Loan\s*ID|Ref|Agreement)[^\w]*([A-Z0-9\/\-]+)/i) || text.match(/(TVS\/[A-Z0-9\/\-]+)/i) || text.match(/(3209CD[0-9]+)/i);
                let imeiMatch = text.match(/IMEI(?:\s*\/\s*Serial(?:\s*No)?)?\s*[:\-]\s*([A-Z0-9]+)/i);

                let rawLoan = loanMatch ? loanMatch[1].trim() : "";
                let formattedLoan = rawLoan ? "WB" + rawLoan.replace(/^.*?(?:TVS\/CDL\/DO\/)/i, '').replace(/[^A-Z0-9]/gi, '').toUpperCase().replace(/^WB/, '') : "";

                if (custName) document.getElementById("cdmName").value = custName;
                if (mobMatch) document.getElementById("cdmMobile").value = mobMatch[1].trim();
                if (formattedLoan) document.getElementById("cdmLoanId").value = formattedLoan;
                if (brandMatch || modelMatch) {
                    document.getElementById("cdmProduct").value = `${brandMatch ? brandMatch[1].trim() : "VIVO"} - ${modelMatch ? modelMatch[1].trim() : ""}`.trim();
                }
                if (imeiMatch) document.getElementById("cdmImei").value = imeiMatch[1].trim();
                if (costMatch) document.getElementById("cdmRate").value = costMatch[1].trim();
                if (dpMatch) document.getElementById("cdmDp").value = dpMatch[1].trim();
                if (addrMatch) document.getElementById("cdmAddress").value = addrMatch[1].replace(/\s+/g, ' ').trim();

                hideSajoLoader();
                logUserActivity("system", "CDM OCR Scan", `Extracted customer: ${custName || 'Unknown'}`);
                alert("✅ OCR Scan complete! Please review the fields and click Save Customer Record.");
            } catch (err) {
                hideSajoLoader();
                console.error(err);
                alert("❌ OCR Scan failed. Please try a clearer image.");
            }
        }

        function cdmSaveCustomer() {
            const name = document.getElementById("cdmName").value.trim();
            const mobile = document.getElementById("cdmMobile").value.trim();
            if (!name || !mobile) return alert("Please enter at least Customer Name and Mobile Number.");

            const editId = document.getElementById("cdmEditId").value;
            const currentProfile = getActiveUserProfileId();
            let all = cdmGetAllRecords();

            const recordData = {
                name: name.toUpperCase(),
                mobile: mobile,
                loanId: document.getElementById("cdmLoanId").value.trim().toUpperCase(),
                product: document.getElementById("cdmProduct").value.trim(),
                imei: document.getElementById("cdmImei").value.trim(),
                rate: document.getElementById("cdmRate").value.trim() || "0",
                dp: document.getElementById("cdmDp").value.trim() || "0",
                dealer: document.getElementById("cdmDealer").value.trim(),
                address: document.getElementById("cdmAddress").value.trim(),
                notes: document.getElementById("cdmNotes").value.trim(),
                updatedAt: new Date().toLocaleString()
            };

            if (editId) {
                const idx = all.findIndex(r => r.id === editId);
                if (idx === -1) return alert("Record not found.");
                // Enforce access control
                if (!isSuperAdminSession && all[idx].ownerId !== currentProfile) {
                    return alert("⛔ Access denied: You can only edit your own customer records.");
                }
                all[idx] = { ...all[idx], ...recordData };
                logUserActivity("system", "Updated Customer Record", `${recordData.name} (${recordData.mobile})`);
            } else {
                const newRec = {
                    id: "CUST_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
                    ownerId: currentProfile,
                    createdAt: new Date().toLocaleString(),
                    ...recordData
                };
                all.unshift(newRec);
                logUserActivity("system", "Added Customer Record", `${recordData.name} (${recordData.mobile})`);
            }

            cdmSaveAllRecords(all);
            cdmResetForm();
            cdmRenderList();
            alert("✅ Customer record saved successfully under profile: " + currentProfile);
        }

        function cdmEditCustomer(id) {
            const all = cdmGetAllRecords();
            const rec = all.find(r => r.id === id);
            if (!rec) return;
            if (!isSuperAdminSession && rec.ownerId !== getActiveUserProfileId()) {
                return alert("⛔ Access denied: You can only view/edit your own data.");
            }
            document.getElementById("cdmEditId").value = rec.id;
            document.getElementById("cdmFormTitle").innerText = "✏️ Edit Customer Record";
            document.getElementById("cdmName").value = rec.name || "";
            document.getElementById("cdmMobile").value = rec.mobile || "";
            document.getElementById("cdmLoanId").value = rec.loanId || "";
            document.getElementById("cdmProduct").value = rec.product || "";
            document.getElementById("cdmImei").value = rec.imei || "";
            document.getElementById("cdmRate").value = rec.rate || "";
            document.getElementById("cdmDp").value = rec.dp || "";
            document.getElementById("cdmDealer").value = rec.dealer || "";
            document.getElementById("cdmAddress").value = rec.address || "";
            document.getElementById("cdmNotes").value = rec.notes || "";
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function cdmDeleteCustomer(id) {
            const all = cdmGetAllRecords();
            const rec = all.find(r => r.id === id);
            if (!rec) return;
            if (!isSuperAdminSession && rec.ownerId !== getActiveUserProfileId()) {
                return alert("⛔ Access denied: You can only delete your own data.");
            }
            if (!confirm(`Delete customer "${rec.name}"?`)) return;
            cdmSaveAllRecords(all.filter(r => r.id !== id));
            logUserActivity("system", "Deleted Customer Record", `${rec.name} (${rec.mobile})`);
            cdmRenderList();
        }

        function cdmSendToInvoice(id) {
            const rec = cdmGetAllRecords().find(r => r.id === id);
            if (!rec) return;
            if (!isSuperAdminSession && rec.ownerId !== getActiveUserProfileId()) {
                return alert("⛔ Access denied.");
            }
            document.getElementById("customerDetails").value =
                `Loan ID: ${rec.loanId || 'N/A'}\nCustomer Name: ${rec.name}\nMobile Number: ${rec.mobile}\nCustomer Address: ${rec.address || ''}`;
            if (rec.dp && Number(rec.dp) > 0) {
                document.getElementById("dpAmount").value = rec.dp;
                document.getElementById("tvsToggle").checked = true;
                toggleTVSStamp();
            }
            const firstRow = document.querySelector("#itemBody tr");
            if (firstRow) {
                const desc = rec.imei ? `${rec.product || ''}\nIMEI / Serial: ${rec.imei}` : (rec.product || '');
                firstRow.querySelector("textarea").value = desc.trim();
                if (rec.rate) firstRow.querySelector(".rate").value = rec.rate;
                calculateTotal();
            }
            switchView("apply");
        }

        function cdmResetForm() {
            document.getElementById("cdmEditId").value = "";
            document.getElementById("cdmFormTitle").innerText = "➕ Add Customer Record";
            ["cdmName", "cdmMobile", "cdmLoanId", "cdmProduct", "cdmImei", "cdmRate", "cdmDp", "cdmDealer", "cdmAddress", "cdmNotes", "cdmOcrInput"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = "";
            });
        }

        function cdmRenderList() {
            cdmRefreshHeader();
            const q = (document.getElementById("cdmSearchInput")?.value || "").toLowerCase();
            const visible = cdmGetVisibleRecords().filter(r => {
                if (!q) return true;
                return [r.name, r.mobile, r.loanId, r.product, r.imei, r.dealer, r.ownerId].some(v => String(v || "").toLowerCase().includes(q));
            });

            const countBadge = document.getElementById("cdmRecordCountBadge");
            if (countBadge) countBadge.innerText = visible.length + (visible.length === 1 ? " Record" : " Records");

            const container = document.getElementById("cdmListContainer");
            if (!container) return;

            if (visible.length === 0) {
                container.innerHTML = '<p style="text-align:center; color:#888; padding:24px; font-size:12px;">No customer records found for your profile.</p>';
                return;
            }

            container.innerHTML = visible.map(r => `
                <div class="cdm-card">
                    <div style="flex:1; min-width:220px;">
                        <div style="font-size:14px; font-weight:800; color:#0f172a;">${escapeHtml(r.name)}</div>
                        <div style="font-size:12px; color:#475569; margin-top:2px;">📞 ${escapeHtml(r.mobile)} ${r.address ? '• ' + escapeHtml(r.address) : ''}</div>
                        <div class="cdm-meta">
                            ${r.loanId ? `<span class="cdm-pill blue">Loan: ${escapeHtml(r.loanId)}</span>` : ''}
                            ${r.product ? `<span class="cdm-pill">${escapeHtml(r.product)}</span>` : ''}
                            ${r.imei ? `<span class="cdm-pill">IMEI: ${escapeHtml(r.imei)}</span>` : ''}
                            <span class="cdm-pill green">Rate: ₹${r.rate || 0}</span>
                            <span class="cdm-pill amber">DP: ₹${r.dp || 0}</span>
                            ${isSuperAdminSession ? `<span class="sa-badge">Owner: ${escapeHtml(r.ownerId)}</span>` : ''}
                        </div>
                        ${r.notes ? `<div style="font-size:11px; color:#64748b; margin-top:4px;">📝 ${escapeHtml(r.notes)}</div>` : ''}
                    </div>
                    <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                        <button class="btn btn-blue" style="flex:0; min-width:auto; padding:6px 10px; font-size:11px;" onclick="cdmSendToInvoice('${r.id}')">🧾 To Invoice</button>
                        <button class="btn btn-orange" style="flex:0; min-width:auto; padding:6px 10px; font-size:11px;" onclick="cdmEditCustomer('${r.id}')">✏️ Edit</button>
                        <button class="btn btn-red" style="flex:0; min-width:auto; padding:6px 10px; font-size:11px;" onclick="cdmDeleteCustomer('${r.id}')">🗑️</button>
                    </div>
                </div>
            `).join('');
        }

        function cdmExportCSV() {
            const rows = cdmGetVisibleRecords();
            if (rows.length === 0) return alert("No records to export.");
            const headers = ["OwnerProfile","Name","Mobile","LoanID","Product","IMEI","Rate","DP","Dealer","Address","Notes","UpdatedAt"];
            const csv = [
                headers.join(","),
                ...rows.map(r => headers.map(h => {
                    const key = h === "OwnerProfile" ? "ownerId" : h === "LoanID" ? "loanId" : h === "UpdatedAt" ? "updatedAt" : h.toLowerCase();
                    return `"${String(r[key] || "").replace(/"/g, '""')}"`;
                }).join(","))
            ].join("\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `Customers_${isSuperAdminSession ? 'ALL_USERS' : getActiveUserProfileId()}_${Date.now()}.csv`;
            a.click();
        }

        function renderSuperAdminCustomers() {
            if (!isSuperAdminSession) return;
            const q = (document.getElementById("saCustSearch")?.value || "").toLowerCase();
            const uFilter = document.getElementById("saCustUserFilter")?.value || "ALL";
            const all = cdmGetAllRecords().filter(r =>
                (uFilter === "ALL" || r.ownerId === uFilter) &&
                (!q || [r.name, r.mobile, r.loanId, r.product, r.imei, r.ownerId].some(v => String(v || "").toLowerCase().includes(q)))
            );
            const container = document.getElementById("saCustomersList");
            if (!container) return;
            if (all.length === 0) {
                container.innerHTML = '<p style="text-align:center; color:#888; padding:16px;">No customer records found.</p>';
                return;
            }
            container.innerHTML = all.map(r => `
                <div class="sa-profile-card">
                    <div>
                        <b>${escapeHtml(r.name)}</b> <span class="sa-badge">Owner: ${escapeHtml(r.ownerId)}</span><br>
                        <small style="color:#475569;">📞 ${escapeHtml(r.mobile)} | Loan: ${escapeHtml(r.loanId || 'N/A')} | ${escapeHtml(r.product || '')}</small>
                    </div>
                    <div style="text-align:right; font-size:11px;">
                        <b>₹${r.rate || 0}</b> (DP: ₹${r.dp || 0})<br>
                        <small style="color:#64748b;">${r.updatedAt || ''}</small>
                    </div>
                </div>
            `).join('');
        }

        // Auto-refresh CDM list whenever opening the Customers view
        window.addEventListener('DOMContentLoaded', () => {
            const origSwitchForCdm = switchView;
            switchView = function(viewName) {
                origSwitchForCdm(viewName);
                if (viewName === 'customers') cdmRenderList();
            };
        });


        // ==========================================
        // ENTERPRISE HOME PAGE & DONUT PROGRESS REPORT
        // ==========================================
        function buildDonutSVG(pct, color, centerText, centerSub) {
            const r = 46;
            const c = 2 * Math.PI * r;
            const clamped = Math.max(0, Math.min(100, pct));
            const offset = c - (clamped / 100) * c;
            return `
                <div class="donut-svg-wrap">
                    <svg viewBox="0 0 112 112">
                        <circle cx="56" cy="56" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="11"></circle>
                        <circle cx="56" cy="56" r="${r}" fill="none" stroke="${color}" stroke-width="11"
                            stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"></circle>
                    </svg>
                    <div class="donut-center-text">
                        <span class="donut-pct">${centerText}</span>
                        <span class="donut-lbl">${centerSub}</span>
                    </div>
                </div>`;
        }

        function renderEnterpriseHome() {
            const profileId = getActiveUserProfileId();
            const isLoggedIn = localStorage.getItem("app_activated") === "true" || isDemoMode;

            // Hide site features showcase card for logged-in users (show ONLY to visitors)
            const featCard = document.getElementById("homeVisitorFeaturesCard");
            if (featCard) featCard.style.display = isLoggedIn ? "none" : "block";

            // Update session banner
            const titleEl = document.getElementById("homeSessionTitle");
            const descEl = document.getElementById("homeSessionDesc");
            const badgeEl = document.getElementById("homeProfileBadge");
            if (titleEl && descEl && badgeEl) {
                if (isSuperAdminSession) {
                    titleEl.innerText = "🛡️ Super Admin Full-Stack Command View";
                    descEl.innerText = "Showing combined enterprise metrics across all user profiles recorded on this browser.";
                    badgeEl.innerText = "SUPER ADMIN";
                } else if (isLoggedIn) {
                    titleEl.innerText = isDemoMode ? "👁️ Demo Mode Workspace" : "✅ Logged-In Full-Stack Dashboard";
                    descEl.innerText = "Live metrics and donut progress reports scoped strictly to your active profile.";
                    badgeEl.innerText = "Profile: " + profileId;
                } else {
                    titleEl.innerText = "🌐 Visitor Showcase Mode";
                    descEl.innerText = "Explore all 8 enterprise features below. Activate your key to manage your full-stack data.";
                    badgeEl.innerText = "VISITOR";
                }
            }

            // Gather live full-stack data
            const invoicesObj = JSON.parse(localStorage.getItem("saved_invoices_history") || "{}");
            const invoicesArr = Object.values(invoicesObj);
            const totalBilled = invoicesArr.reduce((sum, inv) => sum + (parseFloat(inv.totalAmount) || 0), 0);

            const allCustomers = JSON.parse(localStorage.getItem("cdm_customers_db") || "[]");
            const visibleCustomers = isSuperAdminSession ? allCustomers : allCustomers.filter(c => c.ownerId === profileId);

            const dealers = JSON.parse(localStorage.getItem("custom_dealers") || "[]");
            const achVault = JSON.parse(localStorage.getItem("ach_memory_vault") || "[]");
            const hypBills = JSON.parse(localStorage.getItem("hypSavedBillsMemory") || "[]");
            const cmHist = JSON.parse(localStorage.getItem("cm_history") || "[]");
            const cmImpressions = parseInt(localStorage.getItem("cm_impressions") || "0", 10);
            const logs = JSON.parse(localStorage.getItem("sa_activity_logs") || "[]");
            const userLogs = isSuperAdminSession ? logs : logs.filter(l => l.userId === profileId);

            // Calculate module adoption (out of 8 features)
            let activeFeatures = 2; // Invoice + OCR engine always ready
            if (invoicesArr.length > 0) activeFeatures++;
            if (visibleCustomers.length > 0) activeFeatures++;
            if (achVault.length > 0) activeFeatures++;
            if (hypBills.length > 0) activeFeatures++;
            if (cmHist.length > 0 || cmImpressions > 0) activeFeatures++;
            if (dealers.length > 0) activeFeatures++;
            const adoptionPct = Math.round((activeFeatures / 8) * 100);

            // Update KPI cards
            const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
            setTxt("kpiModules", "8 / 8");
            setTxt("kpiInvoices", invoicesArr.length);
            setTxt("kpiInvoiceVal", "₹ " + Math.round(totalBilled).toLocaleString("en-IN") + " total billed");
            setTxt("kpiCustomers", visibleCustomers.length);
            setTxt("kpiDealers", dealers.length);
            setTxt("kpiAchCount", achVault.length + " ACH Forms Saved");
            setTxt("kpiUpi", cmHist.length);
            setTxt("kpiHypCount", hypBills.length + " HYP Sealed Bills");

            // Render Donut Progress Charts
            const limitNum = parseInt(localStorage.getItem("app_limit") || "10", 10);
            const dealerQuotaPct = Math.min(100, Math.round((dealers.length / Math.max(1, limitNum)) * 100));
            const invTargetPct = Math.min(100, Math.round((invoicesArr.length / 20) * 100));
            const custTargetPct = Math.min(100, Math.round((visibleCustomers.length / 20) * 100));

            const donutGrid = document.getElementById("homeDonutGrid");
            if (donutGrid) {
                donutGrid.innerHTML = `
                    <div class="donut-card">
                        ${buildDonutSVG(100, "#0073C0", "8/8", "READY")}
                        <div class="donut-title">Platform Modules</div>
                        <div class="donut-sub">All 8 enterprise tools active</div>
                    </div>
                    <div class="donut-card">
                        ${buildDonutSVG(adoptionPct, "#00a65a", adoptionPct + "%", "ADOPTED")}
                        <div class="donut-title">Feature Adoption</div>
                        <div class="donut-sub">${activeFeatures} of 8 modules used</div>
                    </div>
                    <div class="donut-card">
                        ${buildDonutSVG(dealerQuotaPct, "#f59e0b", dealerQuotaPct + "%", "QUOTA")}
                        <div class="donut-title">Dealer Capacity</div>
                        <div class="donut-sub">${dealers.length} / ${isDemoMode ? 'Demo' : limitNum} dealers</div>
                    </div>
                    <div class="donut-card">
                        ${buildDonutSVG(Math.max(invTargetPct, invoicesArr.length ? 15 : 0), "#0284c7", invoicesArr.length, "INVOICES")}
                        <div class="donut-title">Billing Volume</div>
                        <div class="donut-sub">Target: 20 invoices / cycle</div>
                    </div>
                    <div class="donut-card">
                        ${buildDonutSVG(Math.max(custTargetPct, visibleCustomers.length ? 15 : 0), "#7c3aed", visibleCustomers.length, "RECORDS")}
                        <div class="donut-title">Customer DB Fill</div>
                        <div class="donut-sub">OCR-verified profiles</div>
                    </div>
                `;
            }

            // Render Progress Bars
            const pb = document.getElementById("homeProgressBars");
            if (pb) {
                const bars = [
                    { label: "Invoices & PDF Billing", count: invoicesArr.length, max: 20, color: "#0073C0" },
                    { label: "Customer Data (OCR)", count: visibleCustomers.length, max: 20, color: "#7c3aed" },
                    { label: "ACH Signed Forms (Vault)", count: achVault.length, max: 20, color: "#d97706" },
                    { label: "HYP Sealed Bills", count: hypBills.length, max: 10, color: "#00a65a" },
                    { label: "Collect Master UPI Txns", count: cmHist.length, max: 10, color: "#0284c7" }
                ];
                pb.innerHTML = bars.map(b => {
                    const p = Math.min(100, Math.round((b.count / b.max) * 100));
                    return `<div class="ent-prog-row">
                        <div class="ent-prog-head"><span>${b.label}</span><span>${b.count} / ${b.max} (${p}%)</span></div>
                        <div class="ent-prog-track"><div class="ent-prog-fill" style="width:${p}%; background:${b.color};"></div></div>
                    </div>`;
                }).join('');
            }

            // Render Recent Activity Feed
            const act = document.getElementById("homeRecentActivity");
            if (act) {
                if (userLogs.length === 0) {
                    act.innerHTML = '<p style="color:#888; text-align:center; padding:18px;">No activity logged yet. Start by creating an invoice or scanning a document!</p>';
                } else {
                    act.innerHTML = userLogs.slice(0, 6).map(l => `
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 0; border-bottom:1px solid #f1f5f9;">
                            <div>
                                <span class="sa-badge ${l.module}">${l.module.toUpperCase()}</span>
                                <b style="margin-left:4px; color:#0f172a;">${escapeHtml(l.action)}</b>
                                <div style="font-size:11px; color:#64748b; margin-top:2px;">${escapeHtml(l.details)}</div>
                            </div>
                            <span style="font-size:10px; color:#94a3b8; white-space:nowrap;">${l.timeStr.split(',')[1] || l.timeStr}</span>
                        </div>
                    `).join('');
                }
            }
        }

        // Hook Home render on load & view switch
        window.addEventListener('DOMContentLoaded', () => {
            setTimeout(renderEnterpriseHome, 1100);
            const origSwitchForHome = switchView;
            switchView = function(viewName) {
                origSwitchForHome(viewName);
                if (viewName === 'home') renderEnterpriseHome();
            };
        });


        // ==========================================
        // NEW SIDEBAR MODULES (MATCHING SCREENSHOT)
        // ==========================================
        function updateSidebarIdentity() {
            const nameEl = document.getElementById("sidebarUserName");
            const roleEl = document.getElementById("sidebarUserRole");
            const pid = getActiveUserProfileId();
            if (nameEl && roleEl) {
                if (isSuperAdminSession) {
                    nameEl.innerText = "Biswajit Das";
                    roleEl.innerText = "USR-00001 (SUPER ADMIN)";
                } else {
                    nameEl.innerText = pid;
                    roleEl.innerText = isDemoMode ? "DEMO USER" : "FIELD OFFICER / USER";
                }
            }
        }

        function renderSanctionDocs() {
            const list = cdmGetVisibleRecords();
            const el = document.getElementById("sdListContainer");
            if (!el) return;
            el.innerHTML = list.length === 0
                ? '<p style="text-align:center; color:#888; padding:20px; font-size:12px;">No sanction documents saved yet.</p>'
                : list.map(r => `<div class="sa-profile-card"><div><b>${escapeHtml(r.name)}</b> <span class="sa-badge">${escapeHtml(r.loanId || 'N/A')}</span><br><small>📞 ${escapeHtml(r.mobile)} | ${escapeHtml(r.product || '')}</small></div><button class="btn btn-blue" style="flex:0; min-width:auto; padding:5px 10px; font-size:11px;" onclick="cdmSendToInvoice('${r.id}')">Open in Invoice</button></div>`).join('');
        }

        function addFollowUp() {
            const name = document.getElementById("fuName").value.trim();
            const mobile = document.getElementById("fuMobile").value.trim();
            if (!name || !mobile) return alert("Enter Customer Name and Mobile.");
            const arr = JSON.parse(localStorage.getItem("app_followups") || "[]");
            arr.unshift({ id: Date.now(), ownerId: getActiveUserProfileId(), name, mobile, date: document.getElementById("fuDate").value || "Today", remark: document.getElementById("fuRemark").value.trim() || "Follow-up call" });
            localStorage.setItem("app_followups", JSON.stringify(arr));
            ["fuName","fuMobile","fuRemark"].forEach(i => document.getElementById(i).value = "");
            renderFollowUps();
        }
        function renderFollowUps() {
            const all = JSON.parse(localStorage.getItem("app_followups") || "[]");
            const vis = isSuperAdminSession ? all : all.filter(f => f.ownerId === getActiveUserProfileId());
            const b = document.getElementById("fuCountBadge"); if (b) b.innerText = vis.length + " Scheduled";
            const el = document.getElementById("fuListContainer"); if (!el) return;
            el.innerHTML = vis.length === 0 ? '<p style="text-align:center; color:#888; padding:16px; font-size:12px;">No follow-ups scheduled.</p>'
                : vis.map(f => `<div class="sa-profile-card"><div><b>${escapeHtml(f.name)}</b> (📞 ${escapeHtml(f.mobile)})<br><small>📅 ${escapeHtml(f.date)} — ${escapeHtml(f.remark)}</small></div><a href="tel:${escapeHtml(f.mobile)}" class="btn btn-green" style="flex:0; min-width:auto; padding:5px 10px; font-size:11px; text-decoration:none;">Call</a></div>`).join('');
        }

        function addModelItem() {
            const brand = document.getElementById("mdlBrand").value.trim();
            const name = document.getElementById("mdlName").value.trim();
            if (!brand || !name) return alert("Enter Brand and Model Name.");
            const arr = JSON.parse(localStorage.getItem("app_models") || "[]");
            arr.unshift({ id: Date.now(), brand: brand.toUpperCase(), name, price: document.getElementById("mdlPrice").value || "0" });
            localStorage.setItem("app_models", JSON.stringify(arr));
            ["mdlBrand","mdlName","mdlPrice"].forEach(i => document.getElementById(i).value = "");
            renderModels();
        }
        function renderModels() {
            const arr = JSON.parse(localStorage.getItem("app_models") || "[]");
            const el = document.getElementById("mdlListContainer"); if (!el) return;
            el.innerHTML = arr.length === 0 ? '<p style="text-align:center; color:#888; padding:16px; font-size:12px;">No models saved yet.</p>'
                : arr.map(m => `<div class="sa-profile-card"><div><b>${escapeHtml(m.brand)} — ${escapeHtml(m.name)}</b></div><span class="sa-badge invoice">₹ ${escapeHtml(m.price)}</span></div>`).join('');
        }

        function addBranchItem() {
            const name = document.getElementById("brName").value.trim();
            if (!name) return alert("Enter Branch Name.");
            const arr = JSON.parse(localStorage.getItem("app_branches") || "[]");
            arr.unshift({ id: Date.now(), name, code: document.getElementById("brCode").value.trim() || "BR-01", city: document.getElementById("brCity").value.trim() || "Malda" });
            localStorage.setItem("app_branches", JSON.stringify(arr));
            ["brName","brCode","brCity"].forEach(i => document.getElementById(i).value = "");
            renderBranches();
        }
        function renderBranches() {
            const arr = JSON.parse(localStorage.getItem("app_branches") || "[]");
            const el = document.getElementById("brListContainer"); if (!el) return;
            el.innerHTML = arr.length === 0 ? '<p style="text-align:center; color:#888; padding:16px; font-size:12px;">No branches added yet.</p>'
                : arr.map(b => `<div class="sa-profile-card"><div><b>${escapeHtml(b.name)}</b> <span class="sa-badge">${escapeHtml(b.code)}</span><br><small>📍 ${escapeHtml(b.city)}</small></div></div>`).join('');
        }

        function exportInvoicesCSV() {
            const arr = Object.values(JSON.parse(localStorage.getItem("saved_invoices_history") || "{}"));
            if (arr.length === 0) return alert("No saved invoices to export.");
            const csv = ["Date,InvoiceNo,Customer,Dealer,Total", ...arr.map(d => `"${d.currentDate}","${d.invoiceNo}","${d.customerName}","${d.dealerName}","${d.totalAmount}"`)].join("\n");
            const a = document.createElement("a");
            a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
            a.download = `Invoices_${Date.now()}.csv`;
            a.click();
        }

        function renderNotifications() {
            const logs = JSON.parse(localStorage.getItem("sa_activity_logs") || "[]");
            const el = document.getElementById("notifListContainer"); if (!el) return;
            el.innerHTML = logs.length === 0 ? '<p style="text-align:center; color:#888; padding:16px;">No notifications yet.</p>'
                : logs.slice(0, 15).map(l => `<div style="padding:8px 0; border-bottom:1px solid #f1f5f9;"><b>${escapeHtml(l.action)}</b> — ${escapeHtml(l.details)}<div style="font-size:10px; color:#94a3b8;">${escapeHtml(l.timeStr)}</div></div>`).join('');
        }

        function renderUserProfile() {
            const pid = getActiveUserProfileId();
            document.getElementById("profIdVal").innerText = pid;
            document.getElementById("profRoleVal").innerText = isSuperAdminSession ? "SUPER ADMIN" : (isDemoMode ? "DEMO USER" : "STANDARD USER");
            document.getElementById("profQuotaVal").innerText = localStorage.getItem("app_limit") || "Demo";
            document.getElementById("profInvCount").innerText = Object.keys(JSON.parse(localStorage.getItem("saved_invoices_history") || "{}")).length;
            document.getElementById("profCustCount").innerText = cdmGetVisibleRecords().length;
        }

        window.addEventListener('DOMContentLoaded', () => {
            setTimeout(updateSidebarIdentity, 1150);
            const origSwitchNew = switchView;
            switchView = function(viewName) {
                origSwitchNew(viewName);
                updateSidebarIdentity();
                if (viewName === 'sanctiondocs') renderSanctionDocs();
                if (viewName === 'followups') renderFollowUps();
                if (viewName === 'models') renderModels();
                if (viewName === 'branches') renderBranches();
                if (viewName === 'notifications') renderNotifications();
                if (viewName === 'profile') renderUserProfile();
            };
        });

// ==========================================
// SAJO BACKEND BRIDGE (GOOGLE APPS SCRIPT)
// ==========================================
const SAJO_BACKEND_URL = "https://script.google.com/macros/s/AKfycbzgdX7I_gxxlRA4iOPSGkFdzxwqEmHgm9I5OY1MfFbHjrqcc7rx1joZPghG7Co1Jrulcg/exec";

window.SajoBackend = {
    url: SAJO_BACKEND_URL,
    async call(action, payload = {}) {
        const profileId = (typeof getActiveUserProfileId === "function") ? getActiveUserProfileId() : "GUEST";
        const body = JSON.stringify({ action, profileId, timestamp: Date.now(), payload });
        try {
            const res = await fetch(SAJO_BACKEND_URL, {
                method: "POST",
                mode: "cors",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body
            });
            if (!res.ok) throw new Error("HTTP " + res.status);
            return await res.json();
        } catch (err) {
            console.warn("[SajoBackend] Offline/CORS fallback for action:", action, err.message);
            return { ok: false, offline: true, error: err.message };
        }
    },
    syncSnapshot() {
        try {
            const profileId = (typeof getActiveUserProfileId === "function") ? getActiveUserProfileId() : "GUEST";
            const snapshot = {
                invoices: JSON.parse(localStorage.getItem("saved_invoices_history") || "{}"),
                dealers: JSON.parse(localStorage.getItem("custom_dealers") || "[]"),
                customers: JSON.parse(localStorage.getItem("cdm_customers_db") || "[]"),
                achVault: JSON.parse(localStorage.getItem("ach_memory_vault") || "[]"),
                hypHistory: JSON.parse(localStorage.getItem("hypSavedBillsMemory") || "[]"),
                collectHistory: JSON.parse(localStorage.getItem("cm_history") || "[]"),
                activityLogs: JSON.parse(localStorage.getItem("sa_activity_logs") || "[]").slice(0, 100)
            };
            this.call("syncProfileData", { profileId, snapshot });
        } catch (e) {}
    }
};

document.addEventListener("DOMContentLoaded", () => {
    // Non-intrusive cloud sync hooks
    if (typeof logUserActivity === "function") {
        const _origLog = logUserActivity;
        logUserActivity = function(module, action, details = "") {
            _origLog(module, action, details);
            window.SajoBackend.call("logActivity", { module, action, details });
        };
    }
    const _origSaveInv = window.saveInvoice;
    if (typeof _origSaveInv === "function") {
        window.saveInvoice = function() {
            _origSaveInv();
            window.SajoBackend.syncSnapshot();
        };
    }
    setTimeout(() => window.SajoBackend.call("ping", { app: "InvoiceWala v3.0" }), 1500);
});




// ==========================================
// GOOGLE SHEETS AUTH (LOGIN + REGISTER) & NO SUBSCRIPTION LOGIC
// ==========================================
const SHEETS_API_URL = "https://script.google.com/macros/s/AKfycbzgdX7I_gxxlRA4iOPSGkFdzxwqEmHgm9I5OY1MfFbHjrqcc7rx1joZPghG7Co1Jrulcg/exec";

window.SheetsAPI = {
    async post(payload) {
        try {
            const res = await fetch(SHEETS_API_URL, {
                method: "POST",
                mode: "cors",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify(payload)
            });
            return await res.json();
        } catch (e) {
            return { ok: false, offline: true, message: e.message };
        }
    },
    getSession() {
        try { return JSON.parse(localStorage.getItem("imp_auth_user") || "null"); } catch (e) { return null; }
    },
    setSession(user) {
        localStorage.setItem("imp_auth_user", JSON.stringify(user));
        localStorage.setItem("app_activated", "true");
        localStorage.setItem("app_limit", "9999");
        localStorage.setItem("app_used_key", user.userId || user.mobile);
    },
    clearSession() {
        localStorage.removeItem("imp_auth_user");
        localStorage.removeItem("app_activated");
        sessionStorage.removeItem("demo_mode");
    }
};

function showAuthTab(mode) {
    const loginForm = document.getElementById("authLoginForm");
    const regForm = document.getElementById("authRegisterForm");
    const tLogin = document.getElementById("tabAuthLogin");
    const tReg = document.getElementById("tabAuthRegister");
    if (!loginForm || !regForm) return;
    if (mode === "register") {
        loginForm.style.display = "none";
        regForm.style.display = "block";
        tLogin?.classList.remove("active");
        tReg?.classList.add("active");
    } else {
        loginForm.style.display = "block";
        regForm.style.display = "none";
        tLogin?.classList.add("active");
        tReg?.classList.remove("active");
    }
}

async function loginWithSheets() {
    const mobile = (document.getElementById("loginMobile")?.value || "").trim();
    const password = (document.getElementById("loginPassword")?.value || "").trim();
    if (!mobile || !password) return alert("Enter mobile number and password.");
    showSajoLoader("Logging in...");
    const res = await window.SheetsAPI.post({ action: "login", mobile, password });
    hideSajoLoader();
    if (res && res.ok && res.user) {
        window.SheetsAPI.setSession(res.user);
        alert("Welcome, " + res.user.name + "!");
        location.reload();
    } else {
        alert((res && res.message) || "Login failed.");
    }
}

async function registerWithSheets() {
    const name = (document.getElementById("regName")?.value || "").trim();
    const mobile = (document.getElementById("regMobile")?.value || "").trim();
    const email = (document.getElementById("regEmail")?.value || "").trim();
    const password = (document.getElementById("regPassword")?.value || "").trim();
    if (!name || !mobile || !password) return alert("Name, Mobile, and Password are required.");
    showSajoLoader("Creating account...");
    const res = await window.SheetsAPI.post({ action: "register", name, mobile, email, password });
    hideSajoLoader();
    if (res && res.ok) {
        alert("Registration successful! Please login now.");
        showAuthTab("login");
        if (document.getElementById("loginMobile")) document.getElementById("loginMobile").value = mobile;
    } else {
        alert((res && res.message) || "Registration failed.");
    }
}

// Override legacy subscription/key activation checks
window.checkActivation = function() {
    const sess = window.SheetsAPI.getSession();
    const lock = document.getElementById("lockScreen");
    const app = document.getElementById("appLayout");
    if (sess && sess.userId) {
        if (lock) lock.style.display = "none";
        if (app) app.style.display = "flex";
        window.userAllowedLimit = 9999;
        if (typeof initDealersList === "function") initDealersList();
        if (typeof renderDashboardCards === "function") renderDashboardCards();
        if (document.getElementById("sidebarUserName")) document.getElementById("sidebarUserName").innerText = sess.name || sess.userId;
        if (document.getElementById("sidebarUserRole")) document.getElementById("sidebarUserRole").innerText = (sess.userId || "") + " (" + (sess.role || "USER") + ")";
    } else {
        if (lock) lock.style.display = "flex";
        if (app) app.style.display = "none";
    }
};

window.logoutApp = function() {
    if (confirm("Logout from your account?")) {
        window.SheetsAPI.clearSession();
        location.reload();
    }
};

// Sync saves to Google Sheets backend
document.addEventListener("DOMContentLoaded", () => {
    const sess = window.SheetsAPI.getSession();
    if (!sess) {
        const lock = document.getElementById("lockScreen");
        const app = document.getElementById("appLayout");
        const roam = document.getElementById("roamingAiAgent");
        if (lock) lock.style.display = "flex";
        if (app) app.style.display = "none";
        if (roam) roam.style.display = "none";
    }

    const origSaveInv = window.saveInvoice;
    if (typeof origSaveInv === "function") {
        window.saveInvoice = function() {
            origSaveInv();
            const u = window.SheetsAPI.getSession();
            if (u) {
                const invNo = document.getElementById("invoiceNo")?.value || "";
                const rec = {
                    id: "INV_" + Date.now(),
                    invoiceNo: invNo,
                    date: document.getElementById("currentDate")?.value || "",
                    dealerName: document.getElementById("h_name")?.innerText || "",
                    customerName: (document.getElementById("customerDetails")?.value || "").split("\n")[0] || "",
                    totalAmount: document.getElementById("grandTotal")?.innerText || "0"
                };
                window.SheetsAPI.post({ action: "saveInvoice", userId: u.userId, role: u.role, record: rec });
            }
        };
    }

    const origSaveDealer = window.saveNewDealer;
    if (typeof origSaveDealer === "function") {
        window.saveNewDealer = function() {
            origSaveDealer();
            const u = window.SheetsAPI.getSession();
            if (u) {
                const rec = {
                    id: "DLR_" + Date.now(),
                    shopName: document.getElementById("new_name")?.value || "",
                    proprietor: document.getElementById("new_prop")?.value || "",
                    contact: document.getElementById("new_contact")?.value || "",
                    gstin: document.getElementById("new_gstin")?.value || "",
                    address: document.getElementById("new_address")?.value || ""
                };
                window.SheetsAPI.post({ action: "saveDealer", userId: u.userId, role: u.role, record: rec });
            }
        };
    }

    const origAddFu = window.addFollowUp;
    if (typeof origAddFu === "function") {
        window.addFollowUp = function() {
            origAddFu();
            const u = window.SheetsAPI.getSession();
            if (u) {
                const rec = {
                    id: "FU_" + Date.now(),
                    name: document.getElementById("fuName")?.value || "",
                    mobile: document.getElementById("fuMobile")?.value || "",
                    date: document.getElementById("fuDate")?.value || "",
                    remark: document.getElementById("fuRemark")?.value || ""
                };
                window.SheetsAPI.post({ action: "saveFollowUp", userId: u.userId, role: u.role, record: rec });
            }
        };
    }
});


// ==========================================
// FULL SHEETS & DRIVE ACTION WIRING (FINAL)
// ==========================================
window.SheetsDriveBridge = {
    url: "https://script.google.com/macros/s/AKfycbzgdX7I_gxxlRA4iOPSGkFdzxwqEmHgm9I5OY1MfFbHjrqcc7rx1joZPghG7Co1Jrulcg/exec",
    async uploadBase64File(file, folderType = "General") {
        if (!file) return null;
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = async () => {
                const base64 = String(reader.result || "").split(",")[1] || "";
                const res = await window.SheetsAPI.post({
                    action: "uploadFile",
                    folderType,
                    fileName: file.name,
                    mimeType: file.type || "image/jpeg",
                    base64
                });
                resolve(res);
            };
            reader.readAsDataURL(file);
        });
    },
    async refreshCloudStats() {
        const u = window.SheetsAPI?.getSession?.();
        if (!u) return null;
        const res = await window.SheetsAPI.post({ action: "getDashboardStats", userId: u.userId, role: u.role });
        if (res && res.ok && res.stats) {
            const setT = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
            setT("kpiInvoices", res.stats.invoices ?? 0);
            setT("kpiCustomers", res.stats.customers ?? 0);
            setT("kpiDealers", res.stats.dealers ?? 0);
        }
        return res;
    }
};

document.addEventListener("DOMContentLoaded", () => {
    // Wire saveCustomer -> Google Sheets + optional Drive upload
    const origSaveCust = window.cdmSaveCustomer;
    if (typeof origSaveCust === "function") {
        window.cdmSaveCustomer = async function() {
            const file = document.getElementById("cdmOcrInput")?.files?.[0];
            let photoUrl = "";
            if (file && window.SheetsDriveBridge) {
                const up = await window.SheetsDriveBridge.uploadBase64File(file, "Customers");
                if (up && up.ok && up.url) photoUrl = up.url;
            }
            origSaveCust();
            const u = window.SheetsAPI?.getSession?.();
            if (u) {
                const rec = {
                    id: "CUST_" + Date.now(),
                    name: document.getElementById("cdmName")?.value || "",
                    mobile: document.getElementById("cdmMobile")?.value || "",
                    loanId: document.getElementById("cdmLoanId")?.value || "",
                    product: document.getElementById("cdmProduct")?.value || "",
                    imei: document.getElementById("cdmImei")?.value || "",
                    rate: document.getElementById("cdmRate")?.value || 0,
                    dp: document.getElementById("cdmDp")?.value || 0,
                    address: document.getElementById("cdmAddress")?.value || "",
                    photoUrl
                };
                window.SheetsAPI.post({ action: "saveCustomer", userId: u.userId, role: u.role, record: rec });
            }
        };
    }

    // Fetch cloud stats & records when logged in
    setTimeout(() => {
        if (window.SheetsAPI?.getSession?.()) {
            window.SheetsDriveBridge.refreshCloudStats();
            const u = window.SheetsAPI.getSession();
            window.SheetsAPI.post({ action: "getInvoices", userId: u.userId, role: u.role });
            window.SheetsAPI.post({ action: "getCustomers", userId: u.userId, role: u.role });
            window.SheetsAPI.post({ action: "getDealers", userId: u.userId, role: u.role });
            window.SheetsAPI.post({ action: "getFollowUps", userId: u.userId, role: u.role });
            if (u.role === "SUPER ADMIN") {
                window.SheetsAPI.post({ action: "getUsers", userId: u.userId, role: u.role });
                window.SheetsAPI.post({ action: "getAuditLogs", userId: u.userId, role: u.role });
            }
        }
    }, 1200);
});


// ==========================================
// BUG-FREE CLOUD HYDRATION & SAFE INIT
// ==========================================
window.addEventListener("load", () => {
    const splash = document.getElementById("loadingScreen");
    if (splash) {
        splash.style.opacity = "0";
        setTimeout(() => { splash.style.display = "none"; }, 250);
    }
});

async function hydrateCloudRecordsOnLogin() {
    const u = window.SheetsAPI?.getSession?.();
    if (!u || !window.SheetsAPI?.post) return;
    try {
        const invRes = await window.SheetsAPI.post({ action: "getInvoices", userId: u.userId, role: u.role });
        if (invRes && invRes.ok && Array.isArray(invRes.records) && invRes.records.length) {
            const map = JSON.parse(localStorage.getItem("saved_invoices_history") || "{}");
            invRes.records.forEach(r => {
                const key = r.InvoiceNo || r.RecordID;
                if (key && !map[key]) {
                    map[key] = {
                        timestamp: Date.now(),
                        currentDate: r.Date || "",
                        invoiceNo: key,
                        customerName: r.CustomerName || "Customer",
                        customerDetails: r.CustomerName || "",
                        dealerId: "",
                        dealerName: r.DealerName || "N/A",
                        totalAmount: r.TotalAmount || "0",
                        gstRate: "18",
                        inclusiveGst: true,
                        tvsToggle: false,
                        dpAmount: "",
                        items: []
                    };
                }
            });
            localStorage.setItem("saved_invoices_history", JSON.stringify(map));
            if (typeof renderDashboardCards === "function") renderDashboardCards();
        }
        const custRes = await window.SheetsAPI.post({ action: "getCustomers", userId: u.userId, role: u.role });
        if (custRes && custRes.ok && Array.isArray(custRes.records) && custRes.records.length) {
            const localCust = JSON.parse(localStorage.getItem("cdm_customers_db") || "[]");
            const existingIds = new Set(localCust.map(c => c.id));
            custRes.records.forEach(r => {
                const id = r.RecordID || ("CLOUD_" + r.Mobile);
                if (!existingIds.has(id)) {
                    localCust.push({
                        id,
                        ownerId: r.OwnerID || u.userId,
                        name: r.Name || "",
                        mobile: r.Mobile || "",
                        loanId: r.LoanID || "",
                        product: r.Product || "",
                        imei: r.IMEI || "",
                        rate: r.Rate || "0",
                        dp: r.DP || "0",
                        address: r.Address || "",
                        updatedAt: r.CreatedAt || ""
                    });
                }
            });
            localStorage.setItem("cdm_customers_db", JSON.stringify(localCust));
            if (typeof cdmRenderList === "function") cdmRenderList();
        }
    } catch (err) {
        console.warn("[Hydration]", err);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    setTimeout(hydrateCloudRecordsOnLogin, 1600);
});
