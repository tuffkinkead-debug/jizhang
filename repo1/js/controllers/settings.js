import { showToast, renderDynamicSelects, renderTagsPool } from '../utils/dom.js';
import { renderAssetsPage } from './assets.js';

export const renderSettingsPage = () => {
    if(!window.store) return;
    const enums = window.store.getEnums();
    const memColors = enums.memberColors || {};
    const accOwners = enums.accountOwners || {};
    const ownerOptions = ['共同', ...enums.MEMBERS];

    const renderTags = (containerId, items, type, subCategory = null) => {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = items.map(item => {
            const isObj = typeof item === 'object';
            const name = isObj ? item.name : item;
            const limitTxt = (isObj && item.limit !== undefined) ? ` (额度: ${item.limit})` : '';
            
            let extraUI = '';
            if (type === 'member') {
                const hue = memColors[name] || 210;
                extraUI = `<div class="pill-ctrl" title="色相: ${hue}"><input type="range" min="0" max="360" value="${hue}" onchange="window.store.setMemberColor('${name}', this.value); window.app.renderDynamicSelects();"></div>`;
            } else if (type === 'account' || type === 'credit') {
                const currentOwner = accOwners[name] || '共同';
                const opts = ownerOptions.map(o => `<option value="${o}" ${currentOwner === o ? 'selected' : ''}>${o}</option>`).join('');
                extraUI = `<select onchange="window.store.setAccountOwner('${name}', this.value)">${opts}</select>`;
            }

            const cardStyle = type === 'member' 
                ? `border-bottom: 2px solid hsl(${memColors[name] || 210}, 80%, 50%);` 
                : '';

            return `
            <div class="settings-tag-pill" style="${cardStyle}" title="双击重命名"
                 ondblclick="if(event.target.tagName !== 'INPUT' && event.target.tagName !== 'SELECT') window.app.renameSetting('${type}', '${name}', '${subCategory || ''}')">
                <span class="pill-name">${name}${limitTxt}</span>
                ${extraUI}
                <button type="button" class="btn-del" onclick="event.stopPropagation(); window.app.removeSetting('${type}', '${name}', '${subCategory || ''}')">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>`;
        }).join('');
    };

    renderTags('settings-accounts', enums.ACCOUNTS, 'account');
    renderTags('settings-credit-accounts', enums.CREDIT_ACCOUNTS, 'credit');
    renderTags('settings-members', enums.MEMBERS, 'member');

    const catSelect = document.getElementById('settings-category-select');
    if (catSelect) {
        const currentCat = catSelect.value;
        renderTags('settings-types', enums.TYPES[currentCat] || [], 'type', currentCat);
        catSelect.onchange = () => renderSettingsPage();
    }

    const tagPool = document.getElementById('settings-tags-pool');
    if (tagPool) {
        const tags = enums.TAGS || [];
        tagPool.innerHTML = tags.length === 0
            ? '<span style="color:var(--text-muted);font-size:0.85rem">暂无标签</span>'
            : tags.map(tag => `
            <div class="settings-tag-pill">
                <span class="pill-name">${tag}</span>
                <button type="button" class="btn-del" onclick="window.app.removeSetting('tag', '${tag}', '')">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
        `).join('');
    }
};

export const addSetting = (type) => {
    try {
        let val, success = false;
        if (type === 'account') {
            val = document.getElementById('new-account-input').value;
            success = window.store.addAccount(val);
            if (success) document.getElementById('new-account-input').value = '';
        } else if (type === 'credit') {
            val = document.getElementById('new-credit-input').value;
            let limit = document.getElementById('new-credit-limit-input')?.value || 0;
            success = window.store.addCreditAccount(val, limit);
            if (success) {
                document.getElementById('new-credit-input').value = '';
                if (document.getElementById('new-credit-limit-input')) document.getElementById('new-credit-limit-input').value = '';
            }
        } else if (type === 'member') {
            val = document.getElementById('new-member-input').value;
            success = window.store.addMember(val);
            if (success) document.getElementById('new-member-input').value = '';
        } else if (type === 'type') {
            val = document.getElementById('new-type-input').value;
            const cat = document.getElementById('settings-category-select').value;
            success = window.store.addType(cat, val);
            if (success) document.getElementById('new-type-input').value = '';
        } else if (type === 'tag') {
            val = document.getElementById('new-tag-input').value;
            success = window.store.addTag(val);
            if (success) document.getElementById('new-tag-input').value = '';
        }
        if (!val || !val.trim()) return;
        showToast(success ? '添加成功' : '名称已存在或为空', success ? 'success' : 'error');
        renderSettingsPage();
        renderDynamicSelects();
        renderAssetsPage();
    } catch (e) { console.error(e); }
};

export const renameSetting = (type, oldName, subCategory) => {
    let newName, cleanName, success = false;

    if (type === 'credit') {
        const curAcc = window.store.getEnums().CREDIT_ACCOUNTS.find(c => c.name === oldName) || {};
        newName = prompt(`请输入修改后的信用卡/借贷账户名称：\n原名: ${oldName}`, oldName);
        if (newName === null) return;
        const newLimit = prompt(`请输入修改后的总授信额度（当前额度: ${curAcc.limit || 0}）：`, curAcc.limit || 0);
        if (newLimit === null) return;
        cleanName = newName.trim();
        if (cleanName === '' && !newLimit) return;
        success = window.store.renameCreditAccount(oldName, cleanName, newLimit);
    } else {
        newName = prompt(`请输入修改后的名称（原名: ${oldName}）：\n注意：这将同步更新所有历史账单中涉及此名称的记录。`, oldName);
        if (!newName || newName.trim() === '' || newName === oldName) return;
        cleanName = newName.trim();

        if (type === 'account') {
            success = window.store.renameAccount(oldName, cleanName);
        } else if (type === 'member') {
            success = window.store.renameMember(oldName, cleanName);
        } else if (type === 'type') {
            success = window.store.renameType(subCategory, oldName, cleanName);
        }
    }

    if (success) {
        showToast('修改已保存，历史数据已自动纠正!', 'success');
        renderSettingsPage();
        renderDynamicSelects();
        renderAssetsPage(); 
    } else {
        showToast('修改失败，名称可能已存在或为空', 'error');
    }
};

let _migrationContext = null;

export const openMigrationModal = (type, item, subCategory) => {
    _migrationContext = { type, item, subCategory };
    const oldNameEl = document.getElementById('migration-old-name');
    if (oldNameEl) oldNameEl.textContent = item;

    const enums = window.store.getEnums();
    let options = [];
    if (type === 'account') options = enums.ACCOUNTS;
    else if (type === 'member') options = enums.MEMBERS;
    else if (type === 'type') options = enums.TYPES[subCategory] || [];

    options = options.filter(o => o !== item);

    const select = document.getElementById('migration-new-select');
    const confirmBtn = document.getElementById('btn-confirm-migration');
    if (!select || !confirmBtn) return;

    if (options.length === 0) {
        select.innerHTML = `<option value="">没有可替换选项，请先新建一个再重试</option>`;
        confirmBtn.disabled = true;
    } else {
        select.innerHTML = options.map(o => `<option value="${o}">${o}</option>`).join('');
        confirmBtn.disabled = false;
    }

    const modal = document.getElementById('migration-modal');
    modal.hidden = false;
    void modal.offsetWidth;
    modal.classList.add('active');
};

export const closeMigrationModal = () => {
    const modal = document.getElementById('migration-modal');
    if (!modal) return;
    modal.classList.remove('active');
    setTimeout(() => { modal.hidden = true; _migrationContext = null; }, 250);
};

export const confirmMigration = () => {
    if (!_migrationContext) return;
    const newVal = document.getElementById('migration-new-select').value;
    if (!newVal) return showToast('必须选择一个目标', 'error');

    const { type, item, subCategory } = _migrationContext;
    window.store.migrateTransactions(type, item, newVal, subCategory);

    if (type === 'account') window.store.removeAccount(item);
    if (type === 'member') window.store.removeMember(item);
    if (type === 'type') window.store.removeType(subCategory, item);

    showToast('数据已安全转移并删除!', 'success');
    closeMigrationModal();
    renderSettingsPage();
    renderDynamicSelects();
    renderAssetsPage(); 
};

export const removeSetting = (type, item, subCategory) => {
    if (type === 'tag') {
        if (!confirm(`确定删除标签【${item}】？`)) return;
        window.store.removeTag(item);
        showToast('标签已删除', 'success');
        renderSettingsPage();
        renderTagsPool();
        return;
    }

    const txs = window.store.getTransactions({});
    const hasDependency = txs.some(tx => {
        if (type === 'account') return tx.account === item;
        if (type === 'member') return tx.member === item;
        if (type === 'type') return tx.type === item && (!subCategory || tx.category === subCategory);
        return false;
    });

    if (hasDependency) {
        openMigrationModal(type, item, subCategory);
        return;
    }

    if (!confirm(`确定直接删除 [${item}] 吗？`)) return;
    if (type === 'account') window.store.removeAccount(item);
    if (type === 'member') window.store.removeMember(item);
    if (type === 'type') window.store.removeType(subCategory, item);
    showToast('已直接删除', 'success');
    renderSettingsPage();
    renderDynamicSelects();
    renderAssetsPage(); 
};

export const resetSettings = () => {
    if (!confirm('确定要恢复出厂默认的分类、账户和成员吗？（不影响已有账本数据!）')) return;
    window.store.resetEnums();
    showToast('已恢复默认设置', 'success');
    renderSettingsPage();
    renderDynamicSelects();
    renderAssetsPage(); 
};
