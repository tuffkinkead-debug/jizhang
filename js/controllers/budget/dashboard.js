import { appState } from '../appState.js';
import { fmtCurrency } from '../../utils/formatters.js';
import { showToast } from '../../utils/dom.js';
import { showBudgetModal } from './modal.js';

const calculateSurplusScore = (surplus, expectedIncome, actualIncome) => {
    if (surplus >= 0) return 100;
    const base = Math.max(expectedIncome, actualIncome, 1);
    let score = 100 + ((surplus / base) * 100);
    return Math.max(0, Math.round(score));
};

const calculateFlexibleScore = (flexLimit, flexExpense) => {
    if (flexLimit === 0) return 100;
    if (flexExpense <= flexLimit) {
        return Math.round(((flexLimit - flexExpense) / flexLimit) * 100);
    }
    return 0;
};

const getHealthColor = (score) => {
    if (score >= 90) return 'var(--color-income)'; 
    if (score >= 70) return '#3b82f6';
    if (score >= 50) return '#f59e0b';
    return 'var(--color-expense)';
};

export const renderDashboard = (container, state, committedRewards, renderBudgetPageV7, saveStore, getStatusForReward) => {
    const totalSavings = state.plannedSavings.reduce((sum, item) => sum + item.amount, 0);
    const totalFixed = state.fixedExpenses.reduce((sum, item) => sum + item.amount, 0);
    const totalFlexibleLimit = state.flexibleBudgetLimit.reduce((sum, item) => sum + item.amount, 0);
    
    const { actualIncome, actualFlexibleExpense, expectedIncome } = state.externalData;
    
    const rawSurplus = actualIncome - totalSavings - totalFixed - actualFlexibleExpense;
    const projectedSurplus = rawSurplus - committedRewards; 
    
    const remainingFlexible = totalFlexibleLimit - actualFlexibleExpense;
    
    const surplusScore = calculateSurplusScore(rawSurplus, expectedIncome, actualIncome);
    const flexScore = calculateFlexibleScore(totalFlexibleLimit, actualFlexibleExpense);
    
    const surplusColor = getHealthColor(surplusScore);
    const flexColor = getHealthColor(flexScore);

    const pendingWishes = state.rewards.filter(r => getStatusForReward(r) === 1);
    const doneWishes = state.rewards.filter(r => getStatusForReward(r) === 2);

    const html = `
    <div class="bv7-container fade-in">
        <header class="chart-panel glass" style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 1.5rem; padding: 1.5rem;">
            <div>
                <h1 class="panel-title" style="margin:0; display:flex; align-items:center; gap:0.5rem; font-size:1.5rem; font-weight:800;">
                    <i class="fa-solid fa-leaf" style="color:var(--color-income);"></i> 家庭预算看板
                </h1>
                <div style="margin-top:0.5rem; display:flex; align-items:center; gap:0.5rem;">
                    <input type="month" id="budget-month-picker" value="${appState.currentMonth}" class="form-control" style="width:140px; padding:0.25rem 0.5rem; font-size:0.875rem; border-radius:0.5rem;">
                    <span class="bv7-text-muted">概览</span>
                </div>
            </div>

            <div style="display:flex; gap: 0.75rem;">
                <button id="btn-budget-settings" class="btn btn--secondary" style="border-radius:2rem; padding: 0.5rem 1rem;"><i class="fa-solid fa-wand-magic-sparkles"></i> 重新规划向导</button>
                <button id="btn-roulette" class="btn btn--primary" style="border-radius:2rem; padding: 0.5rem 1rem;"><i class="fa-solid fa-gift"></i> 心愿单摇奖</button>
            </div>
        </header>

        <div class="dashboard-grid">
            <!-- Left Column -->
            <div style="display:flex; flex-direction:column; gap:1.5rem;">
                
                <div class="chart-panel glass">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.5rem;">
                        <div>
                            <p class="bv7-text-muted" style="margin-bottom:0.5rem; font-weight:600;">本月剩余弹性预算</p>
                            <div style="display:flex; align-items:baseline; gap:0.5rem;">
                                <span class="bv7-val-lg" style="color:${remainingFlexible < 0 ? 'var(--color-expense)' : 'var(--text-color)'}">
                                    ${remainingFlexible < 0 ? '-' : ''}${fmtCurrency(Math.abs(remainingFlexible))}
                                </span>
                                <span class="bv7-text-muted">/ ${fmtCurrency(totalFlexibleLimit)}</span>
                            </div>
                        </div>
                        <div class="bv7-health-badge" id="badge-flex-score" style="padding: 0.25rem 0.5rem; flex-direction:row; gap:0.5rem; cursor:pointer;" title="点击查看评分规则">
                            <div class="bv7-health-label" style="margin:0;">预算分 <i class="fa-regular fa-circle-question"></i></div>
                            <div class="bv7-health-score" style="font-size:1.1rem; color:${flexColor}; margin:0;">${flexScore}</div>
                        </div>
                    </div>
                    <div class="bv7-progress-bg">
                        <div class="bv7-progress-fill" style="width:${Math.max(0, Math.min(100, (remainingFlexible / totalFlexibleLimit) * 100))}%; background:${remainingFlexible < 0 ? 'var(--color-expense)' : 'var(--color-income)'};"></div>
                    </div>
                </div>

                <div class="chart-panel glass">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
                        <h3 class="panel-title" style="margin:0;"><i class="fa-solid fa-scale-balanced" style="color:var(--color-income);"></i> 收支平衡预测</h3>
                        <div class="bv7-health-badge" id="badge-surplus-score" style="padding: 0.25rem 0.5rem; flex-direction:row; gap:0.5rem; cursor:pointer;" title="点击查看评分规则">
                            <div class="bv7-health-label" style="margin:0;">平衡分 <i class="fa-regular fa-circle-question"></i></div>
                            <div class="bv7-health-score" style="font-size:1.1rem; color:${surplusColor}; margin:0;">${surplusScore}</div>
                        </div>
                    </div>

                    <div class="bv7-balance-grid">
                        <div class="bv7-balance-item">
                            <p class="bv7-text-muted" style="margin-bottom:0.25rem;">预计总收入</p>
                            <p class="bv7-val-md">${fmtCurrency(expectedIncome)}</p>
                        </div>
                        <div class="bv7-balance-item" style="border-left: 3px solid ${actualIncome >= expectedIncome ? 'var(--color-income)' : '#f59e0b'};">
                            <p class="bv7-text-muted" style="margin-bottom:0.25rem;">当前实际收入</p>
                            <p class="bv7-val-md">
                                ${fmtCurrency(actualIncome)}
                            </p>
                            <p style="font-size:0.75rem; color:var(--text-muted); margin-top:0.25rem;">
                                差额: ${actualIncome >= expectedIncome ? '' : '-'}${fmtCurrency(Math.abs(actualIncome - expectedIncome))}
                            </p>
                        </div>
                    </div>
                </div>

                <!-- 奖励基金池（独立高亮卡片） -->
                <div class="chart-panel glass" style="border-top: 4px solid var(--primary-color);">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.5rem;">
                        <h3 class="panel-title" style="margin:0;"><i class="fa-solid fa-gem" style="color:var(--primary-color);"></i> 奖励基金池</h3>
                    </div>
                    <p style="font-size:0.8rem; color:var(--text-muted); margin-bottom: 1rem;">当前已攒下的心愿抽奖基金</p>
                    <span class="bv7-val-lg" style="color:var(--primary-color); display:block;">
                        ${fmtCurrency(state.accumulatedRewardFund)}
                    </span>
                </div>

                <!-- 月末结余预测卡片 -->
                <div class="chart-panel glass" style="flex-direction:column; align-items:flex-start; gap:1.25rem;">
                    <div style="width:100%; display:flex; flex-direction:column; gap:0.5rem;">
                        <h3 class="panel-title" style="margin:0;"><i class="fa-solid fa-wallet" style="color:#0ea5e9;"></i> 月末结余预测</h3>
                        <p style="font-size:0.75rem; color:var(--text-muted); margin:0;">实际收入 - 计划储蓄 - 刚性 - 实际弹性</p>
                        <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-top:0.5rem;">
                            <span class="bv7-val-md" style="color:${projectedSurplus >= 0 ? 'var(--text-color)' : 'var(--color-expense)'}; font-size:1.5rem; margin:0;">
                                ${projectedSurplus < 0 ? '-' : ''}${fmtCurrency(Math.abs(projectedSurplus))}
                            </span>
                            <button id="btn-commit-surplus" class="btn btn--primary" style="white-space:nowrap; padding: 0.5rem 1rem; font-size:0.9rem; border-radius: 2rem;" ${projectedSurplus <= 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>存入奖励基金</button>
                        </div>
                    </div>
                </div>

            </div>

             <!-- Right Column -->
             <div style="display:flex; flex-direction:column; gap:1.5rem;">
                
                <!-- 刚性保护 -->
                <div class="chart-panel glass">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.25rem;">
                        <h3 class="panel-title" style="margin:0;"><i class="fa-solid fa-shield-heart" style="color:#f43f5e;"></i> 刚性支出保护</h3>
                        <span class="bv7-val-md">${fmtCurrency(totalFixed)}</span>
                    </div>
                    <p class="panel-title-sub">每月雷打不动的开销，系统优先扣除。</p>
                    
                    <div style="display:flex; flex-direction:column; max-height:220px; overflow-y:auto; padding-right:0.25rem;">
                        ${state.fixedExpenses.map(item => `
                            <div class="bv7-list-item-fixed">
                                <div><span style="font-weight:600; font-size:0.95rem;">${item.name}</span> <span style="font-size:0.75rem; color:var(--text-muted); margin-left:0.5rem;">${item.payDate}号</span></div>
                                <div style="display:flex; align-items:center;">
                                    <span style="font-weight:bold; font-size:0.95rem; margin-right: 0.5rem;">${fmtCurrency(item.amount)}</span>
                                    <div class="bv7-item-hover-actions">
                                        <button class="bv7-btn-action del-btn db-del" data-type="fixedExpenses" data-id="${item.id}" style="width:24px; height:24px;"><i class="fa-solid fa-xmark"></i></button>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                        ${state.fixedExpenses.length === 0 ? '<p class="bv7-text-muted" style="text-align:center; margin-top:0.5rem;">暂无条目</p>' : ''}
                    </div>
                    
                    <div style="background:rgba(0,0,0,0.02); padding:0.75rem; border-radius:0.75rem; display:flex; gap:0.5rem; margin-top:1rem; align-items:center;">
                        <input type="text" id="add-fx-name" placeholder="名称" class="form-control" style="flex:1; padding:0.25rem 0.5rem; font-size:0.85rem;">
                        <input type="number" id="add-fx-amt" placeholder="金额" class="form-control" style="width:70px; padding:0.25rem 0.5rem; font-size:0.85rem;">
                        <input type="number" id="add-fx-date" placeholder="日" class="form-control" style="width:40px; padding:0.25rem 0.5rem; font-size:0.85rem;" title="扣款日">
                        <button class="btn btn--secondary db-add" data-type="fixedExpenses" style="padding:0.25rem 0.75rem; border-radius:1rem; font-size:0.85rem;"><i class="fa-solid fa-plus"></i></button>
                    </div>
                </div>

                <!-- 计划储蓄 -->
                <div class="chart-panel glass">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.25rem;">
                        <h3 class="panel-title" style="margin:0;"><i class="fa-solid fa-piggy-bank" style="color:#10b981;"></i> 计划储蓄目标</h3>
                        <span class="bv7-val-md">${fmtCurrency(totalSavings)}</span>
                    </div>
                    <p class="panel-title-sub">为了美好的积蓄，优先扣下的财富目标。</p>
                    <div style="display:flex; flex-direction:column; max-height:200px; overflow-y:auto; padding-right:0.25rem;">
                        ${state.plannedSavings.map(item => `
                            <div class="bv7-list-item-fixed">
                                <div><span style="font-weight:600; font-size:0.95rem;">${item.name}</span></div>
                                <div style="display:flex; align-items:center;">
                                    <span style="font-weight:bold; font-size:0.95rem; color:#10b981; margin-right: 0.5rem;">${fmtCurrency(item.amount)}</span>
                                    <div class="bv7-item-hover-actions">
                                        <button class="bv7-btn-action del-btn db-del" data-type="plannedSavings" data-id="${item.id}" style="width:24px; height:24px;"><i class="fa-solid fa-xmark"></i></button>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                        ${state.plannedSavings.length === 0 ? '<p class="bv7-text-muted" style="text-align:center; margin-top:0.5rem;">暂无条目</p>' : ''}
                    </div>

                    <div style="background:rgba(0,0,0,0.02); padding:0.75rem; border-radius:0.75rem; display:flex; gap:0.5rem; margin-top:1rem; align-items:center;">
                        <input type="text" id="add-sv-name" placeholder="名称" class="form-control" style="flex:1; padding:0.25rem 0.5rem; font-size:0.85rem;">
                        <input type="number" id="add-sv-amt" placeholder="金额" class="form-control" style="width:90px; padding:0.25rem 0.5rem; font-size:0.85rem;">
                        <button class="btn btn--secondary db-add" data-type="plannedSavings" style="padding:0.25rem 0.75rem; border-radius:1rem; font-size:0.85rem;"><i class="fa-solid fa-plus"></i></button>
                    </div>
                </div>

                <!-- 心愿待办（没有也要展示并可以加心愿） -->
                <div class="chart-panel glass">
                    <h3 class="panel-title" style="margin-bottom:0.25rem;"><i class="fa-solid fa-list-check" style="color:var(--primary-color);"></i> 家庭心愿单</h3>
                    <p class="panel-title-sub">未达成的心愿供抽奖，已抽中的请在现实中实现他</p>
                    
                    <div style="display:flex; flex-direction:column; gap:0.5rem; max-height:250px; overflow-y:auto; padding-right:0.25rem;">
                        ${state.rewards.length === 0 ? '<p class="bv7-text-muted" style="text-align:center; margin-top:0.5rem;">暂时还没心愿，快增加一些惊喜吧！</p>' : ''}
                        
                        ${state.rewards.map(w => {
                            const status = getStatusForReward(w);
                            // 0: 待抽奖 (未抽中)
                            // 1: 已抽中(待在现实达成)
                            // 2: 已达成(已归档完)
                            
                            if (status === 0) {
                                return `
                                <div class="bv7-wish-item">
                                    <div>
                                        <span class="wish-text" style="font-weight:600; font-size:0.95rem;">${w.name}</span>
                                        <span style="font-size:0.7rem; color:var(--text-muted); margin-left:0.5rem;">(待抽奖)</span>
                                    </div>
                                    <div style="display:flex; align-items:center;">
                                        <span style="font-weight:bold; font-size:0.95rem; color:var(--text-muted); margin-right: 0.5rem;">${fmtCurrency(w.targetAmount)}</span>
                                        <div class="bv7-item-hover-actions">
                                            <button class="bv7-btn-action del-btn db-del" data-type="rewards" data-id="${w.id}" style="width:24px; height:24px;"><i class="fa-solid fa-xmark"></i></button>
                                        </div>
                                    </div>
                                </div>
                                `;
                            } else {
                                const isDone = status === 2;
                                return `
                                <div class="bv7-wish-item ${isDone ? 'done' : ''}">
                                    <div>
                                        <span class="wish-text" style="font-weight:600; font-size:0.95rem;">${w.name}</span>
                                        <span style="font-size:0.7rem; color:var(--primary-color); margin-left:0.5rem;">${isDone ? '(已达成)' : '(待实现)'}</span>
                                    </div>
                                    <div style="display:flex; align-items:center; gap:0.75rem;">
                                        <input type="checkbox" class="bv7-wish-checkbox" data-id="${w.id}" ${isDone ? 'checked' : ''} title="勾选以标记为现实中已完成此心愿">
                                        <div class="bv7-item-hover-actions">
                                            <button class="bv7-btn-action del-btn db-del" data-type="rewards" data-id="${w.id}" style="width:24px; height:24px;"><i class="fa-solid fa-xmark"></i></button>
                                        </div>
                                    </div>
                                </div>
                                `;
                            }
                        }).join('')}
                    </div>

                    <div style="background:linear-gradient(135deg, rgba(var(--primary-rgb),0.02), transparent); padding:0.75rem; border-radius:0.75rem; display:flex; gap:0.5rem; margin-top:1rem; align-items:center; border: 1px solid rgba(var(--primary-rgb),0.1)">
                        <input type="text" id="add-rw-name" placeholder="心愿名称" class="form-control" style="flex:1; padding:0.25rem 0.5rem; font-size:0.85rem;">
                        <input type="number" id="add-rw-amt" placeholder="金额" class="form-control" style="width:90px; padding:0.25rem 0.5rem; font-size:0.85rem;">
                        <button class="btn btn--primary db-add" data-type="rewards" style="padding:0.25rem 0.75rem; border-radius:1rem; font-size:0.85rem;"><i class="fa-solid fa-plus"></i></button>
                    </div>
                </div>

             </div>
        </div>
    </div>
    `;

    container.innerHTML = html;

    // ----- 事件绑定 ------

    container.querySelector('#badge-flex-score')?.addEventListener('click', () => {
        showBudgetModal({
            title: '剩余弹性预算打分规则',
            icon: 'fa-star',
            iconColor: flexColor,
            content: `<b>得分公式：</b>(限额 - 已用) / 限额 * 100<br><br><b>本月限额：</b>¥${totalFlexibleLimit.toFixed(2)}<br><b>已用金额：</b>¥${actualFlexibleExpense.toFixed(2)}<br><br><i>若超支得分为 0。您当前得分为：<span style="color:${flexColor}; font-weight:bold; font-size:1.2rem;">${flexScore}</span>。<br>得分越高表明您本月家庭日常支出控制得越好！</i>`,
            showActions: false
        });
    });

    container.querySelector('#badge-surplus-score')?.addEventListener('click', () => {
        showBudgetModal({
            title: '月末收支平衡预测打分',
            icon: 'fa-scale-balanced',
            iconColor: surplusColor,
            content: `<b>核心理念：</b>家庭总收入能否覆盖所有的固定支出预留及储蓄承诺。<br><br>当实际收入 >= 所有计划与刚性支出总和时，系统将打满 100 分。<br><br><i>如入不敷出收支落差巨大，系统会判定低分甚至给负分（目前为 <span style="color:${surplusColor}; font-weight:bold; font-size:1.2rem;">${surplusScore}</span>），以警告家庭财务可能处于严重透支状态！</i>`,
            showActions: false
        });
    });

    // 【1】顶部按钮
    container.querySelector('#btn-budget-settings')?.addEventListener('click', () => {
        appState.showBudgetWizard = true;
        renderBudgetPageV7();
    });

    container.querySelector('#btn-roulette')?.addEventListener('click', () => {
        import('./roulette.jsx').then(({ renderRewardRoulette }) => {
            renderRewardRoulette(container, state, renderBudgetPageV7, getStatusForReward, saveStore);
        }).catch(err => {
            console.error("加载大转盘组件失败", err);
            showToast("功能加载失败，请重试", "error");
        });
    });

    // 【2】存入奖励基金
    container.querySelector('#btn-commit-surplus')?.addEventListener('click', () => {
        if(projectedSurplus <= 0) return;
        showBudgetModal({
            title: '存入奖励基金',
            icon: 'fa-piggy-bank',
            iconColor: 'var(--primary-color)',
            content: `系统预测本月结余为 <b>¥${projectedSurplus}</b>（实际收入扣除所有项目后）。<br><br>您确定将这笔盈余【锁定】并一键转入属于家人的<b>心愿奖励基金池</b>里吗？用于接下来的心愿抽奖！`,
            okText: '确认转入',
            cancelText: '再考虑下',
            onOk: () => {
                if(!state.rewardDeposits) state.rewardDeposits = [];
                state.rewardDeposits.push({ month: appState.currentMonth, amount: projectedSurplus, id: Date.now() });
                state.accumulatedRewardFund += projectedSurplus;
                saveStore();
                renderBudgetPageV7();
                showToast(`成功存入心愿基金: ¥${projectedSurplus}`, 'success');
            },
            onCancel: () => {}
        });
    });

    // 【3】月选器
    const monthPicker = container.querySelector('#budget-month-picker');
    if (monthPicker) {
        monthPicker.addEventListener('change', (e) => {
            if (e.target.value) {
                appState.currentMonth = e.target.value;
                const txFilter = document.getElementById('filter-month');
                if (txFilter) txFilter.value = e.target.value;
                renderBudgetPageV7();
            }
        });
    }

    // 【4】心愿勾选状态切换
    container.querySelectorAll('.bv7-wish-checkbox').forEach(cb => {
        cb.addEventListener('change', (e) => {
            const id = parseInt(e.target.dataset.id);
            const wish = state.rewards.find(r => r.id === id);
            if(wish) {
                wish.status = e.target.checked ? 2 : 1; 
                saveStore();
                renderBudgetPageV7();
            }
        });
    });

    // 【5】各卡片下的快捷删除功能
    container.querySelectorAll('.db-del').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const listType = e.currentTarget.dataset.type;
            const id = parseInt(e.currentTarget.dataset.id);
            showBudgetModal({
                title: '移除警告',
                icon: 'fa-trash-can',
                iconColor: 'var(--color-expense)',
                content: `您确认要把该项目从预算管理板块内彻底抹除吗？操作不可逆转。`,
                okText: '果断卸载',
                cancelText: '点错了',
                onOk: () => {
                    state[listType] = state[listType].filter(item => item.id !== id);
                    saveStore();
                    renderBudgetPageV7();
                    showToast('移除成功', 'success');
                },
                onCancel: () => {}
            });
        });
    });

    // 【6】各卡片下的快捷添加功能
    document.querySelectorAll('.db-add').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const listType = e.currentTarget.dataset.type;
            let nameId, amtId, dateId;
            if(listType === 'fixedExpenses') { nameId = 'add-fx-name'; amtId = 'add-fx-amt'; dateId = 'add-fx-date'; }
            else if(listType === 'plannedSavings') { nameId = 'add-sv-name'; amtId = 'add-sv-amt'; }
            else if(listType === 'rewards') { nameId = 'add-rw-name'; amtId = 'add-rw-amt'; }

            const name = document.getElementById(nameId)?.value.trim();
            const amt = parseFloat(document.getElementById(amtId)?.value);
            
            if (!name || isNaN(amt)) {
                showToast('请完整填写名称和金额', 'error');
                return;
            }
            if (amt < 0) {
                showToast('金额不能为负数', 'error');
                return;
            }

            const newItem = { id: Date.now(), name };
            if (listType === 'rewards') {
                newItem.targetAmount = amt;
                newItem.isAchieved = false;
                newItem.status = 0;
            } else {
                newItem.amount = amt;
                if(listType === 'fixedExpenses') {
                    const dateVal = parseInt(document.getElementById(dateId)?.value) || 1;
                    newItem.payDate = Math.min(Math.max(dateVal, 1), 31);
                }
            }

            state[listType].push(newItem);
            saveStore();
            renderBudgetPageV7();
        });
    });
};
