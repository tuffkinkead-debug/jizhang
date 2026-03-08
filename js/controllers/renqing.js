import { fmtCurrency } from '../utils/formatters.js';
import { showToast } from '../utils/dom.js';

export const renderRenqingPage = () => {
    try {
        if (!window.store) return;
        const contactFilter = document.getElementById('rq-filter-contact')?.value || '';
        const records = window.store.getRenqing(contactFilter ? { contactName: contactFilter } : {});
        const allRecords = window.store.getRenqing();

        const contacts = [...new Set(allRecords.map(r => r.contactName))].sort();
        const events = [...new Set(allRecords.map(r => r.eventName))].sort();

        const filterEl = document.getElementById('rq-filter-contact');
        if (filterEl) {
            filterEl.innerHTML = '<option value="">——所有往来对象——</option>' +
                contacts.map(c => `<option value="${c}" ${c === contactFilter ? 'selected' : ''}>${c}</option>`).join('');
        }

        const cListEl = document.getElementById('rq-contact-list');
        if (cListEl) cListEl.innerHTML = contacts.map(c => `<option value="${c}"></option>`).join('');
        const eListEl = document.getElementById('rq-event-list');
        if (eListEl) eListEl.innerHTML = events.map(e => `<option value="${e}"></option>`).join('');

        const totalOut = allRecords.filter(r => r.direction === '我送出').reduce((s, r) => s + r.amount, 0);
        const totalIn = allRecords.filter(r => r.direction === '我收到').reduce((s, r) => s + r.amount, 0);
        const unsettled = allRecords.filter(r => !r.settled).length;
        const summaryEl = document.getElementById('rq-summary-row');
        if (summaryEl) {
            summaryEl.innerHTML = `
                <div class="rq-stat-badge rq-out"><i class="fa-solid fa-arrow-up-right-from-square"></i><span>送出</span><strong>${fmtCurrency(totalOut)}</strong></div>
                <div class="rq-stat-badge rq-in"><i class="fa-solid fa-arrow-down-left"></i><span>收到</span><strong>${fmtCurrency(totalIn)}</strong></div>
                <div class="rq-stat-badge rq-net ${totalIn - totalOut >= 0 ? 'pos' : 'neg'}"><i class="fa-solid fa-scale-balanced"></i><span>净额:</span><strong>${fmtCurrency(totalIn - totalOut)}</strong></div>
                <div class="rq-stat-badge"><i class="fa-regular fa-clock"></i><span>未还清</span><strong>${unsettled} 笔</strong></div>
            `;
        }

        const listEl = document.getElementById('rq-list');
        if (!listEl) return;
        if (records.length === 0) {
            listEl.innerHTML = `<div class="empty-state"><i class="fa-solid fa-gift"></i><p>暂无人情记录</p></div>`;
            return;
        }
        
        listEl.innerHTML = records.map(r => `
            <div class="rq-record-card ${r.settled ? 'settled' : ''}" data-id="${r.id}">
                <div class="rq-record-main">
                    <div class="rq-record-who">
                        <a href="javascript:void(0)" class="rq-contact rq-drill-link" onclick="window.app.openRqDetail('contactName', '${r.contactName}')"><i class="fa-regular fa-user" style="font-size:0.8em;opacity:0.6;margin-right:2px"></i>${r.contactName}</a>
                        <a href="javascript:void(0)" class="rq-event rq-drill-link" onclick="window.app.openRqDetail('eventName', '${r.eventName}')"><i class="fa-regular fa-calendar-star" style="font-size:0.8em;opacity:0.6;margin-right:2px"></i>${r.eventName}</a>
                        <span class="rq-date">${r.date}</span>
                    </div>
                    <div class="rq-record-meta">
                        <span class="badge ${r.direction === '我送出' ? 'badge--expense' : 'badge--income'}">${r.direction}</span>
                        ${r.note ? `<span class="rq-note">${r.note}</span>` : ''}
                    </div>
                </div>
                <div class="rq-record-right">
                    <span class="rq-amount ${r.direction === '我送出' ? 'text-expense' : 'text-income'}">${r.direction === '我送出' ? '-' : '+'}${fmtCurrency(r.amount)}</span>
                    <div class="rq-record-actions">
                        <button class="btn btn--sm ${r.settled ? 'btn--secondary' : 'btn--primary'} rq-btn-settle" data-id="${r.id}" title="${r.settled ? '撤销还清' : '标记还清'}">
                            <i class="fa-solid ${r.settled ? 'fa-rotate-back' : 'fa-check'}"></i>
                        </button>
                        <button class="btn btn--sm rq-btn-delete" data-id="${r.id}" title="删除" style="background:var(--color-expense-alpha);color:var(--color-expense)">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        listEl.querySelectorAll('.rq-btn-settle').forEach(btn => {
            btn.addEventListener('click', () => {
                const rec = window.store.getRenqing().find(r => r.id === btn.dataset.id);
                if (rec) {
                    window.store.updateRenqing(btn.dataset.id, { settled: !rec.settled });
                    renderRenqingPage();
                }
            });
        });
        listEl.querySelectorAll('.rq-btn-delete').forEach(btn => {
            btn.addEventListener('click', () => {
                if (confirm('确认删除该条人情记录!')) {
                    window.store.deleteRenqing(btn.dataset.id);
                    renderRenqingPage();
                }
            });
        });
    } catch (e) {
        console.error('[Renqing.renderRenqingPage]', e);
    }
};

export const onRenqingFormSubmit = (e) => {
    e.preventDefault();
    const errEl = document.getElementById('rq-form-error');
    try {
        const contactName = document.getElementById('rq-contact').value.trim();
        const eventName = document.getElementById('rq-event').value.trim();
        const date = document.getElementById('rq-date').value;
        const direction = document.getElementById('rq-direction').value;
        const amount = parseFloat(document.getElementById('rq-amount').value);
        const note = document.getElementById('rq-note').value;

        if (!contactName || !eventName || !date || !amount || amount <= 0) {
            if (errEl) { errEl.textContent = '请填写姓名、事件、日期和有效金额'; errEl.hidden = false; }
            return;
        }
        if (errEl) errEl.hidden = true;

        window.store.addRenqing({ contactName, eventName, date, direction, amount, note });
        showToast(`已记录与 ${contactName} 的人情往来`, 'success');

        document.getElementById('rq-contact').value = '';
        document.getElementById('rq-event').value = '';
        document.getElementById('rq-amount').value = '';
        document.getElementById('rq-note').value = '';

        renderRenqingPage();
    } catch (err) {
        console.error('[Renqing.onRenqingFormSubmit]', err);
        if (errEl) { errEl.textContent = '保存失败，请重试'; errEl.hidden = false; }
    }
};

export const openRqDetail = (queryType, queryValue) => {
    const modal = document.getElementById('rq-detail-modal');
    const tbody = document.getElementById('rq-modal-tbody');
    const summary = document.getElementById('rq-modal-summary');
    const titleSpan = document.getElementById('rq-modal-title');
    const subtitleP = document.getElementById('rq-modal-subtitle');
    const iconI = document.getElementById('rq-modal-icon');
    
    if (!modal || !tbody) return;

    const allRecords = window.store.getRenqing();
    const records = allRecords.filter(r => r[queryType] === queryValue);
    records.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (queryType === 'contactName') {
        titleSpan.textContent = '与TA的人情往来';
        subtitleP.textContent = `对象：${queryValue}`;
        iconI.className = 'fa-solid fa-user-group';
    } else {
        titleSpan.textContent = '事件人情往来';
        subtitleP.textContent = `名目：${queryValue}`;
        iconI.className = 'fa-solid fa-calendar-star';
    }

    const totalOut = records.filter(r => r.direction === '我送出').reduce((s, r) => s + r.amount, 0);
    const totalIn = records.filter(r => r.direction === '我收到').reduce((s, r) => s + r.amount, 0);
    const net = totalIn - totalOut;

    summary.innerHTML = `
        <div class="rq-md-stat"><span class="lbl"><i class="fa-solid fa-arrow-up-right-from-square" style="color:var(--color-expense)"></i>总计送出</span><span class="val text-expense">${fmtCurrency(totalOut)}</span></div>
        <div class="rq-md-stat"><span class="lbl"><i class="fa-solid fa-arrow-down-left" style="color:var(--color-income)"></i>总计收到</span><span class="val text-income">${fmtCurrency(totalIn)}</span></div>
        <div class="rq-md-stat" style="background:${net >= 0 ? 'var(--color-income-alpha)' : 'var(--color-expense-alpha)'};border-color:${net >= 0 ? 'var(--color-income)' : 'var(--color-expense)'}">
            <span class="lbl" style="color:${net >= 0 ? 'var(--color-income)' : 'var(--color-expense)'}"><i class="fa-solid fa-scale-balanced"></i>净结差额</span>
            <span class="val" style="color:${net >= 0 ? 'var(--color-income)' : 'var(--color-expense)'}">${net >= 0 ? '+' : ''}${fmtCurrency(net)}</span>
        </div>
    `;

    if (records.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:2rem;">无记录</td></tr>`;
    } else {
        tbody.innerHTML = records.map(r => `
            <tr>
                <td style="white-space:nowrap;color:var(--text-sub);font-size:0.85rem">${r.date}</td>
                <td><strong>${r.contactName}</strong></td>
                <td>${r.eventName}</td>
                <td><span class="badge ${r.direction === '我送出' ? 'badge--expense' : 'badge--income'}">${r.direction}</span></td>
                <td class="text-right ${r.direction === '我送出' ? 'text-expense' : 'text-income'}">
                    ${r.direction === '我送出' ? '-' : '+'}${fmtCurrency(r.amount)}
                    ${r.note ? `<div style="font-size:0.75rem;color:var(--text-muted);margin-top:2px;">${r.note}</div>` : ''}
                </td>
            </tr>
        `).join('');
    }

    modal.hidden = false;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
};

export const closeRqDetail = () => {
    const modal = document.getElementById('rq-detail-modal');
    if (modal) {
        modal.hidden = true;
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
};
