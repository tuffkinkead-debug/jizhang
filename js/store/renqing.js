import { coreState } from './state.js';

export const addRenqing = (record) => {
    const r = {
        id: `rq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        contactName: (record.contactName || '').trim(),
        eventName: (record.eventName || '').trim(),
        date: record.date || new Date().toISOString().split('T')[0],
        direction: record.direction === '我收到' ? '我收到' : '我送出',
        amount: parseFloat(record.amount) || 0,
        note: record.note || '',
        settled: false,
        createdAt: new Date().toISOString()
    };
    if (!r.contactName || r.amount <= 0) return null;
    coreState.data.renqingRecords.push(r);
    coreState.save();
    return r;
};

export const deleteRenqing = (id) => {
    const idx = coreState.data.renqingRecords.findIndex(r => r.id === id);
    if (idx === -1) return false;
    coreState.data.renqingRecords.splice(idx, 1);
    coreState.save();
    return true;
};

export const updateRenqing = (id, patch) => {
    const rec = coreState.data.renqingRecords.find(r => r.id === id);
    if (!rec) return false;
    Object.assign(rec, patch);
    coreState.save();
    return true;
};

export const getRenqing = (filters = {}) => {
    let list = [...(coreState.data.renqingRecords || [])];
    if (filters.contactName) list = list.filter(r => r.contactName === filters.contactName);
    if (filters.direction) list = list.filter(r => r.direction === filters.direction);
    if (filters.settled !== undefined) list = list.filter(r => r.settled === filters.settled);
    // 按日期降序
    list.sort((a, b) => b.date.localeCompare(a.date));
    return list;
};
