import { fmtCurrency, getCategoryBadgeClass } from '../utils/formatters.js';
import { renderDynamicSelects, showFormError, showToast } from '../utils/dom.js';
import { appState } from './appState.js';

export const renderTransactionsPage = () => {
    try {
        if (!window.store) return;
        const filters = {
            month: document.getElementById('filter-month')?.value || '',
            category: document.getElementById('filter-category')?.value || '',
            member: document.getElementById('filter-member')?.value || '',
            account: document.getElementById('filter-account')?.value || ''
        };
        Object.keys(filters).forEach(k => { if (!filters[k]) delete filters[k]; });

        const txs = window.store.getTransactions(filters);
        const tbody = document.getElementById('tx-tbody');
        if (!tbody) return;

        if (txs.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" class="text-center" style="padding:2.5rem;color:var(--text-muted)"><i class="fa-solid fa-inbox" style="font-size:2rem;display:block;margin-bottom:.5rem"></i>暂无记录</td></tr>`;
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
                <td>${tx.member || '-'}</td>
                <td>${tx.account || '-'}</td>
                <td>${tx.flag ? `<span class="badge badge--flag">${tx.flag}</span>` : '-'}</td>
                <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${tx.note || '-'}</td>
                <td class="text-right ${amountClass}"><strong>${sign}${fmtCurrency(tx.amount)}</strong></td>
                <td class="text-center">
                    <button class="btn-delete" data-delete-id="${tx.id}" aria-label="删除记录">
                        <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
                    </button>
                </td>
            </tr>`;
        }).join('');

        const totalIncome = txs.filter(t => t.category === '收入').reduce((s, t) => s + t.amount, 0);
        const totalExpense = txs.filter(t => t.category === '支出').reduce((s, t) => s + t.amount, 0);
        const summary = document.getElementById('tx-summary');
        if (summary) {
            summary.textContent = `共 ${txs.length} 笔 | 收入 ${fmtCurrency(totalIncome)} | 支出 ${fmtCurrency(totalExpense)} | 净额: ${fmtCurrency(totalIncome - totalExpense)}`;
        }
    } catch (e) {
        console.error('[App.renderTransactionsPage]', e);
    }
};

const checkHighRiskAlerts = (tx) => {
    if (tx.category !== '支出') return;
    const enums = window.store.getEnums();
    const cat = enums.TYPES['支出'].find(c => c.name === tx.type);
    if (!cat || !cat.isHighRisk) return;

    const spentStats = window.store.getCategoryStats(appState.currentMonth);
    const spent = spentStats[cat.name] || 0;
    const budgetData = window.store.getBudget(appState.currentMonth);
    const allocated = (budgetData.allocations || []).find(a => a.categoryName === cat.name)?.allocated || 2000;

    if (spent > allocated * (cat.alertThreshold || 0.8)) {
        const msg = cat.alertMessage || `${cat.name} 额度快用完啦，注意节制哦~`;
        showToast(msg, 'warning');
    }
};

export const onFormSubmit = (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('form-error');

    try {
        const category = document.getElementById('tx-category').value;
        const date = document.getElementById('tx-date').value;
        const amount = parseFloat(document.getElementById('tx-amount').value);
        const note = document.getElementById('tx-note').value;

        let type, operator, beneficiary, account, transferFrom, transferTo, loanTarget;

        if (category === '流转') {
            type = 'TRANSFER';
            transferFrom = document.getElementById('tx-transfer-from').value;
            transferTo = document.getElementById('tx-transfer-to').value;
            if (!transferFrom || !transferTo || transferFrom === transferTo) {
                showFormError('转出和转入账户必须填写且不能相同');
                return;
            }
        } else {
            type = document.getElementById('tx-type').value;
            operator = document.getElementById('global-operator').value;
            account = document.getElementById('tx-account').value;
            if (!type || !operator || !account) {
                showFormError('请填写完整的类型、操作人和账户');
                return;
            }

            if (category === '支出') {
                beneficiary = document.getElementById('tx-beneficiary').value;
            } else if (category === '借贷') {
                loanTarget = document.getElementById('tx-loan-target').value;
                if (!loanTarget) {
                    showFormError('借贷大类需填写外部还款对象');
                    return;
                }
            }
        }

        if (!date || !amount || amount <= 0) {
            showFormError('请填写完整的日期和合法金额');
            return;
        }

        if (errorEl) errorEl.hidden = true;

        const tagsHidden = document.getElementById('tx-tags');
        const selectedTags = tagsHidden ? (tagsHidden.value ? tagsHidden.value.split('|') : []) : [];

        const txData = { category, date, amount, note, type, operator, beneficiary, account, transferFrom, transferTo, loanTarget, tags: selectedTags };
        window.store.addTransaction(txData);
        
        if (category === '支出') checkHighRiskAlerts(txData);
        showToast('记账成功!', 'success');

        const submitBtn = document.querySelector('.tx-submit-btn');
        if (submitBtn) {
            submitBtn.classList.add('submit-flash');
            setTimeout(() => submitBtn.classList.remove('submit-flash'), 600);
        }

        // Reset
        document.getElementById('tx-amount').value = '';
        document.getElementById('tx-note').value = '';
        if (document.getElementById('tx-loan-target')) document.getElementById('tx-loan-target').value = '';

        if (tagsHidden) tagsHidden.value = '';
        document.querySelectorAll('.tx-tag-pill.active').forEach(el => el.classList.remove('active'));

        renderDynamicSelects();
        document.getElementById('tx-amount').focus();

    } catch (err) {
        console.error('[App.onFormSubmit]', err);
        showFormError(err.message || '保存失败，请重试');
    }
};

export const deleteTransactionHandler = (id) => {
    if (confirm('确定要删除这条记录吗?')) {
        window.store.deleteTransaction(id);
        showToast('记录已删除', 'success');
    }
};
