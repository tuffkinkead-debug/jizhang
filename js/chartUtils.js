/**
 * FamFinance — 图表管理器
 * 遵循 Anthropic 数据可视化规范：透明背景、渐变填充、自定义 tooltip
 */
const ChartManager = (() => {
    let charts = {};

    // ── 配色方案 ──────────────────────────────────
    const palette = {
        income: 'hsl(158, 64%, 45%)',
        expense: 'hsl(4, 86%, 60%)',
        primary: 'hsl(245, 78%, 65%)',
        members: ['hsl(245,78%,65%)', 'hsl(300,65%,60%)', 'hsl(38,92%,55%)', 'hsl(158,64%,45%)'],
        categories: [
            'hsl(245,78%,65%)', 'hsl(300,65%,60%)', 'hsl(4,86%,60%)',
            'hsl(38,92%,55%)', 'hsl(158,64%,45%)', 'hsl(214,64%,55%)',
            'hsl(27,87%,60%)', 'hsl(337,74%,60%)', 'hsl(180,60%,45%)',
            'hsl(55,85%,50%)', 'hsl(270,60%,65%)', 'hsl(100,55%,50%)',
            'hsl(15,80%,55%)'
        ]
    };

    // 读取 CSS 变量（用于图表颜色同步）
    const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

    const getTextColor = () => cssVar('--text-main') || '#f0f0f0';
    const getMutedColor = () => cssVar('--text-muted') || '#888';
    const getBorderColor = () => cssVar('--border-color') || 'rgba(255,255,255,0.08)';

    // ── 全局 Chart.js 默认配置 ───────────────────
    const applyGlobalDefaults = () => {
        Chart.defaults.font.family = "'Outfit', sans-serif";
        Chart.defaults.font.size = 12;
        Chart.defaults.color = getTextColor();
        Chart.defaults.borderColor = getBorderColor();
        Chart.defaults.plugins.tooltip.cornerRadius = 10;
        Chart.defaults.plugins.tooltip.displayColors = true;
        Chart.defaults.plugins.tooltip.boxPadding = 4;
        // 关闭全局内置图例
        Chart.defaults.plugins.legend.display = false;
    };

    // ── 主题色更新（主题切换时调用） ─────────────
    const updateTheme = () => {
        applyGlobalDefaults();
        const textColor = getTextColor();
        const mutedColor = getMutedColor();
        const gridColor = getBorderColor();

        Object.values(charts).forEach(chart => {
            if (!chart) return;
            try {
                if (chart.options?.plugins?.legend?.labels) {
                    chart.options.plugins.legend.labels.color = textColor;
                }
                ['x', 'y'].forEach(axis => {
                    if (chart.options?.scales?.[axis]) {
                        chart.options.scales[axis].ticks.color = mutedColor;
                        chart.options.scales[axis].grid.color = gridColor;
                    }
                });
                chart.update('none');
            } catch (e) { /* 忽略已销毁的图表 */ }
        });
    };

    // ── 创建/更新图表辅助函数 ────────────────────
    const generateCustomLegend = (chart, id) => {
        const container = document.getElementById(`legend-${id}`);
        if (!container) return;
        container.innerHTML = '';
        if (!chart) return;

        const isPie = chart.config.type === 'pie' || chart.config.type === 'doughnut';
        let items = [];

        if (isPie) {
            items = chart.data.labels.map((label, index) => {
                const hidden = chart.getDataVisibility(index) === false;
                const color = Array.isArray(chart.data.datasets[0].backgroundColor)
                    ? chart.data.datasets[0].backgroundColor[index]
                    : chart.data.datasets[0].backgroundColor;
                return {
                    text: label, color, hidden,
                    onClick: () => {
                        chart.toggleDataVisibility(index);
                        chart.update();
                        generateCustomLegend(chart, id);
                    }
                };
            });
        } else {
            items = chart.data.datasets.map((dataset, index) => {
                const hidden = chart.isDatasetVisible(index) === false;
                const color = Array.isArray(dataset.backgroundColor)
                    ? dataset.backgroundColor[0]
                    : dataset.backgroundColor;
                return {
                    text: dataset.label, color, hidden,
                    onClick: () => {
                        chart.setDatasetVisibility(index, hidden);
                        chart.update();
                        generateCustomLegend(chart, id);
                    }
                };
            });
        }

        items.forEach(item => {
            const el = document.createElement('div');
            el.className = `legend-item ${item.hidden ? 'legend-hidden' : ''}`;
            el.innerHTML = `<span class="legend-color-box" style="background:${item.color}"></span><span>${item.text}</span>`;
            el.onclick = item.onClick;
            container.appendChild(el);
        });
    };

    const clearChartCanvas = (id, message) => {
        const canvas = document.getElementById(id);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = getMutedColor();
        ctx.font = "14px 'Outfit', sans-serif";
        ctx.textAlign = 'center';
        ctx.fillText(message, canvas.width / 2, canvas.height / 2);

        const legend = document.getElementById(`legend-${id}`);
        if (legend) legend.innerHTML = '';
    };

    const createOrUpdate = (id, config) => {
        const canvas = document.getElementById(id);
        if (!canvas) return null;

        if (charts[id]) {
            try { charts[id].destroy(); } catch (e) { }
        }

        charts[id] = new Chart(canvas, config);
        setTimeout(() => generateCustomLegend(charts[id], id), 0);
        return charts[id];
    };

    // ── 仪表盘图表 ────────────────────────────────
    const renderDashboard = (currentMonth) => {
        renderTrendChart(currentMonth);
        renderCategoryPie(currentMonth);
        renderIncomeCategoryPie(currentMonth);
    };

    // 月内日趋势图（柱状）
    const renderTrendChart = (currentMonth) => {
        const [year, month] = currentMonth.split('-').map(Number);
        const daysInMonth = new Date(year, month, 0).getDate();
        const labels = Array.from({ length: daysInMonth }, (_, i) => `${i + 1}`);
        const incomeData = new Array(daysInMonth).fill(0);
        const expenseData = new Array(daysInMonth).fill(0);

        window.store.getTransactions({ month: currentMonth }).forEach(tx => {
            const day = parseInt(tx.date.split('-')[2]) - 1;
            if (day < 0 || day >= daysInMonth) return;
            if (tx.category === '收入') incomeData[day] += tx.amount;
            if (tx.category === '支出') expenseData[day] += tx.amount;
        });

        createOrUpdate('trendChart', {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: '支出',
                        data: expenseData,
                        backgroundColor: 'hsl(4, 86%, 60%, 0.7)',
                        borderRadius: 4,
                        borderSkipped: false,
                        order: 2
                    },
                    {
                        label: '收入',
                        data: incomeData,
                        backgroundColor: 'hsl(158, 64%, 45%, 0.7)',
                        borderRadius: 4,
                        borderSkipped: false,
                        order: 1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { labels: { color: getTextColor(), usePointStyle: true, pointStyleWidth: 6 } },
                    tooltip: {
                        callbacks: {
                            label: ctx => ` ${ctx.dataset.label}: ¥${ctx.parsed.y.toFixed(2)}`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: getMutedColor(), maxTicksLimit: 10 }
                    },
                    y: {
                        grid: { color: getBorderColor(), borderDash: [3, 3] },
                        ticks: {
                            color: getMutedColor(),
                            callback: v => '¥' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v)
                        }
                    }
                }
            }
        });
    };

    // 支出分类饼图（环形）
    const renderCategoryPie = (currentMonth) => {
        const stats = window.store.getCategoryStats(currentMonth);
        const sorted = Object.entries(stats).sort((a, b) => b[1] - a[1]);

        if (sorted.length === 0) {
            clearChartCanvas('categoryChart', '本月暂无支出记录');
            return;
        }

        createOrUpdate('categoryChart', {
            type: 'doughnut',
            data: {
                labels: sorted.map(([k]) => k),
                datasets: [{
                    data: sorted.map(([, v]) => v),
                    backgroundColor: palette.categories.slice(0, sorted.length),
                    borderWidth: 2,
                    borderColor: 'transparent',
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '68%',
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            color: getTextColor(),
                            usePointStyle: true,
                            pointStyle: 'circle',
                            padding: 16,
                            font: { size: 12 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: ctx => ` ${ctx.label}: ¥${ctx.parsed.toFixed(2)}`
                        }
                    }
                }
            }
        });
    };

    // 收入分类饼图（环形）
    const renderIncomeCategoryPie = (currentMonth) => {
        const stats = {};
        window.store.getTransactions({ month: currentMonth, category: '收入' }).forEach(tx => {
            stats[tx.type] = (stats[tx.type] || 0) + tx.amount;
        });
        const sorted = Object.entries(stats).sort((a, b) => b[1] - a[1]);

        if (sorted.length === 0) {
            clearChartCanvas('incomeCategoryChart', '本月暂无收入记录');
            return;
        }

        createOrUpdate('incomeCategoryChart', {
            type: 'doughnut',
            data: {
                labels: sorted.map(([k]) => k),
                datasets: [{
                    data: sorted.map(([, v]) => v),
                    // 给收入图表一个不同的配色，倒序取 palette 便于区分
                    backgroundColor: [...palette.categories].reverse().slice(0, sorted.length),
                    borderWidth: 2,
                    borderColor: 'transparent',
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '68%',
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            color: getTextColor(),
                            usePointStyle: true,
                            pointStyle: 'circle',
                            padding: 16,
                            font: { size: 12 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: ctx => ` ${ctx.label}: ¥${ctx.parsed.toFixed(2)}`
                        }
                    }
                }
            }
        });
    };

    // ── 报表分析页图表 ────────────────────────────
    const renderAnalytics = () => {
        const year = new Date().getFullYear();
        renderYearTrend(year);
        renderMemberChart();
        renderAccountChart();
        renderYearCategoryChart(year);
        renderLoanChart();
    };

    // 年度收支趋势（折线）
    const renderYearTrend = (year) => {
        const trend = window.store.getYearlyTrend(year);
        const labels = trend.map(t => `${parseInt(t.month.split('-')[1])}月`);

        createOrUpdate('yearChart', {
            type: 'line',
            data: {
                labels,
                datasets: [
                    {
                        label: '收入',
                        data: trend.map(t => t.income),
                        borderColor: palette.income,
                        backgroundColor: 'hsl(158, 64%, 45%, 0.08)',
                        fill: true,
                        tension: 0.4,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    },
                    {
                        label: '支出',
                        data: trend.map(t => t.expense),
                        borderColor: palette.expense,
                        backgroundColor: 'hsl(4, 86%, 60%, 0.08)',
                        fill: true,
                        tension: 0.4,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    },
                    {
                        label: '结余',
                        data: trend.map(t => t.net),
                        borderColor: palette.primary,
                        backgroundColor: 'transparent',
                        borderDash: [5, 3],
                        tension: 0.4,
                        pointRadius: 3
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { labels: { color: getTextColor(), usePointStyle: true } }
                },
                scales: {
                    x: { grid: { display: false }, ticks: { color: getMutedColor() } },
                    y: { grid: { color: getBorderColor(), borderDash: [3, 3] }, ticks: { color: getMutedColor(), callback: v => '¥' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v) } }
                }
            }
        });
    };

    // 家庭成员消费对比（当月）
    const renderMemberChart = () => {
        const currentMonth = (() => {
            const now = new Date();
            return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        })();

        const enums = window.store.getEnums();
        const stats = window.store.getMemberStats(currentMonth);

        const chartLabels = [...enums.MEMBERS, '共同'];
        const chartData = chartLabels.map(m => stats[m] || 0);
        // 为“共同”支出的柱子分配特殊的灰蓝色，区分于个人成员
        const chartColors = chartLabels.map(m =>
            m === '共同' ? 'hsl(215, 20%, 55%, 0.8)' : palette.members[enums.MEMBERS.indexOf(m) % palette.members.length]
        );

        createOrUpdate('memberChart', {
            type: 'bar',
            data: {
                labels: chartLabels,
                datasets: [{
                    label: '本月支出',
                    data: chartData,
                    backgroundColor: chartColors,
                    borderRadius: 8,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        grid: { color: getBorderColor(), borderDash: [3, 3] },
                        ticks: { color: getMutedColor(), callback: v => '¥' + v }
                    },
                    y: { grid: { display: false }, ticks: { color: getTextColor() } }
                }
            }
        });
    };

    // 账户余额分布
    const renderAccountChart = () => {
        const balances = window.store.getAccountBalances();
        const enums = window.store.getEnums();
        const labels = enums.ACCOUNTS;
        const data = labels.map(acc => balances[acc] || 0);

        createOrUpdate('accountChart', {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: '当前余额',
                    data,
                    backgroundColor: data.map(v => v >= 0 ? 'hsl(158,64%,45%,0.75)' : 'hsl(4,86%,60%,0.75)'),
                    borderRadius: 6,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: { grid: { display: false }, ticks: { color: getTextColor() } },
                    y: { grid: { color: getBorderColor(), borderDash: [3, 3] }, ticks: { color: getMutedColor(), callback: v => '¥' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v) } }
                }
            }
        });
    };

    // 全年支出分类饼图
    const renderYearCategoryChart = (year) => {
        const allTxs = window.store.getTransactions({ category: '支出' }).filter(tx => tx.date.startsWith(String(year)));
        const stats = {};
        allTxs.forEach(tx => { stats[tx.type] = (stats[tx.type] || 0) + tx.amount; });
        const sorted = Object.entries(stats).sort((a, b) => b[1] - a[1]);

        createOrUpdate('yearCategoryChart', {
            type: 'doughnut',
            data: {
                labels: sorted.map(([k]) => k),
                datasets: [{
                    data: sorted.map(([, v]) => v),
                    backgroundColor: palette.categories.slice(0, sorted.length),
                    borderWidth: 2,
                    borderColor: 'transparent',
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '68%',
                plugins: {
                    legend: {
                        position: 'right',
                        labels: { color: getTextColor(), usePointStyle: true, padding: 14, font: { size: 11 } }
                    }
                }
            }
        });
    };

    // 借贷流向分析（柱状图）
    const renderLoanChart = () => {
        const loanStats = window.store.getLoanStats();
        const targets = Object.keys(loanStats);

        const canvas = document.getElementById('loanChart');
        if (!canvas) return;

        if (targets.length === 0) {
            clearChartCanvas('loanChart', '暂无借贷记录');
            return;
        }

        createOrUpdate('loanChart', {
            type: 'bar',
            data: {
                labels: targets,
                datasets: [
                    {
                        label: '借出/去还款 (对方欠我)',
                        data: targets.map(t => loanStats[t].lent + loanStats[t].borrowed < 0 ? 0 : loanStats[t].lent),
                        backgroundColor: 'hsl(158, 64%, 45%, 0.8)',
                    },
                    {
                        label: '借入/收还款 (我欠对方)',
                        data: targets.map(t => loanStats[t].borrowed),
                        backgroundColor: 'hsl(4, 86%, 60%, 0.8)',
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { stacked: false, grid: { display: false }, ticks: { color: getTextColor() } },
                    y: { stacked: false, grid: { color: getBorderColor(), borderDash: [3, 3] }, ticks: { color: getMutedColor() } }
                },
                plugins: {
                    legend: { labels: { color: getTextColor(), usePointStyle: true } }
                }
            }
        });
    };

    // ── 初始化 ────────────────────────────────────
    applyGlobalDefaults();

    return { renderDashboard, renderAnalytics, updateTheme };
})();

window.chartManager = ChartManager;
