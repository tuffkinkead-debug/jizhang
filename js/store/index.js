import { coreState, getInitialState, DEFAULT_ENUMS } from './state.js';
import * as enumsModule from './enums.js';
import * as txsModule from './transactions.js';
import * as selectorsModule from './selectors.js';
import * as renqingModule from './renqing.js';

const init = () => {
    try {
        let saved = coreState.load();
        if (saved) {
            // 向下兼容迁移：补充版本补丁 (v3->v4 以及 v6->v7)
            if ((saved.meta.version === 3 || saved.meta.version === 2) && !saved.customEnums.CREDIT_ACCOUNTS) {
                saved.customEnums.CREDIT_ACCOUNTS = [{ name: '信用卡样例', limit: 10000 }];
                const creditKeywords = ['花呗', '白条', '信用', '借呗'];
                const migrated = [];
                saved.customEnums.ACCOUNTS = saved.customEnums.ACCOUNTS.filter(acc => {
                    if (creditKeywords.some(k => acc.includes(k))) {
                        migrated.push({ name: acc, limit: 10000 });
                        return false; 
                    }
                    return true;
                });
                if (migrated.length > 0) {
                    saved.customEnums.CREDIT_ACCOUNTS = migrated;
                }
                saved.meta.version = 4;
            }
            if (saved.meta.version === 6) {
                const oldSpending = saved.customEnums.TYPES['支出'] || [];
                if (Array.isArray(oldSpending) && oldSpending.length > 0 && typeof oldSpending[0] === 'string') {
                    saved.customEnums.TYPES['支出'] = oldSpending.map(name => {
                        const def = DEFAULT_ENUMS.TYPES['支出'].find(d => d.name === name);
                        return def ? { ...def } : { name, type: 'elastic', isHighRisk: false };
                    });
                }
                if (!saved.budgets.history) saved.budgets.history = {};
                saved.meta.version = 7;
            }
        }
        
        coreState.data = saved || getInitialState();

        const st = coreState.data;
        // ---- [新增] 家庭预算管家 向下兼容补丁 ----
        if (!st.plannedSavings) st.plannedSavings = [];
        if (!st.fixedExpenses) st.fixedExpenses = [];
        if (!st.flexibleBudgetLimit) st.flexibleBudgetLimit = [];
        if (!st.rewards) st.rewards = [];
        if (typeof st.accumulatedRewardFund !== 'number') st.accumulatedRewardFund = 0;
        if (!st.externalData) st.externalData = { actualIncome: 0, actualFlexibleExpense: 0 };
        // ----------------------------------------
        if (!st.customEnums) st.customEnums = JSON.parse(JSON.stringify(DEFAULT_ENUMS));
        if (!st.customEnums.CREDIT_ACCOUNTS) st.customEnums.CREDIT_ACCOUNTS = [...DEFAULT_ENUMS.CREDIT_ACCOUNTS];
        if (!Array.isArray(st.renqingRecords)) st.renqingRecords = [];
        if (!st.customEnums.ACCOUNTS) st.customEnums.ACCOUNTS = [...DEFAULT_ENUMS.ACCOUNTS];
        if (!st.customEnums.MEMBERS) st.customEnums.MEMBERS = [...DEFAULT_ENUMS.MEMBERS];
        if (!st.customEnums.TYPES) st.customEnums.TYPES = JSON.parse(JSON.stringify(DEFAULT_ENUMS.TYPES));
        if (!st.customEnums.FLAGS) st.customEnums.FLAGS = [...DEFAULT_ENUMS.FLAGS];

        if (!st.customEnums.memberColors) {
            st.customEnums.memberColors = {};
            const defaultHues = ['210', '340', '160', '39', '280'];
            st.customEnums.MEMBERS.forEach((m, idx) => {
                st.customEnums.memberColors[m] = defaultHues[idx % defaultHues.length];
            });
        }
        if (!st.customEnums.accountOwners) {
            st.customEnums.accountOwners = {};
            st.customEnums.ACCOUNTS.forEach(a => { st.customEnums.accountOwners[a] = '共同'; });
            if (st.customEnums.CREDIT_ACCOUNTS) {
                st.customEnums.CREDIT_ACCOUNTS.forEach(c => { st.customEnums.accountOwners[c.name] = '共同'; });
            }
        }

        if (!st.customEnums.TAGS || !Array.isArray(st.customEnums.TAGS)) {
            st.customEnums.TAGS = [
                '人情交往(待还)', '人情交往(待收)',
                '意外之财', '固定资产',
                '物超所值', '极度后悔', '冲动消费', '必要刚需'
            ];
        }

        st.accountBalances = {};
        st.customEnums.ACCOUNTS.forEach(a => st.accountBalances[a] = 0);
        st.customEnums.CREDIT_ACCOUNTS.forEach(c => { if (c && c.name) st.accountBalances[c.name] = 0; });

        if (Array.isArray(st.transactions)) {
            st.transactions.forEach(tx => {
                if (!tx) return;
                const amount = parseFloat(tx.amount) || 0;
                if (tx.category === '收入' && tx.account) {
                    st.accountBalances[tx.account] = (st.accountBalances[tx.account] || 0) + amount;
                } else if (tx.category === '支出' && tx.account) {
                    st.accountBalances[tx.account] = (st.accountBalances[tx.account] || 0) - amount;
                } else if (tx.category === '流转') {
                    if (tx.transferFrom) st.accountBalances[tx.transferFrom] = (st.accountBalances[tx.transferFrom] || 0) - amount;
                    if (tx.transferTo) st.accountBalances[tx.transferTo] = (st.accountBalances[tx.transferTo] || 0) + amount;
                } else if (tx.category === '借贷') {
                    if (tx.type === '借入' && tx.account) st.accountBalances[tx.account] = (st.accountBalances[tx.account] || 0) + amount;
                    if (tx.type === '去还款' && tx.account) st.accountBalances[tx.account] = (st.accountBalances[tx.account] || 0) - amount;
                    if (tx.type === '借出' && tx.account) st.accountBalances[tx.account] = (st.accountBalances[tx.account] || 0) - amount;
                    if (tx.type === '收还款' && tx.account) st.accountBalances[tx.account] = (st.accountBalances[tx.account] || 0) + amount;
                }
            });
        } else {
            st.transactions = [];
        }
    } catch (e) {
        console.error('[Store.init] Fatal error during initialization, falling back to empty state.', e);
        coreState.data = getInitialState();
    }
};

const subscribe = (fn) => coreState.subscribe(fn);
const getState = () => coreState.data;
const save = () => coreState.save();

const api = {
    init,
    subscribe, 
    getState,
    save,
    ...enumsModule,
    ...txsModule,
    ...selectorsModule,
    ...renqingModule
};

// 预初始化，并绑定到全局向下兼容
api.init();
window.store = api;

export default api;
