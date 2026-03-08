/**
 * FamFinance Store - 核心状态与持久化
 */
const STORAGE_KEY = 'FamFinanceData';

export const DEFAULT_ENUMS = {
    MEMBERS: ['男主人', '女主人', '宝宝1'],
    ACCOUNTS: ['招行', '中行', '工行', '微信', '支付宝', '现金', '公积金'],
    CREDIT_ACCOUNTS: [{ name: '信用卡样例', limit: 10000 }],
    TYPES: {
        '收入': ['工资', '奖金', '投资收益', '补贴', '出售闲置', '收红包', '其他收入'],
        '支出': [
            { name: '餐饮', type: 'elastic', isHighRisk: true, alertThreshold: 0.8, alertMessage: "下馆子额度告急！🥦" },
            { name: '交通', type: 'rigid', isHighRisk: false },
            { name: '居住', type: 'rigid', isHighRisk: false },
            { name: '医疗', type: 'rigid', isHighRisk: false },
            { name: '教育', type: 'rigid', isHighRisk: false },
            { name: '娱乐', type: 'elastic', isHighRisk: true, alertThreshold: 0.8 },
            { name: '人情维系', type: 'elastic', isHighRisk: false },
            { name: '服饰美容', type: 'elastic', isHighRisk: true, alertThreshold: 0.8 },
            { name: '发红包', type: 'elastic', isHighRisk: false },
            { name: '转账手续费', type: 'rigid', isHighRisk: false },
            { name: '其他支出', type: 'elastic', isHighRisk: false }
        ],
        '流转': ['内部转账', '提现', '充值', '账户调整', '还信用卡'],
        '借贷': ['借入', '去还款', '借出', '收还款']
    },
    FLAGS: ['旅游', '装修', '过年']
};

export const getInitialState = () => ({
    transactions: [],
    renqingRecords: [],
    accountBalances: {},
    budgets: {
        monthlyTarget: 0,
        yearlyTarget: 0,
        history: {}
    },
    // ---- [新增] 家庭预算管家 数据模型 ----
    plannedSavings: [], // [{ id, name, amount }]
    fixedExpenses: [], // [{ id, name, amount, payDate }]
    flexibleBudgetLimit: [], // [{ id, name, amount }]
    rewards: [], // [{ id, name, targetAmount, isAchieved }]
    accumulatedRewardFund: 0,
    externalData: {
        actualIncome: 0,
        actualFlexibleExpense: 0
    },
    // ------------------------------------
    customEnums: JSON.parse(JSON.stringify(DEFAULT_ENUMS)),
    meta: {
        version: 7,
        createdAt: new Date().toISOString(),
        lastUpdate: new Date().toISOString()
    }
});

class StoreState {
    constructor() {
        this.data = null;
        this.listeners = [];
    }

    subscribe(fn) {
        this.listeners.push(fn);
        return () => { this.listeners = this.listeners.filter(l => l !== fn); };
    }

    notify() {
        this.listeners.forEach(fn => {
            try { fn(this.data); } catch (e) { console.error('[Store.notify]', e); }
        });
    }

    save() {
        try {
            this.data.meta.lastUpdate = new Date().toISOString();
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
            this.notify();
        } catch (e) {
            console.error('[Store.save]', e);
        }
    }

    load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return parsed;
        } catch (e) {
            console.error('[Store.load]', e);
            return null;
        }
    }
}

export const coreState = new StoreState();

export const getStateData = () => coreState.data;
