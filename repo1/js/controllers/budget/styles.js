export const injectBudgetStyles = () => {
    if (document.getElementById('bv7-styles')) return;
    const style = document.createElement('style');
    style.id = 'bv7-styles';
    style.textContent = `
        /* 基础通用与交互修复 */
        .bv7-container * { outline: none !important; -webkit-tap-highlight-color: transparent; }
        .bv7-container { font-family: 'Inter', -apple-system, sans-serif; max-width: 1200px; margin: 0 auto; color: var(--text-color); }
        .bv7-dashboard-grid { display: grid; grid-template-columns: 1fr 380px; gap: 1.5rem; align-items: start; margin-top: 1rem; }
        @media(max-width: 900px) { .bv7-dashboard-grid { grid-template-columns: 1fr; } }
        
        /* 卡片基础 */
        .bv7-card { background: var(--bg-color); border-radius: 1.25rem; padding: 1.5rem; border: 1px solid var(--border-color); box-shadow: 0 4px 20px rgba(0,0,0,0.03); transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1); position: relative; z-index:1; }
        .bv7-card:hover { transform: translateY(-4px); box-shadow: 0 8px 30px rgba(0,0,0,0.06); border-color: rgba(var(--primary-rgb), 0.2); z-index:2; }
        
        /* 独立结余卡片 (特殊光影长条) */
        .bv7-surplus-box { background: linear-gradient(135deg, rgba(var(--primary-rgb),0.02) 0%, rgba(var(--primary-rgb),0.08) 100%); border-radius: 1.25rem; padding: 1.5rem; display: flex; justify-content: space-between; align-items: center; border: 1px solid rgba(var(--primary-rgb),0.15); box-shadow: 0 4px 15px rgba(var(--primary-rgb), 0.05); transition: transform 0.2s, box-shadow 0.2s; }
        .bv7-surplus-box:hover { transform: translateY(-3px); box-shadow: 0 8px 25px rgba(var(--primary-rgb), 0.1); border-color: rgba(var(--primary-rgb),0.3); }

        /* 文字排版 */
        .bv7-title { font-size: 1.1rem; font-weight: 700; color: var(--text-color); display: flex; align-items: center; gap: 0.5rem; }
        .bv7-title-sub { font-size: 0.8rem; color: var(--text-muted); margin-top: 0.25rem; margin-bottom: 1rem; }
        .bv7-val-lg { font-size: 2.25rem; font-weight: 900; letter-spacing: -0.02em; line-height: 1; }
        .bv7-val-md { font-size: 1.25rem; font-weight: 800; }
        .bv7-text-muted { color: var(--text-muted); font-size: 0.85rem; }

        /* 评分与进度徽章 */
        .bv7-health-badge { display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(0,0,0,0.02); padding: 0.5rem 1rem; border-radius: 1rem; cursor: pointer; transition: all 0.2s; }
        .bv7-health-badge:hover { background: rgba(0,0,0,0.05); transform: scale(1.05); }
        .bv7-health-score { font-size: 1.5rem; font-weight: 900; line-height: 1; margin-bottom: 0.2rem; }
        .bv7-health-label { font-size: 0.75rem; color: var(--text-muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
        .bv7-progress-bg { width: 100%; height: 8px; background: rgba(0,0,0,0.05); border-radius: 4px; margin-top: 1.25rem; overflow: hidden; }
        html[data-theme="dark"] .bv7-progress-bg { background: rgba(255,255,255,0.05); }
        .bv7-progress-fill { height: 100%; border-radius: 4px; transition: width 0.8s cubic-bezier(0.1, 0.9, 0.2, 1); }

        /* 平衡图表卡片内部 */
        .bv7-balance-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1rem; background: rgba(0,0,0,0.02); border-radius: 1rem; padding: 1.25rem; }
        html[data-theme="dark"] .bv7-balance-grid { background: rgba(255,255,255,0.02); }
        .bv7-balance-item { display: flex; flex-direction: column; }
        .bv7-balance-item:last-child { padding-left: 1rem; border-left: 1px solid var(--border-color); }

        /* 列表项悬停效果 */
        .bv7-list-item-fixed { display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 0.5rem; border-bottom: 1px dashed var(--border-color); transition: all 0.2s ease; border-radius: 0.5rem; }
        .bv7-list-item-fixed:last-child { border-bottom: none; }
        .bv7-list-item-fixed:hover { background: rgba(0,0,0,0.02); transform: translateX(2px); padding-left: 0.75rem; }
        html[data-theme="dark"] .bv7-list-item-fixed:hover { background: rgba(255,255,255,0.02); }

        /* Wishes Tab */
        .bv7-wish-todo { margin-top:1.5rem; padding-top:1.5rem; border-top: 1px solid var(--border-color); }
        .bv7-wish-item { display:flex; align-items:center; justify-content:space-between; padding:1rem; background:var(--bg-color); border-radius:0.75rem; margin-bottom:0.5rem; border: 1px solid var(--border-color); transition: all 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.01); }
        .bv7-wish-item:hover { border-color: var(--primary-color); transform: translateX(4px); }
        .bv7-wish-checkbox { width:1.25rem; height:1.25rem; cursor:pointer; accent-color:var(--primary-color); }
        .bv7-wish-item.done { opacity:0.6; background: rgba(0,0,0,0.02); box-shadow:none; }
        .bv7-wish-item.done:hover { transform:none; border-color: var(--border-color); }
        .bv7-wish-item.done .wish-text { text-decoration:line-through; color: var(--text-muted); }

        /* 头部和按钮强化 */
        .bv7-btn-pill { border-radius: 2rem; padding: 0.6rem 1.25rem; font-weight: bold; display: flex; align-items: center; gap: 0.5rem; cursor: pointer; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); border: none; font-size: 0.95rem; }

        /* Wizard Styles */
        .bv7-wizard-wrapper { max-width: 550px; margin: 2rem auto; position: relative;}
        .bv7-step-dots { display: flex; gap: 0.5rem; margin: 1.5rem 0; }
        .bv7-step-dot { flex: 1; height: 4px; border-radius: 2px; background: rgba(0,0,0,0.08); transition: all 0.3s; }
        html[data-theme="dark"] .bv7-step-dot { background: rgba(255,255,255,0.08); }
        .bv7-step-dot.active { background: var(--primary-color) !important; box-shadow: 0 0 8px rgba(var(--primary-rgb), 0.4); }
        
        .bv7-input-large { width: 100%; font-size: 2.25rem; font-weight: 800; color: var(--color-income); text-align: center; border: none; background: transparent; outline: none; transition: all 0.2s; padding: 0; margin-top: 0.5rem; }
        .bv7-input-large::placeholder { color: rgba(16, 185, 129, 0.3); }
        
        .bv7-list-item { display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-color); border-radius: 1rem; margin-bottom: 0.5rem; border: 1px solid var(--border-color); box-shadow: 0 2px 8px rgba(0,0,0,0.02); transition: all 0.2s; }
        html[data-theme="dark"] .bv7-list-item { background: rgba(255,255,255,0.02); }
        .bv7-list-item:hover { border-color: var(--primary-color); transform: scale(1.01); }
        
        .bv7-flex-row { display: flex; gap: 0.5rem; align-items: center; }
        .bv7-btn-action { width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 1px solid var(--border-color); cursor: pointer; transition: all 0.2s; background: var(--bg-color); color: var(--text-color); font-size: 0.8rem;}
        .bv7-btn-action:hover { background: rgba(0,0,0,0.05); transform: rotate(90deg); }
        .bv7-btn-action.del-btn { color: var(--color-expense); border-color: transparent; background: rgba(244, 63, 94, 0.1); }
        .bv7-btn-action.del-btn:hover { background: rgba(244, 63, 94, 0.2); transform: scale(1.1); }
        
        /* Dashboard 编辑/删除小按钮悬浮 */
        .bv7-item-hover-actions { display: none; gap:0.25rem; }
        .bv7-list-item-fixed:hover .bv7-item-hover-actions { display: flex; }

        /* Roulette Wheel (Redesigned) */
        .bv7-roulette-container { position:relative; width:340px; height:340px; border-radius:50%; background:#ffffff; border: 12px solid #ffffff; box-shadow: 0 0 0 4px #eef2f6, 0 16px 40px rgba(0,0,0,0.12); overflow:hidden; margin-bottom:3rem; }
        html[data-theme="dark"] .bv7-roulette-container { border-color: var(--bg-color); box-shadow: 0 0 0 4px rgba(255,255,255,0.05), 0 10px 30px rgba(0,0,0,0.3); }
        .bv7-roulette-wheel { position:absolute; inset:0; border-radius:50%; width:100%; height:100%; transition: transform 4s cubic-bezier(0.2, 0.8, 0.1, 1); }
        .bv7-roulette-label { position:absolute; left:50%; top:0; transform-origin: 50% 158px; width: 80px; margin-left: -40px; text-align:center; font-weight:700; font-size:0.8rem; z-index:10; padding-top: 20px; display:flex; flex-direction:column; gap:0.25rem; align-items:center; line-height:1.2; }
        .bv7-roulette-icon { font-size: 1.25rem; margin-bottom: 2px; }
        
        .bv7-roulette-pointer-wrap { position:absolute; top:-24px; left:50%; transform:translateX(-50%); z-index:20; filter: drop-shadow(0 6px 8px rgba(0,0,0,0.25)); font-size: 3rem; color: #10b981; }
        .bv7-roulette-center { position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); width:90px; height:90px; background:#ffffff; border:4px solid #f8fafc; border-radius:50%; z-index:15; display:flex; flex-direction:column; align-items:center; justify-content:center; box-shadow: inset 0 2px 4px rgba(0,0,0,0.05), 0 0 0 8px rgba(0,0,0,0.03), 0 6px 15px rgba(0,0,0,0.1); cursor:pointer; transition: transform 0.2s; }
        html[data-theme="dark"] .bv7-roulette-center { background: #1e293b; border-color: #334155; }
        .bv7-roulette-center:hover { transform:translate(-50%, -50%) scale(1.05); }
        .bv7-roulette-center i { font-size:1.4rem; color:#0f172a; margin-bottom:0.1rem; }
        html[data-theme="dark"] .bv7-roulette-center i { color:#f8fafc; }
        .bv7-roulette-text-spin { font-size: 1.1rem; font-weight: 900; letter-spacing: 0.5px; color: #0f172a; font-family: 'Outfit', -apple-system, sans-serif; }
        html[data-theme="dark"] .bv7-roulette-text-spin { color:#f8fafc; }
        .bv7-roulette-text-sub { font-size: 0.65rem; font-weight: 700; color: #64748b; margin-top: -2px; }
    `;
    document.head.appendChild(style);
};
