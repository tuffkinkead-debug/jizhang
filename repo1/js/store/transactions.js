import { coreState } from './state.js';

export const getTransactions = ({ month, category, type, member, account, flag, loanTarget } = {}) => {
    let txs = [...coreState.data.transactions];
    if (month) txs = txs.filter(tx => tx.date && tx.date.startsWith(month));
    if (category) txs = txs.filter(tx => tx.category === category);
    if (type) txs = txs.filter(tx => tx.type === type);
    if (member) txs = txs.filter(tx => tx.member === member);
    if (account) txs = txs.filter(tx => tx.account === account);
    if (flag) txs = txs.filter(tx => tx.flag === flag);
    if (loanTarget) txs = txs.filter(tx => tx.loanTarget === loanTarget);
    return txs.sort((a, b) => new Date(b.date) - new Date(a.date));
};

export const addTransaction = (tx) => {
    const d = new Date(tx.date);
    const newTx = {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        date: tx.date,
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        category: tx.category,
        type: tx.type,
        amount: parseFloat(tx.amount) || 0,
        operator: tx.operator || tx.member || '共同',
        beneficiary: tx.beneficiary || '',
        member: tx.operator || tx.member || '共同',
        account: tx.account || '',
        transferFrom: tx.transferFrom || '',
        transferTo: tx.transferTo || '',
        loanTarget: tx.loanTarget || '',
        flag: tx.flag || '',
        note: tx.note || '',
        createdAt: new Date().toISOString()
    };

    const amt = newTx.amount;
    let mockBalances = { ...coreState.data.accountBalances };
    let involvedAccounts = [];

    if (newTx.category === '收入' && newTx.account) {
        mockBalances[newTx.account] = (mockBalances[newTx.account] || 0) + amt;
        involvedAccounts.push(newTx.account);
    } else if (newTx.category === '支出' && newTx.account) {
        mockBalances[newTx.account] = (mockBalances[newTx.account] || 0) - amt;
        involvedAccounts.push(newTx.account);
    } else if (newTx.category === '流转') {
        if (newTx.transferFrom) {
            mockBalances[newTx.transferFrom] = (mockBalances[newTx.transferFrom] || 0) - amt;
            involvedAccounts.push(newTx.transferFrom);
        }
        if (newTx.transferTo) {
            mockBalances[newTx.transferTo] = (mockBalances[newTx.transferTo] || 0) + amt;
            involvedAccounts.push(newTx.transferTo);
        }
    } else if (newTx.category === '借贷' && newTx.account) {
        if (newTx.type === '借入' || newTx.type === '收还款') {
            mockBalances[newTx.account] = (mockBalances[newTx.account] || 0) + amt;
        }
        if (newTx.type === '借出' || newTx.type === '去还款') {
            mockBalances[newTx.account] = (mockBalances[newTx.account] || 0) - amt;
        }
        involvedAccounts.push(newTx.account);
    }

    for (let acc of involvedAccounts) {
        const finalBal = mockBalances[acc];
        const creditOpt = coreState.data.customEnums.CREDIT_ACCOUNTS.find(c => c.name === acc);
        if (creditOpt) {
            if (finalBal < -creditOpt.limit) {
                console.warn(`[Store] 信用卡【${acc}】超出授信额度！当前余线将成为 (${finalBal.toFixed(2)})`);
            }
        } else {
            if (finalBal < 0) {
                throw new Error(`储蓄账户【${acc}】余额不足，不能为负数！`);
            }
        }
    }

    coreState.data.transactions.push(newTx);
    coreState.data.accountBalances = mockBalances;
    coreState.save();
    return newTx;
};

export const deleteTransaction = (id) => {
    const txIndex = coreState.data.transactions.findIndex(t => t.id === id);
    if (txIndex === -1) return;
    const tx = coreState.data.transactions[txIndex];
    
    const amt = tx.amount || 0;
    if (tx.category === '收入' && tx.account) {
        coreState.data.accountBalances[tx.account] = (coreState.data.accountBalances[tx.account] || 0) - amt;
    } else if (tx.category === '支出' && tx.account) {
        coreState.data.accountBalances[tx.account] = (coreState.data.accountBalances[tx.account] || 0) + amt;
    } else if (tx.category === '流转') {
        if (tx.transferFrom) coreState.data.accountBalances[tx.transferFrom] = (coreState.data.accountBalances[tx.transferFrom] || 0) + amt;
        if (tx.transferTo) coreState.data.accountBalances[tx.transferTo] = (coreState.data.accountBalances[tx.transferTo] || 0) - amt;
    } else if (tx.category === '借贷' && tx.account) {
        if (tx.type === '借入' || tx.type === '收还款') coreState.data.accountBalances[tx.account] = (coreState.data.accountBalances[tx.account] || 0) - amt;
        if (tx.type === '借出' || tx.type === '去还款') coreState.data.accountBalances[tx.account] = (coreState.data.accountBalances[tx.account] || 0) + amt;
    }

    coreState.data.transactions.splice(txIndex, 1);
    coreState.save();
};

export const migrateTransactions = (type, oldVal, newVal, subCategory = null) => {
    let changed = false;
    coreState.data.transactions.forEach(tx => {
        if (type === 'member' && tx.member === oldVal) {
            tx.member = newVal;
            changed = true;
        } else if (type === 'account' && tx.account === oldVal) {
            tx.account = newVal;
            changed = true;
        } else if (type === 'type' && tx.type === oldVal) {
            if (!subCategory || tx.category === subCategory) {
                tx.type = newVal;
                changed = true;
            }
        }
    });
    if (changed) coreState.save();
    return changed;
};

export const mergeTransactions = (importedTxs) => {
    let added = 0;
    const existingIds = new Set(coreState.data.transactions.map(t => t.id));

    importedTxs.forEach(tx => {
        if (tx.id && existingIds.has(tx.id)) return;
        const duplicate = coreState.data.transactions.some(e =>
            e.date === tx.date && e.amount === tx.amount &&
            e.category === tx.category && e.note === tx.note
        );
        if (duplicate) return;
        if (!tx.id) tx.id = `tx_imp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        coreState.data.transactions.push(tx);
        existingIds.add(tx.id);
        added++;
    });
    if (added > 0) coreState.save();
    return added;
};
