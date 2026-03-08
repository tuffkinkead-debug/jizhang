import { appState } from './appState.js';
import { coreState } from '../store/state.js';
import { injectBudgetStyles } from './budget/styles.js';
import { renderDashboard } from './budget/dashboard.js';
import { renderSetupWizard } from './budget/wizard.js';

export const getMonthlyStats = (state) => {
    let income = 0;
    let flexExpense = 0;
    const fixedNames = state.fixedExpenses.map(f => f.name);

    if (Array.isArray(state.transactions)) {
        state.transactions.forEach(tx => {
            if (!tx.date || !tx.date.startsWith(appState.currentMonth)) return;
            const amt = parseFloat(tx.amount) || 0;
            if (tx.category === '收入') {
                income += amt;
            } else if (tx.category === '支出') {
                if (!fixedNames.includes(tx.type)) {
                    flexExpense += amt;
                }
            }
        });
    }
    const committedRewards = (state.rewardDeposits || []).filter(d => d.month === appState.currentMonth).reduce((s, d) => s + d.amount, 0);
    return { income, flexExpense, committedRewards };
};

export const saveStore = () => {
    if (window.store && typeof window.store.save === 'function') {
        window.store.save();
    }
};

export const getStatusForReward = (r) => {
    if (r.status !== undefined) return r.status;
    if (r.isAchieved === true) return 1; 
    return 0; 
};

export const renderBudgetPageV7 = () => {
    const container = document.getElementById('budget-app-container');
    if(!container) return;
    
    injectBudgetStyles();
    const state = coreState.data;

    if (state.accumulatedRewardFund === undefined) state.accumulatedRewardFund = 0;

    const stats = getMonthlyStats(state);
    state.externalData.actualIncome = stats.income;
    state.externalData.actualFlexibleExpense = stats.flexExpense;

    if (appState.showBudgetWizard) {
        renderSetupWizard(container, state, renderBudgetPageV7, saveStore);
    } else {
        renderDashboard(container, state, stats.committedRewards, renderBudgetPageV7, saveStore, getStatusForReward);
    }
};

export const openBudgetWizard = () => {
    appState.showBudgetWizard = true;
    renderBudgetPageV7();
};

export const initBudgetWizard = () => {
    const state = coreState.data;
    if (state.plannedSavings.length === 0 && state.externalData.expectedIncome === 0) {
        appState.showBudgetWizard = true;
    }
};

// 保留用于主方法调用或者后续结转历史依赖的空入口
export const checkRollover = () => {};
export const confirmRollover = () => {};
export const saveBudget = () => {};
