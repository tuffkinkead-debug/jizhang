import { fmtCurrency, getCategoryBadgeClass } from '../utils/formatters.js';

export const renderAssetsPage = () => {
    try {
        if (!window.store) return;
        const balances = window.store.getAccountBalances();
        const initBalances = window.store.getState()?.accountBalances || {};
        const enums = window.store.getEnums();

        const grid = document.getElementById('assets-grid');
        if (grid) {
            let html = enums.ACCOUNTS.map(acc => {
                const val = balances[acc] || 0;
                const cls = val >= 0 ? 'positive' : 'negative';
                return `<article class="account-card clickable" onclick="window.app.openAccountDetail('${acc}')">
                    <div class="account-card__name">${acc}</div>
                    <div class="account-card__amount ${cls}">${fmtCurrency(val)}</div>
                </article>`;
            }).join('');

            if (enums.CREDIT_ACCOUNTS && enums.CREDIT_ACCOUNTS.length > 0) {
                html += enums.CREDIT_ACCOUNTS.map(credit => {
                    const val = balances[credit.name] || 0;
                    const limit = credit.limit || 0;
                    const usedPercent = limit > 0 ? Math.min(100, Math.max(0, (Math.abs(val) / limit) * 100)) : 0;
                    return `<article class="account-card credit clickable" onclick="window.app.openAccountDetail('${credit.name}')">
                        <div class="account-card__name">${credit.name} (额度: ${limit})</div>
                        <div class="account-card__amount negative">${fmtCurrency(val)}</div>
                        <div class="credit-bar"><div class="credit-bar__fill" style="width:${usedPercent}%"></div></div>
                    </article>`;
                }).join('');
            }
            grid.innerHTML = html;
        }

        const loanGrid = document.getElementById('loan-stats-grid');
        if (loanGrid) {
            const loanStats = window.store.getLoanStats();
            const loanTargets = Object.keys(loanStats);

            if (loanTargets.length === 0) {
                loanGrid.innerHTML = `<div style="color:var(--text-muted);font-size:0.875rem;grid-column:1/-1;">暂无借贷往来对象!</div>`;
            } else {
                loanGrid.innerHTML = loanTargets.map(target => {
                    const { net } = loanStats[target];
                    const cls = net >= 0 ? 'positive' : 'negative';
                    const label = net >= 0 ? '对方欠我' : '我欠对方';
                    return `<article class="account-card clickable" onclick="window.app.openAccountDetail('${target}', 'loan')">
                        <div class="account-card__name">${target} (${label})</div>
                        <div class="account-card__amount ${cls}">${fmtCurrency(Math.abs(net))}</div>
                    </article>`;
                }).join('');
            }
        }

        const formGrid = document.getElementById('balance-form-grid');
        if (formGrid) {
            formGrid.innerHTML = enums.ACCOUNTS.map(acc => `
                <div class="form-group">
                    <label for="init-bal-${acc}">${acc}</label>
                    <input type="number" id="init-bal-${acc}" data-account="${acc}"
                           value="${initBalances[acc] || 0}" step="0.01">
                </div>`).join('');
        }
    } catch (e) {
        console.error('[Assets.renderAssetsPage]', e);
    }
};

export const saveInitialBalances = () => {
    try {
        if (!window.store) return;
        document.querySelectorAll('#balance-form-grid input[data-account]').forEach(input => {
            window.store.setInitialBalance(input.dataset.account, input.value);
        });
        if (window.showToast) window.showToast('期初余额已保存！', 'success');
        renderAssetsPage();
    } catch (e) {
        console.error('[Assets.saveInitialBalances]', e);
        if (window.showToast) window.showToast('保存失败', 'error');
    }
};

export const openAccountDetail = (target, type = 'account') => {
    const modal = document.getElementById('account-detail-modal');
    const titleEl = document.getElementById('account-modal-title');
    const summaryEl = document.getElementById('account-modal-summary');
    const tbody = document.getElementById('account-modal-tbody');

    if (!modal || !tbody || !window.store) return;

    titleEl.textContent = `${target} - ${type === 'loan' ? '借贷' : '账户'}明细`;

    const params = type === 'loan' ? { loanTarget: target.split(' <-> ')[1] || target, member: target.split(' <-> ')[0] } : { account: target };
    const txs = window.store.getTransactions(params);
    
    let balance = 0;
    if (type === 'loan') {
        const loanStats = window.store.getLoanStats();
        balance = (loanStats[target] ? loanStats[target].net : 0);
    } else {
        balance = window.store.getAccountBalances()[target] || 0;
    }

    summaryEl.innerHTML = `
        <div class="rq-summary-row" style="padding:0">
            <div class="rq-stat-badge rq-net ${balance >= 0 ? 'pos' : 'neg'}">
                <i class="fa-solid fa-wallet"></i>
                <span>当前余额</span>
                <strong>${fmtCurrency(balance)}</strong>
            </div>
            <div class="rq-stat-badge">
                <i class="fa-solid fa-list-ul"></i>
                <span>记录总数</span>
                <strong>${txs.length} 笔</strong>
            </div>
        </div>
    `;

    if (txs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center" style="padding:2rem;color:var(--text-muted)">暂无流水记录</td></tr>`;
    } else {
        tbody.innerHTML = txs.map(tx => {
            const isIncome = tx.category === '收入' || (tx.category === '借贷' && (tx.type === '借入' || tx.type === '收还款'));
            const isExpense = tx.category === '支出' || (tx.category === '借贷' && (tx.type === '去还款' || tx.type === '借出'));
            const amountClass = isIncome ? 'text-income' : isExpense ? 'text-expense' : '';
            const sign = isIncome ? '+' : isExpense ? '-' : '';

            return `<tr>
                <td>${tx.date.substring(5)}</td>
                <td><span class="${getCategoryBadgeClass(tx.category)}">${tx.category}</span><br><small style="color:var(--text-muted)">${tx.type}</small></td>
                <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${tx.note || ''}">${tx.note || '-'}</td>
                <td class="text-right ${amountClass}"><strong>${sign}${fmtCurrency(tx.amount)}</strong></td>
            </tr>`;
        }).join('');
    }

    modal.hidden = false;
    void modal.offsetWidth;
    modal.classList.add('active');
};

export const closeAccountDetail = () => {
    const modal = document.getElementById('account-detail-modal');
    if (!modal) return;
    modal.classList.remove('active');
    setTimeout(() => { modal.hidden = true; }, 250);
};
