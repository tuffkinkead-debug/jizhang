export const showToast = (msg, type = 'info') => {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}" aria-hidden="true"></i><span>${msg}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = `toastOut 200ms ease forwards`;
        setTimeout(() => toast.remove(), 200);
    }, 3500);
};

// 挂载到 window，以备那些还没来得及由模块导入的老代码如 excel.js 调用
window.showToast = showToast;

export const showFormError = (msg) => {
    const errorEl = document.getElementById('form-error');
    if (!errorEl) return;
    errorEl.textContent = msg;
    errorEl.hidden = false;
};

export const renderDynamicSelects = () => {
    if (!window.store) return;
    const enums = window.store.getEnums();

    const renderOpts = (id, list, addAll = false) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = (addAll ? '<option value="">全部</option>' : '') +
            list.map(v => `<option value="${v}">${v}</option>`).join('');
    };

    const renderAccountOpts = (id, addAll = false, filterByOwner = null) => {
        const el = document.getElementById(id);
        if (!el) return;
        const ownersMap = enums.accountOwners || {};
        
        let filteredAccs = enums.ACCOUNTS || [];
        let filteredCredits = enums.CREDIT_ACCOUNTS || [];
        
        if (filterByOwner) {
            const isAllow = (name) => !ownersMap[name] || ownersMap[name] === '共同' || ownersMap[name] === filterByOwner;
            filteredAccs = filteredAccs.filter(acc => isAllow(acc));
            filteredCredits = filteredCredits.filter(c => isAllow(c.name));
        }

        let html = addAll ? '<option value="">全部账户</option>' : '';
        if (filteredAccs.length > 0) {
            html += `<optgroup label="储蓄卡账户">` + filteredAccs.map(v => `<option value="${v}">${v}</option>`).join('') + `</optgroup>`;
        }
        if (filteredCredits.length > 0) {
            html += `<optgroup label="信用借贷账户">` + filteredCredits.map(c => `<option value="${c.name}">${c.name}</option>`).join('') + `</optgroup>`;
        }
        el.innerHTML = html;
    };

    const globalOpEl = document.getElementById('global-operator');
    const currOp = globalOpEl ? globalOpEl.value : null;
    if (globalOpEl) {
        globalOpEl.innerHTML = enums.MEMBERS.map(v => `<option value="${v}">${v}</option>`).join('');
        if (currOp && enums.MEMBERS.includes(currOp)) globalOpEl.value = currOp;
    }

    const benEl = document.getElementById('tx-beneficiary');
    if (benEl) {
        const currBen = benEl.value;
        benEl.innerHTML = '<option value="">(家庭共用)</option>' + enums.MEMBERS.map(v => `<option value="${v}">${v}</option>`).join('');
        if (currBen) benEl.value = currBen;
    }

    const currentOperatorName = globalOpEl ? globalOpEl.value : enums.MEMBERS[0];

    renderAccountOpts('tx-account', false, currentOperatorName);
    renderAccountOpts('tx-transfer-from', false, currentOperatorName);
    renderAccountOpts('tx-transfer-to', false, null);

    renderOpts('filter-member', enums.MEMBERS, true);
    renderAccountOpts('filter-account', true, null);

    const loanTargets = new Set();
    window.store.getTransactions({ category: '借贷' }).forEach(tx => {
        if (tx.loanTarget) loanTargets.add(tx.loanTarget);
    });
    const datalist = document.getElementById('loan-target-list');
    if (datalist) {
        datalist.innerHTML = Array.from(loanTargets).map(v => `<option value="${v}">`).join('');
    }

    const hue = enums.memberColors?.[currentOperatorName] || 210;
    document.documentElement.style.setProperty('--primary-h', hue);

    const sideCountEl = document.getElementById('sidebar-member-count');
    if(sideCountEl) sideCountEl.textContent = `家庭成员 ${enums.MEMBERS.length} 人`;

    renderTagsPool();
};

export const renderTagsPool = () => {
    if (!window.store) return;
    const pool = document.getElementById('tx-tags-pool');
    if (!pool) return;
    const enums = window.store.getEnums();
    const tags = enums.TAGS || [];
    const tagsHidden = document.getElementById('tx-tags');
    const currentActive = tagsHidden ? new Set(tagsHidden.value ? tagsHidden.value.split('|') : []) : new Set();

    pool.innerHTML = tags.map(tag => {
        const isActive = currentActive.has(tag);
        return `<button type="button" class="tx-tag-pill ${isActive ? 'active' : ''}" data-tag="${tag}">${tag}</button>`;
    }).join('');

    pool.querySelectorAll('.tx-tag-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.classList.toggle('active');
            if (tagsHidden) {
                const activePills = pool.querySelectorAll('.tx-tag-pill.active');
                tagsHidden.value = Array.from(activePills).map(p => p.dataset.tag).join('|');
            }
        });
    });
};

export const updateTypeOptions = (category) => {
    if (!window.store) return;
    const enums = window.store.getEnums();
    const types = enums.TYPES[category] || [];
    const select = document.getElementById('tx-type');
    if (!select) return;
    // 支出 TYPES 是对象数组 {name, type, isHighRisk}，其它分类是字符串数组
    select.innerHTML = types.map(t => {
        const name = typeof t === 'object' ? t.name : t;
        return `<option value="${name}">${name}</option>`;
    }).join('');
};
