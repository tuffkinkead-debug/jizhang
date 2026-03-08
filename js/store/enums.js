import { coreState, DEFAULT_ENUMS } from './state.js';

export const getEnums = () => coreState.data.customEnums;
export const getDefaultEnums = () => DEFAULT_ENUMS;

export const resetEnums = () => {
    coreState.data.customEnums = JSON.parse(JSON.stringify(DEFAULT_ENUMS));
    coreState.save();
};

export const addMember = (name) => {
    name = name.trim();
    if (!name || coreState.data.customEnums.MEMBERS.includes(name)) return false;
    coreState.data.customEnums.MEMBERS.push(name);
    const defaultHues = ['210', '340', '160', '39', '280'];
    coreState.data.customEnums.memberColors[name] = defaultHues[coreState.data.customEnums.MEMBERS.length % defaultHues.length];
    coreState.save();
    return true;
};

export const removeMember = (name) => {
    coreState.data.customEnums.MEMBERS = coreState.data.customEnums.MEMBERS.filter(m => m !== name);
    delete coreState.data.customEnums.memberColors[name];
    
    Object.keys(coreState.data.customEnums.accountOwners).forEach(acc => {
        if (coreState.data.customEnums.accountOwners[acc] === name) {
            coreState.data.customEnums.accountOwners[acc] = '共同';
        }
    });
    coreState.save();
};

export const renameMember = (oldName, newName) => {
    newName = newName.trim();
    if (!newName || oldName === newName || coreState.data.customEnums.MEMBERS.includes(newName)) return false;

    const idx = coreState.data.customEnums.MEMBERS.indexOf(oldName);
    if (idx !== -1) coreState.data.customEnums.MEMBERS[idx] = newName;

    coreState.data.transactions.forEach(tx => {
        if (tx.beneficiary === oldName) tx.beneficiary = newName;
        if (tx.member === oldName) tx.member = newName;       
        if (tx.operator === oldName) tx.operator = newName;     
    });
    
    if (oldName in coreState.data.customEnums.memberColors) {
        coreState.data.customEnums.memberColors[newName] = coreState.data.customEnums.memberColors[oldName];
        delete coreState.data.customEnums.memberColors[oldName];
    }
    
    Object.keys(coreState.data.customEnums.accountOwners).forEach(acc => {
        if (coreState.data.customEnums.accountOwners[acc] === oldName) {
            coreState.data.customEnums.accountOwners[acc] = newName;
        }
    });

    coreState.save();
    return true;
};

export const setMemberColor = (name, hueValue) => {
    if (!coreState.data.customEnums.MEMBERS.includes(name)) return false;
    coreState.data.customEnums.memberColors[name] = hueValue;
    coreState.save();
    return true;
};

export const addAccount = (name) => {
    name = name.trim();
    if (!name || coreState.data.customEnums.ACCOUNTS.includes(name)) return false;
    coreState.data.customEnums.ACCOUNTS.push(name);
    coreState.data.accountBalances[name] = 0;
    coreState.data.customEnums.accountOwners[name] = '共同';
    coreState.save();
    return true;
};

export const removeAccount = (name) => {
    coreState.data.customEnums.ACCOUNTS = coreState.data.customEnums.ACCOUNTS.filter(a => a !== name);
    delete coreState.data.customEnums.accountOwners[name];
    coreState.save();
};

export const renameAccount = (oldName, newName) => {
    newName = newName.trim();
    if (!newName || oldName === newName || coreState.data.customEnums.ACCOUNTS.includes(newName)) return false;

    const idx = coreState.data.customEnums.ACCOUNTS.indexOf(oldName);
    if (idx !== -1) coreState.data.customEnums.ACCOUNTS[idx] = newName;

    if (oldName in coreState.data.accountBalances) {
        coreState.data.accountBalances[newName] = coreState.data.accountBalances[oldName];
        delete coreState.data.accountBalances[oldName];
    } else {
        coreState.data.accountBalances[newName] = 0;
    }

    coreState.data.transactions.forEach(tx => {
        if (tx.account === oldName) tx.account = newName;
        if (tx.transferFrom === oldName) tx.transferFrom = newName;
        if (tx.transferTo === oldName) tx.transferTo = newName;
    });

    if (oldName in coreState.data.customEnums.accountOwners) {
        coreState.data.customEnums.accountOwners[newName] = coreState.data.customEnums.accountOwners[oldName];
        delete coreState.data.customEnums.accountOwners[oldName];
    }

    coreState.save();
    return true;
};

export const setAccountOwner = (accountName, ownerName) => {
    coreState.data.customEnums.accountOwners[accountName] = ownerName;
    coreState.save();
    return true;
};

export const addCreditAccount = (name, limit) => {
    name = name.trim();
    if (!name || coreState.data.customEnums.CREDIT_ACCOUNTS.some(c => c.name === name)) return false;
    coreState.data.customEnums.CREDIT_ACCOUNTS.push({ name, limit: parseFloat(limit) || 0 });
    coreState.data.accountBalances[name] = 0;
    coreState.data.customEnums.accountOwners[name] = '共同';
    coreState.save();
    return true;
};

export const removeCreditAccount = (name) => {
    coreState.data.customEnums.CREDIT_ACCOUNTS = coreState.data.customEnums.CREDIT_ACCOUNTS.filter(c => c.name !== name);
    delete coreState.data.customEnums.accountOwners[name];
    coreState.save();
};

export const renameCreditAccount = (oldName, newName, limit) => {
    newName = newName.trim();
    if (!newName && !limit) return false;

    const acc = coreState.data.customEnums.CREDIT_ACCOUNTS.find(c => c.name === oldName);
    if (!acc) return false;

    if (newName && newName !== oldName && coreState.data.customEnums.CREDIT_ACCOUNTS.some(c => c.name === newName)) return false;

    if (newName && newName !== oldName) {
        acc.name = newName;
        if (oldName in coreState.data.accountBalances) {
            coreState.data.accountBalances[newName] = coreState.data.accountBalances[oldName];
            delete coreState.data.accountBalances[oldName];
        } else {
            coreState.data.accountBalances[newName] = 0;
        }

        coreState.data.transactions.forEach(tx => {
            if (tx.account === oldName) tx.account = newName;
            if (tx.transferFrom === oldName) tx.transferFrom = newName;
            if (tx.transferTo === oldName) tx.transferTo = newName;
        });
    }

    if (limit !== undefined && limit !== null) {
        acc.limit = parseFloat(limit) || 0;
    }

    if (newName && newName !== oldName && oldName in coreState.data.customEnums.accountOwners) {
        coreState.data.customEnums.accountOwners[newName] = coreState.data.customEnums.accountOwners[oldName];
        delete coreState.data.customEnums.accountOwners[oldName];
    }

    coreState.save();
    return true;
};

// 辅助工具：从混合数组（对象或字符串均可）提取名称
const getTypeName = (t) => (typeof t === 'object' ? t.name : t);

export const addType = (category, typeName) => {
    typeName = typeName.trim();
    if (!typeName || !coreState.data.customEnums.TYPES[category]) return false;
    const exists = coreState.data.customEnums.TYPES[category].some(t => getTypeName(t) === typeName);
    if (exists) return false;
    // 新增的统一用字符串存储（支出老数据是对象，但新增统一字符串化）
    coreState.data.customEnums.TYPES[category].push(typeName);
    coreState.save();
    return true;
};

export const removeType = (category, typeName) => {
    if (!coreState.data.customEnums.TYPES[category]) return;
    coreState.data.customEnums.TYPES[category] = coreState.data.customEnums.TYPES[category].filter(t => getTypeName(t) !== typeName);
    coreState.save();
};

export const renameType = (category, oldName, newName) => {
    newName = newName.trim();
    if (!newName || oldName === newName || !coreState.data.customEnums.TYPES[category]) return false;

    const idx = coreState.data.customEnums.TYPES[category].findIndex(t => getTypeName(t) === oldName);
    if (idx !== -1) {
        const entry = coreState.data.customEnums.TYPES[category][idx];
        // 保留对象结构，只改 name
        if (typeof entry === 'object') {
            entry.name = newName;
        } else {
            coreState.data.customEnums.TYPES[category][idx] = newName;
        }
        coreState.data.transactions.forEach(tx => {
            if (tx.category === category && tx.type === oldName) tx.type = newName;
        });
        coreState.save();
        return true;
    }
    return false;
};

export const addFlag = (name) => {
    name = name.trim();
    if (!name || coreState.data.customEnums.FLAGS.includes(name)) return false;
    coreState.data.customEnums.FLAGS.push(name);
    coreState.save();
    return true;
};

export const removeFlag = (name) => {
    coreState.data.customEnums.FLAGS = coreState.data.customEnums.FLAGS.filter(f => f !== name);
    coreState.save();
};

export const renameFlag = (oldName, newName) => {
    newName = newName.trim();
    if (!newName || oldName === newName || coreState.data.customEnums.FLAGS.includes(newName)) return false;

    const idx = coreState.data.customEnums.FLAGS.indexOf(oldName);
    if (idx !== -1) coreState.data.customEnums.FLAGS[idx] = newName;

    coreState.data.transactions.forEach(tx => {
        if (tx.flag === oldName) tx.flag = newName;
    });

    coreState.save();
    return true;
};

export const addTag = (tagName) => {
    const name = (tagName || '').trim();
    if (!name) return false;
    if (!Array.isArray(coreState.data.customEnums.TAGS)) coreState.data.customEnums.TAGS = [];
    if (coreState.data.customEnums.TAGS.includes(name)) return false;
    coreState.data.customEnums.TAGS.push(name);
    coreState.save();
    return true;
};

export const removeTag = (tagName) => {
    if (!Array.isArray(coreState.data.customEnums.TAGS)) return false;
    const idx = coreState.data.customEnums.TAGS.indexOf(tagName);
    if (idx === -1) return false;
    coreState.data.customEnums.TAGS.splice(idx, 1);
    coreState.save();
    return true;
};
