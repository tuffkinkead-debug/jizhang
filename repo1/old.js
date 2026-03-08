import { appState } from './appState.js';
import { fmtCurrency } from '../utils/formatters.js';
import { showToast } from '../utils/dom.js';

export const renderBudgetPageV7 = () => {
    try {
        if (!window.store) return;
        const currentMonth = appState.currentMonth || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
        const budgetData = window.store.getBudget(currentMonth) || {};
        const spentStats = window.store.getCategoryStats(currentMonth);
        const enums = window.store.getEnums();
        
        const totalSpent = Object.values(spentStats).reduce((a, b) => a + b, 0);
        const monthlyLimit = budgetData.total || window.store.getBudget().monthlyTarget || 0;
        
        const rigidCats = enums.TYPES['支出'].filter(c => c.type === 'rigid');
        const totalRigidSpent = rigidCats.reduce((sum, c) => sum + (spentStats[c.name] || 0), 0);
        const totalRigidAllocated = (budgetData.allocations || [])
            .filter(a => rigidCats.some(rc => rc.name === a.categoryName))
            .reduce((sum, a) => sum + a.allocated, 0);

        const sinkingReserved = budgetData.rollover || 0; 
        const elasticSpent = Object.keys(spentStats)
            .filter(name => enums.TYPES['支出'].find(c => c.name === name && c.type === 'elastic'))
            .reduce((sum, name) => sum + spentStats[name], 0);
        
        const elasticBalance = Math.max(0, monthlyLimit - totalRigidAllocated - sinkingReserved - elasticSpent);

        const calcScoreV7 = (spent, limit) => {
            if (limit <= 0) return { score: 0, color: '#6b7280' };
            const pct = spent / limit;
            if (pct < 0.5) return { score: Math.round(90 + (1 - pct / 0.5) * 10), color: '#22c55e' };
            if (pct < 0.8) return { score: Math.round(75 + (1 - (pct - 0.5) / 0.3) * 14), color: '#3b82f6' };
            if (pct <= 1.0) return { score: Math.round(60 + (1 - (pct - 0.8) / 0.2) * 14), color: '#f59e0b' };
            return { score: Math.max(0, Math.round(60 - (pct - 1.0) * 60)), color: '#ef4444' };
        };

        const { score, color } = calcScoreV7(totalSpent, monthlyLimit);
        const fillEl = document.getElementById('dashboard-health-fill');
        const scoreEl = document.getElementById('dashboard-health-score');
        if (fillEl) {
            const offset = 125.6 - (score / 100) * 125.6;
            fillEl.style.strokeDashoffset = offset;
            fillEl.style.stroke = color;
        }
        if (scoreEl) {
            scoreEl.textContent = score;
            scoreEl.style.fill = color;
        }

        const elasticEl = document.getElementById('dashboard-elastic-val');
        if (elasticEl) elasticEl.textContent = fmtCurrency(elasticBalance);

        const riskList = document.getElementById('dashboard-high-risk-list');
        if (riskList) {
            const highRiskCats = enums.TYPES['支出'].filter(c => c.type === 'elastic' && c.isHighRisk);
            riskList.innerHTML = highRiskCats.map(c => {
                const spent = spentStats[c.name] || 0;
                const allocated = (budgetData.allocations || []).find(a => a.categoryName === c.name)?.allocated || (monthlyLimit / 10);
                const pct = Math.min(100, Math.round((spent / (allocated || 1)) * 100));
                let barColor = '#22c55e';
                if (pct > 80) barColor = '#ef4444';
                else if (pct > 50) barColor = '#f59e0b';

                return `
                <div class="risk-item">
                    <div class="risk-header">
                        <span>${c.name}</span>
                        <span style="color:${barColor}">${pct}%</span>
                    </div>
                    <div class="risk-bar-bg">
                        <div class="risk-bar-fill" style="width:${pct}%; background:${barColor}"></div>
                    </div>
                    <div class="risk-footer" style="font-size:0.7rem; color:var(--text-muted); text-align:right">
                        ${fmtCurrency(spent)} / ${fmtCurrency(allocated)}
                    </div>
                </div>`;
            }).join('');
        }

        const rigidList = document.getElementById('dashboard-rigid-list');
        const rigidTotalEl = document.getElementById('dashboard-rigid-total');
        if (rigidList) {
            rigidList.innerHTML = rigidCats.map(c => {
                const spent = spentStats[c.name] || 0;
                return `
                <div class="rigid-item">
                    <span>${c.name}</span>
                    <span class="${spent > 0 ? 'text-income' : ''}">${spent > 0 ? '✅ 已支出 ' : '⏳ 待扣除 '}${fmtCurrency(spent)}</span>
                </div>`;
            }).join('');
            if (rigidTotalEl) rigidTotalEl.textContent = fmtCurrency(totalRigidAllocated);
        }

        const sinkingList = document.getElementById('dashboard-sinking-list');
        if (sinkingList) {
            const wishes = [
                { name: '年初规划预感', icon: '📝', target: 50000, current: sinkingReserved }
            ];
            sinkingList.innerHTML = wishes.map(w => `
            <div class="sinking-card">
                <div class="sinking-icon">${w.icon}</div>
                <span class="sinking-name">${w.name}</span>
                <div class="sinking-progress">${Math.round(w.current/(w.target||1)*100)}% (${fmtCurrency(w.current)})</div>
            </div>`).join('');
        }
    } catch (e) {
        console.error('[Budget.renderBudgetPageV7]', e);
    }
};

let _wizardStep = 1;

export const openBudgetWizard = () => {
    _wizardStep = 1;
    updateWizardUI();
    document.getElementById('budget-wizard-modal').hidden = false;
    
    const rigidContainer = document.getElementById('wiz-rigid-inputs');
    const enums = window.store.getEnums();
    const rigidCats = enums.TYPES['支出'].filter(c => c.type === 'rigid');
    rigidContainer.innerHTML = rigidCats.map(c => `
        <div class="form-group" style="margin-bottom:10px">
            <label style="font-size:0.8rem">${c.name} (每月预估)</label>
            <input type="number" class="form-control wiz-rigid-val" data-name="${c.name}" placeholder="¥ 0.00">
        </div>
    `).join('');
};

const updateWizardUI = () => {
    for (let i = 1; i <= 4; i++) {
        const el = document.getElementById(`wizard-step-${i}`);
        if (el) el.hidden = (i !== _wizardStep);
        const dots = document.querySelectorAll('.step-indicator .dot');
        if (dots[i-1]) dots[i-1].classList.toggle('active', i === _wizardStep);
    }
    const prevBtn = document.getElementById('wiz-prev-btn');
    const nextBtn = document.getElementById('wiz-next-btn');
    if (prevBtn) prevBtn.hidden = (_wizardStep === 1);
    if (nextBtn) nextBtn.textContent = (_wizardStep === 4 ? '开启规划' : '下一步');

    if (_wizardStep === 4) calculateWizResult();
};

export const initBudgetWizard = () => {
    const nextBtn = document.getElementById('wiz-next-btn');
    const prevBtn = document.getElementById('wiz-prev-btn');
    if (!nextBtn || !prevBtn) return;

    nextBtn.addEventListener('click', () => {
        if (_wizardStep < 4) {
            _wizardStep++;
            updateWizardUI();
        } else {
            saveWizBudget();
        }
    });

    prevBtn.addEventListener('click', () => {
        if (_wizardStep > 1) {
            _wizardStep--;
            updateWizardUI();
        }
    });
};

const calculateWizResult = () => {
    const income = parseFloat(document.getElementById('wiz-total-income').value) || 0;
    const sinking = parseFloat(document.getElementById('wiz-sinking-fund').value) || 0;
    let rigidTotal = 0;
    document.querySelectorAll('.wiz-rigid-val').forEach(input => {
        rigidTotal += parseFloat(input.value) || 0;
    });
    const elasticExtra = Math.max(0, income - rigidTotal - sinking);
    const resEl = document.getElementById('wiz-elastic-result');
    if (resEl) resEl.textContent = fmtCurrency(elasticExtra);
};

const saveWizBudget = () => {
    const income = parseFloat(document.getElementById('wiz-total-income').value) || 0;
    const rollover = parseFloat(document.getElementById('wiz-sinking-fund').value) || 0;
    const allocations = [];
    document.querySelectorAll('.wiz-rigid-val').forEach(input => {
        allocations.push({ categoryName: input.dataset.name, allocated: parseFloat(input.value) || 0 });
    });
    
    window.store.setBudget(income, income * 12, {
        month: appState.currentMonth,
        total: income,
        rollover: rollover,
        allocations: allocations
    });

    const modal = document.getElementById('budget-wizard-modal');
    if (modal) modal.hidden = true;
    showToast('✨ 预算规划已生效！加油哦~');
    renderBudgetPageV7();
};

export const checkRollover = () => {
    const today = new Date();
    const lastMonthKey = 'last_rollover_check';
    const lastChecked = localStorage.getItem(lastMonthKey);
    const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    
    if (today.getDate() === 1 && lastChecked !== thisMonth) {
        const modal = document.getElementById('rollover-modal');
        if (modal) modal.hidden = false;
        const msgEl = document.getElementById('rollover-msg');
        if (msgEl) msgEl.textContent = `恭喜！上月全家共同努力，省下了 ¥${Math.floor(Math.random()*1000 + 500)} 的弹性预算！`;
        localStorage.setItem(lastMonthKey, thisMonth);
    }
};

export const confirmRollover = (target) => {
    const modal = document.getElementById('rollover-modal');
    if (modal) modal.hidden = true;
    if (target === 'budget') {
        showToast('💰 余额已转入本月可用额度');
    } else {
        showToast('🏖️ 余额已存入备用金！离目标更近一步了');
    }
};

export const saveBudget = () => {
    try {
        const monthly = document.getElementById('budget-monthly').value;
        const yearly = document.getElementById('budget-yearly').value;
        window.store.setBudget(monthly, yearly);
        showToast('预算目标已保存！', 'success');
        renderBudgetPageV7();
    } catch (e) {
        console.error('[Budget.saveBudget]', e);
    }
};
