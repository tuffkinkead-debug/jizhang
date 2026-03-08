/**
 * 格式化通用工具
 */
export const fmt = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' });

export const fmtCurrency = (v) => fmt.format(v || 0);

export const getCategoryBadgeClass = (cat) => {
    const map = { '收入': 'income', '支出': 'expense', '流转': 'transfer', '借贷': 'loan' };
    return `badge badge--${map[cat] || 'transfer'}`;
};
