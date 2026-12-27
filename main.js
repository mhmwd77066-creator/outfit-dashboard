let isPrivacyMode = false;

window.onload = function() {
    refreshUI();
};

function togglePrivacy() {
    isPrivacyMode = !isPrivacyMode;
    refreshUI();
}

function getFormattedToday() {
    const now = new Date();
    const days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const dayName = days[now.getDay()];
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    return `يوم: ${dayName} - ${year}/${month}/${day}`;
}

function getFormattedTime() {
    const now = new Date();
    let hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'م' : 'ص';
    hours = hours % 12;
    hours = hours ? hours : 12; 
    const strHours = hours.toString().padStart(2, '0');
    return `🕒 الساعة ${strHours}:${minutes} ${ampm}`;
}

function editInventory(idx, field, newValue) {
    let inv = JSON.parse(localStorage.getItem('0utfitInventory')) || [];
    if (field === 'cost' || field === 'qty') newValue = parseFloat(newValue) || 0;
    inv[idx][field] = newValue;
    localStorage.setItem('0utfitInventory', JSON.stringify(inv));
    refreshUI();
}

function editSale(id, field, newValue) {
    let sales = JSON.parse(localStorage.getItem('0utfitSales')) || [];
    let sale = sales.find(s => s.id === id);
    if (sale) {
        if (field === 'sell' || field === 'cost' || field === 'qty') {
            newValue = parseFloat(newValue) || 0;
            sale[field] = newValue;
            sale.profit = (sale.sell * sale.qty) - (sale.cost * sale.qty);
        } else {
            sale[field] = newValue;
        }
        localStorage.setItem('0utfitSales', JSON.stringify(sales));
        refreshUI();
    }
}

// دالة إرسال الواتساب المعدلة مع تنظيف الرقم وكتابة اسم العميل
function sendWhatsAppMessage(phone, clientName) {
    if (!phone) return;

    let cleanPhone = phone.replace(/\D/g, '');

    if (cleanPhone.startsWith('0')) {
        cleanPhone = '20' + cleanPhone.substring(1);
    } else if (!cleanPhone.startsWith('20') && cleanPhone.length === 10) {
        cleanPhone = '20' + cleanPhone;
    }

    const nameText = clientName && clientName.trim() !== '' ? clientName.trim() : 'يا بطل';
    const message = `أهلاً بك يا ${nameText}
شكراً لاختيارك لنا ، يسعدنا جداً انضمامك لعائلة عملائنا المميزين.  وفي انتظارك دائماً, كل جديد عندنا. لو عندك أي استفسار أو حبيت تطلب تاني، إحنا موجودين دايماً لخدمتك! � وده لينك الجروب والاكونتات الخاصة بينا  
    1 لينك جروب الواتساب  = https://chat.whatsapp.com/DlPuiice0hXLkhvZ3p0soR?s=cl&p=i&mlu=4&ilr=4
    2 اكونت التيك توك = https://www.tiktok.com/@mahmoud.rabie564?_r=1&_t=ZS-99lN1xe2Hvm
    3 اكونت الفيس  بوك= https://www.facebook.com/share/18DjXzhH4N/?mibextid=wwXIfr `;
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
}

function startNewMonth() {
    const name = prompt("سمّي الشهر الجديد (مثلاً: شهر أغسطس / شهر سبتمبر):");
    if (name) {
        localStorage.setItem('0utfitCurrentMonthName', name);
        localStorage.setItem('0utfitSales', JSON.stringify([]));
        localStorage.setItem('0utfitCurrentDayName', getFormattedToday());
        refreshUI();
    }
}

function finishDay() {
    const todayFormatted = getFormattedToday();
    localStorage.setItem('0utfitCurrentDayName', todayFormatted);
    alert(`تم فتح وسجلات اليوم تلقائياً: ${todayFormatted}`);
    refreshUI();
}

function makeSale() {
    let day = localStorage.getItem('0utfitCurrentDayName') || getFormattedToday();

    const name = document.getElementById('saleItemSelect').value,
          price = parseFloat(document.getElementById('salePrice').value),
          qtyToSell = parseInt(document.getElementById('saleQty').value),
          clientName = document.getElementById('clientName').value,
          phone = document.getElementById('clientPhone').value;

    if (name && price && qtyToSell > 0) {
        let inv = JSON.parse(localStorage.getItem('0utfitInventory')) || [];
        let item = inv.find(i => i.name === name);

        if (item && item.qty >= qtyToSell) {
            let sales = JSON.parse(localStorage.getItem('0utfitSales')) || [];
            const timeStr = getFormattedTime();

            sales.push({
                id: Date.now(),
                day: day,
                item: `${name} (${timeStr})`,
                cost: item.cost,
                sell: price,
                qty: qtyToSell,
                clientName: clientName,
                clientPhone: phone,
                profit: (price - item.cost) * qtyToSell,
                type: 'sale'
            });
            item.qty -= qtyToSell;
            localStorage.setItem('0utfitInventory', JSON.stringify(inv));
            localStorage.setItem('0utfitSales', JSON.stringify(sales));
            
            if (phone && phone.trim().length >= 10) {
                sendWhatsAppMessage(phone, clientName);
            }

            refreshUI();
            document.getElementById('salePrice').value = '';
            document.getElementById('saleQty').value = '1';
            document.getElementById('clientName').value = '';
            document.getElementById('clientPhone').value = '';
        } else {
            alert("المخزن لا يكفي هذه الكمية!");
        }
    }
}

function makeReturn() {
    let day = localStorage.getItem('0utfitCurrentDayName') || getFormattedToday();
    const name = document.getElementById('returnItemSelect').value,
          refundPrice = parseFloat(document.getElementById('returnPrice').value),
          returnQty = parseInt(document.getElementById('returnQty').value);

    if (name && !isNaN(refundPrice) && returnQty > 0) {
        let inv = JSON.parse(localStorage.getItem('0utfitInventory')) || [];
        let item = inv.find(i => i.name === name);

        let itemCost = item ? item.cost : 0;
        
        if (item) {
            item.qty += returnQty;
        } else {
            inv.push({ name: name, cost: 0, qty: returnQty });
        }

        let sales = JSON.parse(localStorage.getItem('0utfitSales')) || [];
        const timeStr = getFormattedTime();

        sales.push({
            id: Date.now(),
            day: day,
            item: `🔄 مرتجع: ${name} (${timeStr})`,
            cost: itemCost,
            sell: -refundPrice,
            qty: returnQty,
            profit: -((refundPrice - itemCost) * returnQty),
            type: 'return'
        });

        localStorage.setItem('0utfitInventory', JSON.stringify(inv));
        localStorage.setItem('0utfitSales', JSON.stringify(sales));

        refreshUI();
        document.getElementById('returnPrice').value = '';
        document.getElementById('returnQty').value = '1';
        alert("تم إرجاع المنتج للمخزن وخصم القيمة بنجاح ✅");
    } else {
        alert("يرجى ملء جميع بيانات المرتجع بشكل صحيح!");
    }
}

function addToInventory() {
    const name = document.getElementById('itemName').value,
          cost = parseFloat(document.getElementById('itemCost').value),
          qty = parseInt(document.getElementById('itemQty').value);
    if (name && !isNaN(cost) && !isNaN(qty)) {
        let inv = JSON.parse(localStorage.getItem('0utfitInventory')) || [];
        inv.push({ name, cost, qty });
        localStorage.setItem('0utfitInventory', JSON.stringify(inv));
        refreshUI();
        document.getElementById('itemName').value = ''; 
        document.getElementById('itemCost').value = ''; 
        document.getElementById('itemQty').value = '';
    }
}

function addExpense() {
    let day = localStorage.getItem('0utfitCurrentDayName') || getFormattedToday();
    const name = document.getElementById('expName').value,
          price = parseFloat(document.getElementById('expPrice').value);
    if (name && price) {
        let sales = JSON.parse(localStorage.getItem('0utfitSales')) || [];
        sales.push({ id: Date.now(), day: day, item: name, cost: 0, sell: 0, qty: 1, profit: -price, type: 'expense' });
        localStorage.setItem('0utfitSales', JSON.stringify(sales));
        refreshUI();
        document.getElementById('expName').value = '';
        document.getElementById('expPrice').value = '';
    }
}

function refreshUI() {
    const inv = JSON.parse(localStorage.getItem('0utfitInventory')) || [],
          sales = JSON.parse(localStorage.getItem('0utfitSales')) || [];
    const month = localStorage.getItem('0utfitCurrentMonthName') || "الشهر الحالي";
    const day = localStorage.getItem('0utfitCurrentDayName') || getFormattedToday();

    document.getElementById('0utfitCurrentMonthTitle').innerText = `Ebn El Haj Dashboard | ${month} (${day})`;

    // حساب إجمالي قيمة البضاعة الموجودة في المخزن (أسعار الجملة)
    let totalInvValue = 0;

    const invTbody = document.querySelector('#inventoryTable tbody'); 
    invTbody.innerHTML = '';
    const saleSelect = document.getElementById('saleItemSelect'); 
    const returnSelect = document.getElementById('returnItemSelect');
    
    saleSelect.innerHTML = '<option value="">اختر المنتج...</option>';
    returnSelect.innerHTML = '<option value="">اختر المنتج المسترجع...</option>';
    
    inv.forEach((i, idx) => {
        // إضافة القيمة بسعر الجملة
        totalInvValue += (i.cost * i.qty);

        if(i.qty > 0) saleSelect.innerHTML += `<option value="${i.name}">${i.name} (${i.qty})</option>`;
        returnSelect.innerHTML += `<option value="${i.name}">${i.name}</option>`;

        const displayCost = isPrivacyMode ? "****" : `${i.cost} ج.م`;
        invTbody.innerHTML += `<tr>
            <td contenteditable="true" onblur="editInventory(${idx}, 'name', this.innerText)">${i.name}</td>
            <td contenteditable="true" onblur="editInventory(${idx}, 'cost', this.innerText)">${displayCost}</td>
            <td contenteditable="true" onblur="editInventory(${idx}, 'qty', this.innerText)">${i.qty}</td>
            <td><button onclick="deleteInv(${idx})" style="background:red; color:white; border-radius:5px; padding:4px 8px;">حذف</button></td>
        </tr>`;
    });

    const container = document.getElementById('daysLogContainer'); 
    container.innerHTML = '';
    const grouped = {};
    sales.forEach(s => { if(!grouped[s.day]) grouped[s.day] = []; grouped[s.day].push(s); });

    let tS = 0, tP = 0, tE = 0;
    for(let d in grouped) {
        let daySalesTotal = 0;
        let dayExpTotal = 0;

        let dayHtml = `<div class="day-card" style="margin-bottom:20px; border:1px solid #cbd5e1; background:#fff; border-radius:10px; overflow:hidden;">
            <div style="background:#1a365d; color:white; padding:10px 15px; font-weight:bold; font-size:1.05rem;">
                📅 ${d}
            </div>
            <table style="width:100%">
                <thead>
                    <tr style="background:#f8fafc; color:#1a365d;">
                        <th>البيان والوقت</th>
                        <th>الكمية</th>
                        <th>القيمة</th>
                        <th>حذف</th>
                    </tr>
                </thead>
                <tbody>`;

        grouped[d].forEach(item => {
            let totalRow = item.type === 'sale' ? (item.sell * item.qty) : (item.type === 'return' ? (item.sell * item.qty) : Math.abs(item.profit));
            
            if(item.type === 'sale' || item.type === 'return') {
                tS += totalRow;
                daySalesTotal += totalRow;
            } else {
                tE += totalRow;
                dayExpTotal += totalRow;
            }
            tP += item.profit;

            const displayRowVal = isPrivacyMode ? "****" : `${totalRow} ج.م`;

            dayHtml += `<tr>
                <td contenteditable="true" onblur="editSale(${item.id}, 'item', this.innerText)">${item.item}</td>
                <td contenteditable="true" onblur="editSale(${item.id}, 'qty', this.innerText)">${item.qty}</td>
                <td contenteditable="true" onblur="editSale(${item.id}, 'sell', this.innerText)">${displayRowVal}</td>
                <td><button onclick="deleteEntry(${item.id})" style="background:transparent; border:none; cursor:pointer;">🗑️</button></td>
            </tr>`;
        });

        const displayDaySales = isPrivacyMode ? "****" : `${daySalesTotal} ج.م`;
        const displayDayExp = isPrivacyMode ? "****" : `${dayExpTotal} ج.م`;

        dayHtml += `</tbody></table>
            <div style="background:#f1f5f9; padding:10px 15px; display:flex; gap:20px; font-size:0.95rem; font-weight:bold; border-top:1px solid #e2e8f0;">
                <span>💰 صافي مبيعات اليوم: ${displayDaySales}</span>
                <span>💸 مصاريف: ${displayDayExp}</span>
            </div>
        </div>`;
        container.innerHTML += dayHtml;
    }

    document.getElementById('totalSales').innerText = isPrivacyMode ? "****" : tS;
    document.getElementById('totalExp').innerText = isPrivacyMode ? "****" : tE;
    document.getElementById('netProfit').innerText = isPrivacyMode ? "****" : tP;
    document.getElementById('totalInventoryValue').innerText = isPrivacyMode ? "****" : totalInvValue;

    displayArchive();
}

function deleteEntry(id) {
    let sales = JSON.parse(localStorage.getItem('0utfitSales')) || [];
    sales = sales.filter(s => s.id !== id);
    localStorage.setItem('0utfitSales', JSON.stringify(sales));
    refreshUI();
}

function deleteInv(idx) {
    let inv = JSON.parse(localStorage.getItem('0utfitInventory')) || [];
    inv.splice(idx, 1);
    localStorage.setItem('0utfitInventory', JSON.stringify(inv));
    refreshUI();
}

function archiveMonth() {
    const sales = JSON.parse(localStorage.getItem('0utfitSales')) || [],
          month = localStorage.getItem('0utfitCurrentMonthName');
    if(month && sales.length > 0) {
        if(confirm(`هل تريد تقفيل ${month} وأرشفته نهائياً؟`)){
            let arc = JSON.parse(localStorage.getItem('0utfitArchive')) || [];
            arc.push({ label: month, data: sales });
            localStorage.setItem('0utfitArchive', JSON.stringify(arc));
            localStorage.removeItem('0utfitSales');
            localStorage.removeItem('0utfitCurrentMonthName');
            localStorage.removeItem('0utfitCurrentDayName');
            refreshUI();
        }
    } else {
        alert("لا يوجد شهر حالي أو مبيعات لأرشفتها!");
    }
}

function displayArchive() {
    const arc = JSON.parse(localStorage.getItem('0utfitArchive')) || [];
    const container = document.getElementById('archiveContainer'); 
    container.innerHTML = '';
    arc.forEach((w, idx) => {
        container.innerHTML += `<div class="archive-item" style="padding:10px; border-bottom:1px solid #eee; display:flex; justify-content:space-between;">
            <span>📂 ${w.label}</span>
            <div>
                <button onclick="restoreFromArchive(${idx})">تعديل ✏️</button>
                <button onclick="deleteArchive(${idx})" style="background:red; color:white;">حذف 🗑️</button>
            </div>
        </div>`;
    });
}

function restoreFromArchive(idx) {
    const arc = JSON.parse(localStorage.getItem('0utfitArchive')) || [];
    const month = arc[idx];
    localStorage.setItem('0utfitCurrentMonthName', month.label);
    localStorage.setItem('0utfitSales', JSON.stringify(month.data));
    arc.splice(idx, 1);
    localStorage.setItem('0utfitArchive', JSON.stringify(arc));
    refreshUI();
}

function deleteArchive(idx) {
    if(confirm("حذف هذا الشهر نهائياً من الأرشيف؟")){
        let arc = JSON.parse(localStorage.getItem('0utfitArchive')) || [];
        arc.splice(idx, 1);
        localStorage.setItem('0utfitArchive', JSON.stringify(arc));
        refreshUI();
    }
}

function exportToExcel() {
    const sales = JSON.parse(localStorage.getItem('0utfitSales')) || [];
    if(sales.length === 0) return alert("لا توجد بيانات مبيعات لتصديرها!");
    const ws = XLSX.utils.json_to_sheet(sales);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales");
    XLSX.writeFile(wb, "Ebn_El_Haj_Monthly_Report.xlsx");
}