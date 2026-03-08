import { fmtCurrency, getCategoryBadgeClass } from '../utils/formatters.js';

export const renderFocusPage = () => {
    try {
        if (!window.store) return;
        const enums = window.store.getEnums();
        const flagFilter = document.getElementById('focus-filter-flag')?.value || '';

        const flagSelect = document.getElementById('focus-filter-flag');
        if (flagSelect && enums.FLAGS) {
            const current = flagSelect.value;
            flagSelect.innerHTML = '<option value="">全部标记</option>' +
                enums.FLAGS.map(f => `<option value="${f}" ${f === current ? 'selected' : ''}>${f}</option>`).join('');
        }

        const allFlagged = window.store.getTransactions({}).filter(tx => tx.flag);
        const filtered = flagFilter ? allFlagged.filter(tx => tx.flag === flagFilter) : allFlagged;

        const summaryGrid = document.getElementById('focus-summary-grid');
        if (summaryGrid) {
            const byFlag = {};
            allFlagged.forEach(tx => {
                if (!byFlag[tx.flag]) byFlag[tx.flag] = { count: 0, total: 0 };
                byFlag[tx.flag].count++;
                byFlag[tx.flag].total += tx.amount;
            });
            summaryGrid.innerHTML = Object.entries(byFlag).map(([flag, data]) => `
                <article class="stat-card glass" style="cursor:pointer;" onclick="document.getElementById('focus-filter-flag').value='${flag}';window.app.renderFocusPage()">
                    <div class="stat-card__icon"><i class="fa-solid fa-tag" style="color:var(--color-primary)"></i></div>
                    <div class="stat-card__body">
                        <h2 class="stat-card__label">${flag}</h2>
                        <p class="stat-card__value" style="font-size:1.2rem">${fmtCurrency(data.total)}</p>
                        <p style="font-size:0.8rem;color:var(--text-muted)">${data.count} 条记录</p>
                    </div>
                </article>`).join('');
        }

        const tbody = document.getElementById('focus-tx-tbody');
        const summaryEl = document.getElementById('focus-tx-summary');
        if (!tbody) return;

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="padding:2.5rem;color:var(--text-muted)"><i class="fa-solid fa-star" style="font-size:2rem;display:block;margin-bottom:.5rem;opacity:.3"></i>暂无特别关注记录</td></tr>`;
            if (summaryEl) summaryEl.textContent = '';
            return;
        }

        tbody.innerHTML = filtered.sort((a, b) => new Date(b.date) - new Date(a.date)).map(tx => {
            const isIncome = tx.category === '收入';
            const isExpense = tx.category === '支出';
            const amountClass = isIncome ? 'text-income' : isExpense ? 'text-expense' : '';
            const sign = isIncome ? '+' : isExpense ? '-' : '';
            return `<tr>
                <td>${tx.date}</td>
                <td><span class="${getCategoryBadgeClass(tx.category)}">${tx.category}</span></td>
                <td>${tx.type || '-'}</td>
                <td>${tx.operator || tx.member || '-'}</td>
                <td style="max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${tx.note || '-'}</td>
                <td><span class="badge badge--flag">${tx.flag}</span></td>
                <td class="text-right ${amountClass}"><strong>${sign}${fmtCurrency(tx.amount)}</strong></td>
                <td class="text-center">
                    <button class="btn-delete" data-delete-id="${tx.id}" aria-label="删除"><i class="fa-solid fa-trash-can"></i></button>
                </td>
            </tr>`;
        }).join('');

        const totalIncome = filtered.filter(t => t.category === '收入').reduce((s, t) => s + t.amount, 0);
        const totalExpense = filtered.filter(t => t.category === '支出').reduce((s, t) => s + t.amount, 0);
        if (summaryEl) {
            summaryEl.textContent = `共${filtered.length} 笔 |  收入 ${fmtCurrency(totalIncome)}  |  支出 ${fmtCurrency(totalExpense)}`;
        }
    } catch (e) {
        console.error('[Focus.renderFocusPage]', e);
    }
};
