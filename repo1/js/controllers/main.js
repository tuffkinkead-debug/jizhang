// 直接 import store 以确保初始化顺序不依赖 HTML 标签顺序
import '../store/index.js';
import { appState, updatePageSubtitle, toggleLayout } from './appState.js';
import { renderDynamicSelects, updateTypeOptions, showToast, showFormError, renderTagsPool } from '../utils/dom.js';
import { updateStatsCards, renderDashboardCharts, openDashboardModal, closeDashboardModal } from './dashboard.js';
import { renderTransactionsPage, onFormSubmit, deleteTransactionHandler } from './transactions.js';
import { renderAssetsPage, saveInitialBalances, openAccountDetail, closeAccountDetail } from './assets.js';
import { renderBudgetPageV7, initBudgetWizard, openBudgetWizard, checkRollover, confirmRollover, saveBudget } from './budget.js';
import { renderCalendarPage, renderCalendarDetail } from './calendar.js';
import { renderSettingsPage, addSetting, renameSetting, removeSetting, resetSettings, openMigrationModal, closeMigrationModal, confirmMigration } from './settings.js';
import { renderRenqingPage, onRenqingFormSubmit, openRqDetail, closeRqDetail } from './renqing.js';
import { renderFocusPage } from './focus.js';
import { startTutorial, stopTutorial } from './tutorial.js';

const renderCurrentPage = () => {
    if (!window.store) return;
    updateStatsCards();
    switch (appState.currentPage) {
        case 'dashboard': renderDashboardCharts(); break;
        case 'transactions': renderTransactionsPage(); break;
        case 'calendar': 
            renderCalendarPage(); 
            renderCalendarDetail(); 
            break;
        case 'assets': renderAssetsPage(); break;
        case 'budget': renderBudgetPageV7(); break;
        case 'analytics':
            if (window.chartManager) window.chartManager.renderAnalytics();
            break;
        case 'renqing': renderRenqingPage(); break;
        case 'focus': renderFocusPage(); break;
        case 'settings': renderSettingsPage(); break;
    }
};

const navigateTo = (page) => {
    appState.currentPage = page;

    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.page === page);
    });

    document.querySelectorAll('.page').forEach(el => {
        const isTarget = el.id === `page-${page}`;
        el.hidden = !isTarget;
        el.classList.toggle('active', isTarget);
    });

    const titleMap = { 
        dashboard: '仪表盘', transactions: '账单明细', calendar: '账本日历', 
        assets: '资产管理', budget: '预算管理', analytics: '报表分析', 
        settings: '设置', renqing: '人情往来', focus: '特别关注', help: '使用帮助' 
    };
    const titleEl = document.getElementById('page-title');
    if(titleEl) titleEl.textContent = titleMap[page] || '';
    
    updatePageSubtitle();

    if (page === 'settings') renderSettingsPage();
    renderCurrentPage();
};

const bindEvents = () => {
    // 导航
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', e => {
            e.preventDefault();
            const page = item.dataset.page;
            if (page) navigateTo(page);
        });
    });

    // 主题切换
    document.getElementById('btn-theme')?.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('FAMFINANCE_THEME', next);
        if (window.chartManager) window.chartManager.updateTheme();
    });

    // 全局角色切换
    document.getElementById('global-operator')?.addEventListener('change', (e) => {
        const memberName = e.target.value;
        const enums = window.store.getEnums();
        const hue = enums.memberColors?.[memberName] || 210;
        document.documentElement.style.setProperty('--primary-h', hue);
        renderDynamicSelects();
        showToast(`已切换至【${memberName}】的专属记账视角`, 'info');
    });

    // 大类分段控件
    document.querySelectorAll('.segment-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.segment-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const cat = btn.dataset.value;
            const catInput = document.getElementById('tx-category');
            if(catInput) catInput.value = cat;
            
            updateTypeOptions(cat);

            if (cat === '流转') {
                toggleLayout('wrapper-type', false, ['tx-type']);
                toggleLayout('wrapper-beneficiary', false);
                toggleLayout('wrapper-account', false, ['tx-account']);
                toggleLayout('wrapper-transfer', true, ['tx-transfer-from', 'tx-transfer-to']);
                toggleLayout('wrapper-loan-target', false, ['tx-loan-target']);
            } else if (cat === '借贷') {
                toggleLayout('wrapper-type', true, ['tx-type']);
                toggleLayout('wrapper-beneficiary', false);
                toggleLayout('wrapper-account', true, ['tx-account']);
                toggleLayout('wrapper-transfer', false, ['tx-transfer-from', 'tx-transfer-to']);
                toggleLayout('wrapper-loan-target', true, ['tx-loan-target']);
            } else {
                toggleLayout('wrapper-type', true, ['tx-type']);
                toggleLayout('wrapper-beneficiary', cat === '支出');
                toggleLayout('wrapper-account', true, ['tx-account']);
                toggleLayout('wrapper-transfer', false, ['tx-transfer-from', 'tx-transfer-to']);
                toggleLayout('wrapper-loan-target', false, ['tx-loan-target']);
            }
        });
    });

    // 提交
    document.getElementById('tx-form')?.addEventListener('submit', onFormSubmit);
    document.getElementById('rq-form')?.addEventListener('submit', onRenqingFormSubmit);
    document.getElementById('rq-filter-contact')?.addEventListener('change', renderRenqingPage);

    // 删除委托
    document.body.addEventListener('click', e => {
        const btn = e.target.closest('[data-delete-id]');
        if (btn) {
            deleteTransactionHandler(btn.dataset.deleteId);
        }
    });

    // 筛选
    ['filter-month', 'filter-category', 'filter-member', 'filter-account'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', () => renderTransactionsPage());
    });

    // 保存期初
    document.getElementById('btn-save-balances')?.addEventListener('click', saveInitialBalances);

    // 日历翻月
    document.getElementById('btn-prev-month')?.addEventListener('click', () => { 
        appState.selectedDates.clear(); 
        const [y, m] = appState.currentMonth.split('-');
        const d = new Date(y, m - 2, 1);
        appState.currentMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        renderCalendarPage();
        renderCalendarDetail();
    });
    document.getElementById('btn-next-month')?.addEventListener('click', () => { 
        appState.selectedDates.clear(); 
        const [y, m] = appState.currentMonth.split('-');
        const d = new Date(y, m, 1);
        appState.currentMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        renderCalendarPage();
        renderCalendarDetail();
    });
    document.getElementById('btn-current-month')?.addEventListener('click', () => {
        const now = new Date();
        appState.currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        appState.selectedDates.clear();
        renderCalendarPage();
        renderCalendarDetail();
    });

    // 统计面板弹窗
    document.querySelectorAll('.stat-card[data-stat-type]').forEach(card => {
        card.addEventListener('click', () => openDashboardModal(card.dataset.statType));
    });
    document.getElementById('btn-close-dashboard-modal')?.addEventListener('click', closeDashboardModal);

    // 转移机制
    document.getElementById('btn-close-migration')?.addEventListener('click', closeMigrationModal);
    document.getElementById('btn-cancel-migration')?.addEventListener('click', closeMigrationModal);
    document.getElementById('btn-confirm-migration')?.addEventListener('click', confirmMigration);

    // 日历明细下的筛选器事件
    ['cal-filter-member', 'cal-filter-category'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', () => renderCalendarDetail());
    });
};

const init = async () => {
    if (!window.store) {
        console.warn('[App.init] Store not found, retrying...');
        setTimeout(init, 50);
        return;
    }

    // [新增] 加载本地化配置 (防呆设计要求：所有预算版业务中文必须抽离)
    try {
        const res = await fetch('locales/zh-CN.json');
        window.locales = await res.json();
    } catch (e) {
        console.error('[App.init] Failed to load locales:', e);
        window.locales = { budget: {} };
    }

    const now = new Date();
    appState.currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const dateInput = document.getElementById('tx-date');
    if (dateInput) dateInput.value = now.toISOString().split('T')[0];

    const filterMonth = document.getElementById('filter-month');
    if (filterMonth) filterMonth.value = appState.currentMonth;

    const savedTheme = localStorage.getItem('FAMFINANCE_THEME') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);

    // 暴露核心 API 供老式 inline-event (onclick) 使用
    window.app = {
        addSetting, removeSetting, renameSetting, resetSettings,
        renderCalendarDetail, renderFocusPage, renderDynamicSelects,
        startTutorial, stopTutorial, openRqDetail, closeRqDetail,
        openAccountDetail, closeAccountDetail,
        openBudgetWizard, confirmRollover, saveBudget,
        navigateTo
    };

    bindEvents();

    window.store.subscribe(() => {
        renderDynamicSelects();
        renderCurrentPage();
        renderAssetsPage();
    });

    renderDynamicSelects();
    updateTypeOptions('支出');
    updatePageSubtitle();

    renderCurrentPage();
    renderSettingsPage();
    
    initBudgetWizard();
    checkRollover();
};

document.addEventListener('DOMContentLoaded', init);
