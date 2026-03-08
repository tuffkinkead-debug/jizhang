import { appState } from './appState.js';
import { fmtCurrency } from '../utils/formatters.js';

export const updateStatsCards = () => {
    try {
        if (!window.store) return;
        const stats = window.store.getMonthlyStats(appState.currentMonth);
        const total = window.store.getTotalAssets();

        const elTotal = document.getElementById('stat-total');
        const elIncome = document.getElementById('stat-income');
        const elExpense = document.getElementById('stat-expense');
        const elNet = document.getElementById('stat-net');

        if (elTotal) elTotal.textContent = fmtCurrency(total);
        if (elIncome) elIncome.textContent = fmtCurrency(stats.income);
        if (elExpense) elExpense.textContent = fmtCurrency(stats.expense);

        if (elNet) {
            elNet.textContent = fmtCurrency(stats.net);
            elNet.className = `stat-card__value ${stats.net >= 0 ? 'text-income' : 'text-expense'}`;
        }
    } catch (e) {
        console.error('[Dashboard.updateStatsCards]', e);
    }
};

export const renderDashboardCharts = () => {
    if (window.chartManager) {
        window.chartManager.renderDashboard(appState.currentMonth);
    }
};

export const openDashboardModal = (type) => {
    const modal = document.getElementById('dashboard-detail-modal');
    const titleEl = document.getElementById('dashboard-modal-title');
    const bodyEl = document.getElementById('dashboard-modal-body');
    if (!modal || !titleEl || !bodyEl) return;

    let html = '';
    const currentMonth = appState.currentMonth;

    if (type === 'networth') {
        titleEl.textContent = '总资产明细';
        const balances = window.store.getAccountBalances();
        const total = window.store.getTotalAssets();
        html = `<div style="margin-bottom:1rem;color:var(--text-sub)">全账户可用余额合计: <strong style="color:var(--text-main);font-size:1.2rem">${fmtCurrency(total)}</strong></div>`;
        html += `<table class="data-table"><thead><tr><th>账户名称</th><th class="text-right">当前余额</th></tr></thead><tbody>`;
        Object.entries(balances).forEach(([acc, bal]) => {
            html += `<tr><td>${acc}</td><td class="text-right ${bal < 0 ? 'text-expense' : 'text-income'}">${fmtCurrency(bal)}</td></tr>`;
        });
        html += `</tbody></table>`;
    } else if (type === 'income' || type === 'expense') {
        const isIncome = type === 'income';
        titleEl.textContent = isIncome ? '本月收入流水' : '本月支出流水';
        const txs = window.store.getTransactions({ month: currentMonth, category: isIncome ? '收入' : '支出' });

        if (txs.length === 0) {
            html = `<div class="text-center" style="color:var(--text-muted);padding:2rem">本月没有${isIncome ? '收入' : '支出'}记录</div>`;
        } else {
            html = `<table class="data-table"><thead><tr><th>日期</th><th>分类</th><th>金额</th></tr></thead><tbody>`;
            txs.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(tx => {
                html += `<tr>
                    <td style="color:var(--text-sub)">${tx.date.substring(5)}</td>
                    <td style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${tx.type} ${tx.note || ''}">${tx.type} <span style="color:var(--text-muted);font-size:0.85em;margin-left:4px">${tx.note || ''}</span></td>
                    <td class="text-right ${isIncome ? 'text-income' : 'text-expense'}"><strong>${isIncome ? '+' : '-'}${fmtCurrency(tx.amount)}</strong></td>
                </tr>`;
            });
            html += `</tbody></table>`;
        }
    } else if (type === 'balance') {
        titleEl.textContent = '本月结余构成';
        const stats = window.store.getMonthlyStats(currentMonth);
        html = `
            <div style="display:flex;flex-direction:column;gap:1.5rem;padding:1rem;">
                <div style="display:flex;justify-content:space-between;border-bottom:1px dashed var(--border-color);padding-bottom:0.5rem">
                    <span style="font-weight:500">本月总收入:</span><span class="text-income">+ ${fmtCurrency(stats.income)}</span>
                </div>
                <div style="display:flex;justify-content:space-between;border-bottom:1px dashed var(--border-color);padding-bottom:0.5rem">
                    <span style="font-weight:500">本月总支出:</span><span class="text-expense">- ${fmtCurrency(stats.expense)}</span>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:1.2rem;font-weight:600;padding-top:0.5rem">
                    <span>净结余</span><span style="color:${stats.net >= 0 ? 'var(--color-income)' : 'var(--color-expense)'}">${stats.net >= 0 ? '+' : ''}${fmtCurrency(stats.net)}</span>
                </div>
                <p style="color:var(--text-muted);font-size:0.9rem;margin-top:1rem;text-align:center;background:var(--bg-box);padding:1rem;border-radius:var(--radius-md)">
                    <i class="fa-solid fa-circle-info"></i> 结余 = 本月收入 - 本月支出
                </p>
            </div>
        `;
    }

    bodyEl.innerHTML = html;
    modal.hidden = false;
    void modal.offsetWidth;
    modal.classList.add('active');
};

export const closeDashboardModal = () => {
    const modal = document.getElementById('dashboard-detail-modal');
    if (!modal) return;
    modal.classList.remove('active');
    setTimeout(() => { modal.hidden = true; }, 250);
};
