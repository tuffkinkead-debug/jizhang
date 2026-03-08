import { appState } from './appState.js';
import { fmtCurrency, getCategoryBadgeClass } from '../utils/formatters.js';

export const renderCalendarPage = () => {
    try {
        if (!window.store) return;
        const [y, m] = appState.currentMonth.split('-');
        const date = new Date(y, m - 1, 1);
        const year = date.getFullYear();
        const month = date.getMonth();

        const grid = document.getElementById('calendar-days-container');
        if (!grid) return;

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const txs = window.store.getTransactions({ month: appState.currentMonth });
        const txByDate = {};
        txs.forEach(tx => {
            if (!txByDate[tx.date]) txByDate[tx.date] = { income: 0, expense: 0, count: 0 };
            const amt = parseFloat(tx.amount) || 0;
            if (tx.category === '收入') txByDate[tx.date].income += amt;
            else if (tx.category === '支出') txByDate[tx.date].expense += amt;
            txByDate[tx.date].count++;
        });

        const todayStr = new Date().toISOString().split('T')[0];

        let html = '';
        for (let i = 0; i < (firstDay === 0 ? 6 : firstDay - 1); i++) {
            html += `<div class="calendar-day empty"></div>`;
        }

        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const data = txByDate[dateStr];
            const isToday = dateStr === todayStr ? 'today' : '';
            const isSelected = appState.selectedDates.has(dateStr) ? 'selected' : '';

            let content = `<div class="date-num">${d}</div>`;
            if (data) {
                if (data.income > 0) content += `<div class="cal-sum cx-in">+${Math.round(data.income)}</div>`;
                if (data.expense > 0) content += `<div class="cal-sum cx-out">-${Math.round(data.expense)}</div>`;
            }

            html += `<div class="calendar-day ${isToday} ${isSelected}" data-date="${dateStr}">${content}</div>`;
        }
        grid.innerHTML = html;
        bindCalendarDragEvents();
    } catch (e) {
        console.error('[Calendar.renderCalendarPage]', e);
    }
};

const bindCalendarDragEvents = () => {
    const grid = document.getElementById('calendar-grid');
    if (!grid) return;

    const toggleCalendarDate = (dateStr, forceAction = null) => {
        if (forceAction === 'add') appState.selectedDates.add(dateStr);
        else if (forceAction === 'remove') appState.selectedDates.delete(dateStr);
        else {
            if (appState.selectedDates.has(dateStr)) appState.selectedDates.delete(dateStr);
            else appState.selectedDates.add(dateStr);
        }
        const dayEl = document.querySelector(`.calendar-day[data-date="${dateStr}"]`);
        if (dayEl) dayEl.classList.toggle('selected', appState.selectedDates.has(dateStr));
    };

    grid.onmousedown = (e) => {
        const day = e.target.closest('.calendar-day:not(.empty)');
        if (!day) {
            appState.selectedDates.clear();
            grid.querySelectorAll('.calendar-day.selected').forEach(el => el.classList.remove('selected'));
            renderCalendarDetail();
            return;
        }
        appState.isCalendarDragging = true;
        const dateStr = day.dataset.date;
        appState.calendarDragAction = appState.selectedDates.has(dateStr) ? 'remove' : 'add';
        toggleCalendarDate(dateStr, appState.calendarDragAction);
        renderCalendarDetail();
    };

    grid.onmouseover = (e) => {
        if (!appState.isCalendarDragging) return;
        const day = e.target.closest('.calendar-day:not(.empty)');
        if (day) {
            toggleCalendarDate(day.dataset.date, appState.calendarDragAction);
            renderCalendarDetail();
        }
    };

    document.onmouseup = () => {
        if (appState.isCalendarDragging) {
            appState.isCalendarDragging = false;
        }
    };
};

export const renderCalendarDetail = () => {
    const titleEl = document.getElementById('cal-detail-title');
    const tbody = document.getElementById('cal-tx-tbody');
    const summaryEl = document.getElementById('cal-tx-summary');
    if (!tbody || !window.store) return;

    const memberFilter = document.getElementById('cal-filter-member')?.value || '';
    const categoryFilter = document.getElementById('cal-filter-category')?.value || '';

    const filters = { month: appState.currentMonth };
    if (memberFilter) filters.member = memberFilter;
    if (categoryFilter) filters.category = categoryFilter;

    let txs = window.store.getTransactions(filters);

    const hasSelection = appState.selectedDates.size > 0;
    if (hasSelection) {
        txs = txs.filter(tx => appState.selectedDates.has(tx.date));
    }

    const label = hasSelection
        ? `已选中 ${appState.selectedDates.size} 天的账单`
        : `${appState.currentMonth} 当月全部`;
    if (titleEl) titleEl.textContent = label;

    if (txs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="padding:2rem;color:var(--text-muted)">暂无记录</td></tr>`;
        if (summaryEl) summaryEl.textContent = '';
        return;
    }

    tbody.innerHTML = txs.map(tx => {
        const isIncome = tx.category === '收入';
        const isExpense = tx.category === '支出';
        const amountClass = isIncome ? 'text-income' : isExpense ? 'text-expense' : '';
        const sign = isIncome ? '+' : isExpense ? '-' : '';
        return `<tr>
            <td>${tx.date}</td>
            <td><span class="${getCategoryBadgeClass(tx.category)}">${tx.category}</span></td>
            <td>${tx.type || '-'}</td>
            <td>${tx.operator || tx.member || '-'}</td>
            <td>${tx.account || (tx.transferFrom ? `${tx.transferFrom}至${tx.transferTo}` : '-')}</td>
            <td style="max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${tx.note || '-'}</td>
            <td class="text-right ${amountClass}"><strong>${sign}${fmtCurrency(tx.amount)}</strong></td>
            <td class="text-center">
                <button class="btn-delete" data-delete-id="${tx.id}" aria-label="删除"><i class="fa-solid fa-trash-can"></i></button>
            </td>
        </tr>`;
    }).join('');

    const totalIncome = txs.filter(t => t.category === '收入').reduce((s, t) => s + t.amount, 0);
    const totalExpense = txs.filter(t => t.category === '支出').reduce((s, t) => s + t.amount, 0);
    if (summaryEl) {
        summaryEl.textContent = `共 ${txs.length} 笔 | 收入 ${fmtCurrency(totalIncome)} | 支出 ${fmtCurrency(totalExpense)} | 净额: ${fmtCurrency(totalIncome - totalExpense)}`;
    }
};
