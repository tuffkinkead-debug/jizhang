import { coreState } from './state.js';
import { getTransactions } from './transactions.js';

export const getAccountBalances = () => {
    return coreState.data.accountBalances;
};

export const getTotalAssets = () => {
    let total = 0;
    coreState.data.customEnums.ACCOUNTS.forEach(acc => {
        if (coreState.data.accountBalances[acc]) total += coreState.data.accountBalances[acc];
    });

    coreState.data.customEnums.CREDIT_ACCOUNTS.forEach(credit => {
        let bal = coreState.data.accountBalances[credit.name] || 0;
        total += bal;
    });

    return total;
};

export const getLoanStats = () => {
    const stats = {};
    coreState.data.transactions
        .filter(tx => tx.category === '借贷' && tx.loanTarget)
        .forEach(tx => {
            const target = tx.loanTarget;
            const op = tx.operator || tx.member || '共同';
            const key = `${op} <-> ${target}`;
            if (!stats[key]) stats[key] = { key, operator: op, target, borrowed: 0, lent: 0, net: 0 };

            const amount = parseFloat(tx.amount) || 0;
            if (tx.type === '借入') { stats[key].borrowed += amount; stats[key].net -= amount; }
            if (tx.type === '去还款') { stats[key].borrowed -= amount; stats[key].net += amount; }
            if (tx.type === '借出') { stats[key].lent += amount; stats[key].net += amount; }
            if (tx.type === '收还款') { stats[key].lent -= amount; stats[key].net -= amount; }
        });
    return stats;
};

export const getMonthlyStats = (monthStr) => {
    const txs = getTransactions({ month: monthStr });
    let income = 0, expense = 0, loanIn = 0, loanOut = 0;
    txs.forEach(tx => {
        const amount = parseFloat(tx.amount) || 0;
        if (tx.category === '收入') income += amount;
        else if (tx.category === '支出') expense += amount;
        else if (tx.category === '借贷') {
            if (tx.type === '借入' || tx.type === '收还款') loanIn += amount;
            if (tx.type === '借出' || tx.type === '去还款') loanOut += amount;
        }
    });
    return { income, expense, net: income - expense, loanIn, loanOut };
};

export const getMemberStats = (monthStr) => {
    const txs = getTransactions({ month: monthStr, category: '支出' });
    const stats = {};
    coreState.data.customEnums.MEMBERS.forEach(m => { stats[m] = 0; });
    stats['共同'] = 0;

    txs.forEach(tx => {
        const who = tx.beneficiary || tx.member || tx.operator;
        let targetGroup = '共同';
        if (tx.beneficiary && coreState.data.customEnums.MEMBERS.includes(tx.beneficiary)) {
            targetGroup = tx.beneficiary;
        } else if (!tx.beneficiary && tx.operator && tx.operator !== '共同' && !tx.member) {
            targetGroup = tx.operator; 
        } else if (!tx.beneficiary && tx.member && tx.member !== '共同') {
            targetGroup = tx.member; 
        }
        if (stats[targetGroup] !== undefined) {
            stats[targetGroup] += parseFloat(tx.amount) || 0;
        } else {
            stats[targetGroup] = parseFloat(tx.amount) || 0;
        }
    });
    return stats;
};

export const getCategoryStats = (monthStr) => {
    const txs = getTransactions({ month: monthStr, category: '支出' });
    const stats = {};
    txs.forEach(tx => {
        if (!tx.type) return;
        stats[tx.type] = (stats[tx.type] || 0) + (parseFloat(tx.amount) || 0);
    });
    return stats;
};

export const getYearlyTrend = (year) => {
    return Array.from({ length: 12 }, (_, i) => {
        const m = String(i + 1).padStart(2, '0');
        const month = `${year}-${m}`;
        return { month, ...getMonthlyStats(month) };
    });
};

export const setInitialBalance = (account, amount) => {
    coreState.data.accountBalances[account] = parseFloat(amount) || 0;
    coreState.save();
};

export const setBudget = (monthlyTarget, yearlyTarget, historyData = null) => {
    coreState.data.budgets.monthlyTarget = parseFloat(monthlyTarget) || 0;
    coreState.data.budgets.yearlyTarget = parseFloat(yearlyTarget) || 0;
    if (historyData && historyData.month) {
        coreState.data.budgets.history[historyData.month] = {
            total: parseFloat(historyData.total) || 0,
            rollover: parseFloat(historyData.rollover) || 0,
            allocations: historyData.allocations || []
        };
    }
    coreState.save();
};

export const getBudget = (monthStr = null) => {
    if (!monthStr) return coreState.data.budgets;
    return coreState.data.budgets.history[monthStr] || { 
        total: coreState.data.budgets.monthlyTarget, 
        rollover: 0, 
        allocations: [] 
    };
};
