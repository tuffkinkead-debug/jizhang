import { appState } from '../appState.js';
import { fmtCurrency } from '../../utils/formatters.js';
import { showToast } from '../../utils/dom.js';

let _wizardStep = 1;
let editModeId = null; 

export const renderSetupWizard = (container, state, renderBudgetPageV7, saveStore) => {
    // 自动补齐基础样例如果为空
    if (state.plannedSavings.length === 0 && state.externalData.expectedIncome === 0) {
        state.externalData.expectedIncome = 20000;
        state.plannedSavings.push({ id: Date.now()+1, name: '定期存款', amount: 5000 });
        state.fixedExpenses.push({ id: Date.now()+2, name: '房贷/房租', amount: 4000, payDate: 10 });
        state.flexibleBudgetLimit.push({ id: Date.now()+3, name: '餐饮买菜', amount: 3000 });
        saveStore();
    }

    const html = `
    <div class="bv7-wizard-wrapper fade-in">
        <button id="wiz-close" style="position:absolute; right:1.5rem; top:1.5rem; background:none; border:none; color:var(--text-muted); font-size:1.5rem; cursor:pointer; opacity:0.6; transition:0.2s;"><i class="fa-solid fa-xmark"></i></button>
        <div class="chart-panel glass" style="padding:2.5rem 2.5rem; border-radius: 1.5rem; box-shadow: 0 10px 40px rgba(0,0,0,0.06); position: relative;">
            <div style="display:flex; align-items:center; gap:0.5rem; font-weight:700; font-size:1.25rem; margin-bottom: 1rem;">
                <i class="fa-solid fa-route" style="color:var(--primary-color);"></i> 预算规划向导
            </div>
            
            <div class="bv7-step-dots">
                ${[1,2,3,4,5].map(i => `<div class="bv7-step-dot ${i === _wizardStep ? 'active' : ''}"></div>`).join('')}
            </div>
            
            <div id="wizard-content" style="min-height:300px; display:flex; flex-direction:column; justify-content:flex-start; margin-top: 2rem;"></div>

            <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--border-color); padding-top:1.5rem; margin-top:2.5rem;">
                <span id="wiz-step-text" style="font-size:0.875rem; color:var(--text-muted); font-weight:500;"></span>
                <div style="display:flex; gap:0.75rem;">
                    <button id="wiz-prev-btn" class="btn btn--secondary" style="display: ${_wizardStep > 1 ? 'block' : 'none'}; border-radius:2rem; padding:0.5rem 1rem;">上一步</button>
                    <button id="wiz-next-btn" class="btn btn--primary" style="border-radius:2rem; padding:0.5rem 1.5rem;">下一步 &rarr;</button>
                </div>
            </div>
        </div>
    </div>
    `;
    container.innerHTML = html;
    
    // 绑定关闭按钮
    container.querySelector('#wiz-close').addEventListener('click', () => {
        appState.showBudgetWizard = false;
        renderBudgetPageV7();
    });

    bindWizardActions(state, container, renderBudgetPageV7, saveStore);
    updateWizardView(state, renderBudgetPageV7, saveStore);
};

const updateWizardView = (state, renderBudgetPageV7, saveStore) => {
    const content = document.getElementById('wizard-content');
    const stepText = document.getElementById('wiz-step-text');
    const nextBtn = document.getElementById('wiz-next-btn');
    const prevBtn = document.getElementById('wiz-prev-btn');

    stepText.innerText = `步骤 ${_wizardStep} / 5`;
    if(prevBtn) prevBtn.style.display = _wizardStep > 1 ? 'block' : 'none';

    const dots = document.querySelectorAll('.bv7-step-dot');
    dots.forEach((dot, index) => {
        const isActive = index + 1 <= _wizardStep;
        dot.className = `bv7-step-dot ${isActive ? 'active' : ''}`;
        dot.style.background = isActive ? 'var(--primary-color)' : 'rgba(0,0,0,0.08)';
    });

    switch (_wizardStep) {
        case 1:
            content.innerHTML = `
                <h2 style="font-size:1.5rem; font-weight:bold; margin-bottom:1rem;">第一步：预计家庭总收入</h2>
                <p style="color:var(--text-muted); font-size:0.95rem; margin-bottom:2rem; line-height:1.6;">设定本月预计到手的总收入，作为预算规划的基础。实际收入将由外部记账软件同步。</p>
                
                <div style="background:var(--bg-color); padding:2rem; border-radius:1.25rem; text-align:center; border: 1px solid var(--border-color); box-shadow: 0 4px 15px rgba(0,0,0,0.02);">
                    <p style="font-size:0.9rem; color:var(--text-muted); margin-bottom:0.5rem; font-weight:600;">预计收入 (元)</p>
                    <input type="number" id="wiz-expected-income" class="bv7-input-large" value="${state.externalData.expectedIncome || ''}" placeholder="0.00">
                </div>
            `;
            setTimeout(() => {
                const incInput = document.getElementById('wiz-expected-income');
                if(incInput) {
                    incInput.focus();
                    incInput.addEventListener('input', (e) => {
                        const val = parseFloat(e.target.value);
                        if(val < 0) { showToast('收入不能为负数', 'error'); e.target.value = 0; }
                        else state.externalData.expectedIncome = val || 0;
                    });
                }
            }, 0);
            break;
            
        case 2:
            content.innerHTML = `
                <h2 style="font-size:1.5rem; font-weight:bold; margin-bottom:1.5rem;">第二步：计划储蓄</h2>
                
                <div style="background:rgba(0,0,0,0.02); padding:1rem; border-radius:1rem; border:1px solid var(--border-color); margin-bottom:1.5rem; display:flex; flex-direction:column; align-items:center; gap:0.5rem;">
                    <div style="display:flex; gap:0.5rem; width:100%;">
                        <input type="text" id="wiz-name" placeholder="储蓄项目 (如: 定期存款)" class="form-control" style="flex:1; background:var(--bg-color); border-radius:0.5rem; font-size:0.95rem;">
                        <input type="number" id="wiz-amt" placeholder="金额" class="form-control" style="width:110px; background:var(--bg-color); border-radius:0.5rem; font-size:0.95rem;">
                        <button class="btn btn--secondary" id="wiz-add" style="border-radius:0.5rem; padding: 0 1rem;"><i class="fa-solid fa-plus"></i></button>
                    </div>
                </div>

                <div id="wiz-list" style="display:flex; flex-direction:column; max-height:220px; overflow-y:auto; padding-right:0.5rem;">
                    ${state.plannedSavings.map(item => `
                        <div class="bv7-list-item">
                            <span style="font-weight:600; font-size:1rem;">${item.name}</span>
                            <div class="bv7-flex-row">
                                <span style="font-weight:bold; color:var(--color-income); font-size:1.1rem; margin-right:0.5rem;">${fmtCurrency(item.amount)}</span>
                                <button class="bv7-btn-action del-btn" data-id="${item.id}" title="删除"><i class="fa-solid fa-xmark"></i></button>
                            </div>
                        </div>
                    `).join('')}
                    ${state.plannedSavings.length === 0 ? '<p style="text-align:center; color:var(--text-muted); padding:1rem;">尚未添加储蓄项目</p>' : ''}
                </div>
            `;
            attachListEvents(state, 'plannedSavings', false, renderBudgetPageV7, saveStore);
            break;
            
        case 3:
            content.innerHTML = `
                <h2 style="font-size:1.5rem; font-weight:bold; margin-bottom:1.5rem;">第三步：刚性支出</h2>
                
                 <div style="background:rgba(0,0,0,0.02); padding:1rem; border-radius:1rem; border:1px solid var(--border-color); margin-bottom:1.5rem; display:flex; flex-direction:column; gap:0.75rem;">
                    <div style="display:flex; gap:0.5rem; width:100%;">
                        <input type="text" id="wiz-name" placeholder="支出项目 (如: 房租)" class="form-control" style="flex:1; background:var(--bg-color); border-radius:0.5rem; font-size:0.95rem;">
                        <input type="number" id="wiz-amt" placeholder="金额" class="form-control" style="width:110px; background:var(--bg-color); border-radius:0.5rem; font-size:0.95rem;">
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div style="display:flex; align-items:center; gap:0.5rem;">
                            <span style="font-size:0.85rem; color:var(--text-muted);">扣款日</span>
                            <input type="number" id="wiz-date" placeholder="10" min="1" max="31" class="form-control" style="width:60px; padding:0.25rem 0.5rem; text-align:center; background:var(--bg-color); border-radius:0.5rem; font-size:0.95rem;">
                        </div>
                        <button class="btn btn-secondary" id="wiz-add" style="border-radius:0.5rem; padding: 0.25rem 1rem;"><i class="fa-solid fa-plus"></i> 追加</button>
                    </div>
                </div>

                <div id="wiz-list" style="display:flex; flex-direction:column; max-height:220px; overflow-y:auto; padding-right:0.5rem;">
                    ${state.fixedExpenses.map(item => `
                        <div class="bv7-list-item">
                            <div>
                                <span style="font-weight:600; display:block; font-size:1rem;">${item.name}</span>
                                <span style="font-size:0.75rem; color:var(--text-muted);">每月${item.payDate}号</span>
                            </div>
                            <div class="bv7-flex-row">
                                <span style="font-weight:bold; font-size:1.1rem; margin-right:0.5rem;">${fmtCurrency(item.amount)}</span>
                                <button class="bv7-btn-action del-btn" data-id="${item.id}" title="删除"><i class="fa-solid fa-xmark"></i></button>
                            </div>
                        </div>
                    `).join('')}
                    ${state.fixedExpenses.length === 0 ? '<p style="text-align:center; color:var(--text-muted); padding:1rem;">尚未添加刚性支出</p>' : ''}
                </div>
            `;
            attachListEvents(state, 'fixedExpenses', true, renderBudgetPageV7, saveStore);
            break;
            
        case 4:
            content.innerHTML = `
                <h2 style="font-size:1.5rem; font-weight:bold; margin-bottom:1.5rem;">第四步：弹性支出限制</h2>

                 <div style="background:rgba(0,0,0,0.02); padding:1rem; border-radius:1rem; border:1px solid var(--border-color); margin-bottom:1.5rem; display:flex; align-items:center; gap:0.5rem;">
                    <input type="text" id="wiz-name" placeholder="预算分类 (如: 餐饮)" class="form-control" style="flex:1; background:var(--bg-color); border-radius:0.5rem; font-size:0.95rem;">
                    <input type="number" id="wiz-amt" placeholder="限额" class="form-control" style="width:110px; background:var(--bg-color); border-radius:0.5rem; font-size:0.95rem;">
                    <button class="btn btn-secondary" id="wiz-add" style="border-radius:0.5rem; padding: 0.25rem 1rem;"><i class="fa-solid fa-plus"></i> 追加</button>
                </div>

                <div id="wiz-list" style="display:flex; flex-direction:column; max-height:220px; overflow-y:auto; padding-right:0.5rem;">
                    ${state.flexibleBudgetLimit.map(item => `
                        <div class="bv7-list-item">
                            <span style="font-weight:600; font-size:1rem;">${item.name}</span>
                            <div class="bv7-flex-row">
                                <span style="font-weight:bold; color:var(--primary-color); font-size:1.1rem; margin-right:0.5rem;">${fmtCurrency(item.amount)}</span>
                                <button class="bv7-btn-action del-btn" data-id="${item.id}"><i class="fa-solid fa-xmark"></i></button>
                            </div>
                        </div>
                    `).join('')}
                    ${state.flexibleBudgetLimit.length === 0 ? '<p style="text-align:center; color:var(--text-muted); padding:1rem;">尚未添加弹性支出限制</p>' : ''}
                </div>
            `;
            attachListEvents(state, 'flexibleBudgetLimit', false, renderBudgetPageV7, saveStore);
            break;
            
        case 5:
            content.innerHTML = `
                <h2 style="font-size:1.5rem; font-weight:bold; margin-bottom:1.5rem;">第五步：家庭心愿单池</h2>
                
                 <div style="background:linear-gradient(135deg, rgba(var(--primary-rgb),0.05), transparent); padding:1rem; border-radius:1rem; border:1px solid rgba(var(--primary-rgb),0.1); margin-bottom:1.5rem; display:flex; align-items:center; gap:0.5rem;">
                    <input type="text" id="wiz-name" placeholder="心愿名称" class="form-control" style="flex:1; background:var(--bg-color); border-radius:0.5rem; font-size:0.95rem;">
                    <input type="number" id="wiz-amt" placeholder="金额" class="form-control" style="width:110px; background:var(--bg-color); border-radius:0.5rem; font-size:0.95rem;">
                    <button class="btn btn--primary" id="wiz-add" style="border-radius:0.5rem; padding: 0 1rem; box-shadow:none;"><i class="fa-solid fa-plus"></i></button>
                </div>

                <div id="wiz-list" style="display:flex; flex-direction:column; max-height:180px; overflow-y:auto; padding-right:0.5rem;">
                    ${state.rewards.map(item => `
                        <div class="bv7-list-item">
                            <div>
                                <i class="fa-solid fa-gift"></i> <span style="font-weight:600; font-size:1rem; margin-left:0.25rem;">${item.name}</span>
                                <span style="font-size:0.75rem; color:var(--text-muted); margin-left:0.5rem;">${item.isAchieved ? '(已中奖)' : ''}</span>
                            </div>
                            <div class="bv7-flex-row">
                                <span style="font-weight:bold; font-size:1.1rem; margin-right:0.5rem; color:var(--color-income);">¥${fmtCurrency(item.targetAmount)}</span>
                                <button class="bv7-btn-action del-btn" data-id="${item.id}"><i class="fa-solid fa-xmark"></i></button>
                            </div>
                        </div>
                    `).join('')}
                    ${state.rewards.length === 0 ? '<p style="text-align:center; color:var(--text-muted); padding:1rem;">尚未添加心愿目标</p>' : ''}
                </div>
            `;
            nextBtn.innerHTML = '<i class="fa-solid fa-check"></i> 完成规划';
            attachListEvents(state, 'rewards', false, renderBudgetPageV7, saveStore);
            break;
    }
};

const attachListEvents = (state, listName, hasDate = false, renderBudgetPageV7, saveStore) => {
    const listEl = document.getElementById('wiz-list');
    
    // 删除功能
    listEl.querySelectorAll('.del-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(e.currentTarget.dataset.id);
            state[listName] = state[listName].filter(item => item.id !== id);
             updateWizardView(state, renderBudgetPageV7, saveStore);
        });
    });

    // 添加功能
    const addBtn = document.getElementById('wiz-add');
    if(addBtn) {
        addBtn.addEventListener('click', () => {
            const name = document.getElementById('wiz-name').value.trim();
            const amtStr = document.getElementById('wiz-amt').value;
            const amt = parseFloat(amtStr);
            
            if (!name || isNaN(amt)) {
                showToast('请完整填写名称和金额', 'error');
                return;
            }
            if (amt < 0) {
                showToast('金额不能为负数', 'error');
                return;
            }

            const newItem = { id: Date.now(), name, amount: amt };
            if (listName === 'rewards') {
                newItem.targetAmount = amt;
                delete newItem.amount;
                newItem.isAchieved = false;
                newItem.status = 0;
            } else if (hasDate) {
                const dateVal = parseInt(document.getElementById('wiz-date').value) || 1;
                newItem.payDate = Math.min(Math.max(dateVal, 1), 31);
            }

            if(editModeId) {
                const idx = state[listName].findIndex(x => x.id === editModeId);
                if(idx > -1) state[listName][idx] = { ...state[listName][idx], ...newItem };
                editModeId = null;
            } else {
                state[listName].push(newItem);
            }
            
            saveStore();
            updateWizardView(state, renderBudgetPageV7, saveStore);
        });
    }
};

const bindWizardActions = (state, container, renderBudgetPageV7, saveStore) => {
    container.querySelector('#wiz-next-btn').addEventListener('click', () => {
        // Validation / Auto-save step input logic...
        const nameInput = document.getElementById('wiz-name');
        const amtInput = document.getElementById('wiz-amt');
        if(amtInput) {
            const amt = parseFloat(amtInput.value);
            if(!isNaN(amt) && amt < 0) {
                showToast('金额不能为负数', 'error');
                return;
            }
        }

        if(nameInput && amtInput && nameInput.value.trim() && amtInput.value.trim()) {
            const addBtn = document.getElementById('wiz-add');
            if(addBtn) addBtn.click();
        }

        saveStore();
        
        if (_wizardStep < 5) {
            _wizardStep++;
            editModeId = null;
            updateWizardView(state, renderBudgetPageV7, saveStore);
        } else {
            appState.showBudgetWizard = false;
            showToast('预算规划已保存', 'success');
            renderBudgetPageV7();
        }
    });

    container.querySelector('#wiz-prev-btn').addEventListener('click', () => {
        const amtInput = document.getElementById('wiz-amt');
        if(amtInput) {
            const amt = parseFloat(amtInput.value);
            if(!isNaN(amt) && amt < 0) {
                showToast('金额不能为负数', 'error');
                return;
            }
        }

        if (_wizardStep > 1) {
            _wizardStep--;
            editModeId = null;
            updateWizardView(state, renderBudgetPageV7, saveStore);
        }
    });
};
