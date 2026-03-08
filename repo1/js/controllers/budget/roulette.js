import { appState } from '../appState.js';
import { fmtCurrency } from '../../utils/formatters.js';
import { showToast } from '../../utils/dom.js';

export const getRouletteWheelCSS = (sliceCount) => {
    if (!sliceCount) return '';
    const sliceDeg = 360 / sliceCount;
    
    // 偏移轮盘使得第0个索引的切片绝对居中于正上方（0度）
    const offset = -sliceDeg / 2;
    
    const parts = Array.from({length: sliceCount}).map((_, i) => {
        const isGrandPrize = i === 0;
        let color;
        
        if (isGrandPrize) {
            color = '#f59e0b';
        } else {
            const colors = ['#ffffff', 'var(--primary-color)', 'rgba(var(--primary-rgb), 0.1)'];
            color = colors[(i - 1) % 3];
        }
        
        const start = i * sliceDeg;
        const end = (i + 1) * sliceDeg;
        return `${color} ${start}deg ${end}deg`;
    });
    return `conic-gradient(from ${offset}deg, ${parts.join(', ')})`;
};

export const renderRewardRoulette = (container, state, renderBudgetPageV7, getStatusForReward, saveStore) => {
    const allPendingRewards = state.rewards.filter(r => getStatusForReward(r) === 0);
    const affordableRewards = allPendingRewards.filter(r => r.targetAmount <= state.accumulatedRewardFund);
    const hasRewards = affordableRewards.length > 0;
    
    // 完全按照符合条件的奖品数量来生成切片对应，不再填充或补齐虚假数据
    const wheelItems = hasRewards ? [...affordableRewards].sort((a,b) => b.targetAmount - a.targetAmount) : [];
    const sliceCount = wheelItems.length;
    const sliceDeg = sliceCount > 0 ? 360 / sliceCount : 0;
    
    container.innerHTML = `
        <div class="bv7-container fade-in">
            <header style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 2rem; padding-top:1rem;">
                <div>
                    <h1 style="font-size:1.5rem; font-weight:800; margin:0;"><i class="fa-solid fa-gift bv7-text-primary" style="color:var(--primary-color);"></i> 幸运摇奖池</h1>
                </div>
                <button id="btn-back-dashboard" class="btn btn--secondary" style="border-radius:2rem; padding:0.5rem 1rem;"><i class="fa-solid fa-arrow-left"></i> 返回看板</button>
            </header>
            
            <div class="bv7-card" style="display:flex; flex-direction:column; align-items:center; padding: 4rem 2rem; box-shadow: 0 10px 40px rgba(0,0,0,0.04);">
                <p class="bv7-text-muted" style="margin-bottom:0.5rem; font-size:1.1rem; font-weight:600;">当前奖励基金总额</p>
                <div style="font-size:3.5rem; font-weight:900; color:var(--primary-color); margin-bottom: 2rem; letter-spacing:-0.03em;">${fmtCurrency(state.accumulatedRewardFund)}</div>
                
                ${!hasRewards ? `
                    <div style="text-align:center; opacity:0.6; margin-top: 2rem;">
                        <i class="fa-solid fa-box-open" style="font-size:3rem; margin-bottom:1rem;"></i>
                        <p>心愿池空空如也（或者所有心愿都已抽出），去设置里添加吧！</p>
                    </div>
                ` : `
                    <div class="bv7-roulette-container">
                        <div class="bv7-roulette-pointer-wrap">
                            <i class="fa-solid fa-location-dot"></i>
                        </div>
                        <div class="bv7-roulette-wheel" id="roulette-wheel" style="background: ${getRouletteWheelCSS(sliceCount)};">
                            ${wheelItems.map((r, i) => {
                                const rot = i * sliceDeg;
                                const isGrandPrize = i === 0;
                                const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
                                
                                let sliceBg;
                                if (isGrandPrize) sliceBg = '#f59e0b';
                                else {
                                    const colors = ['#ffffff', 'var(--primary-color)', 'rgba(var(--primary-rgb), 0.1)'];
                                    sliceBg = colors[(i - 1) % 3];
                                }
                                
                                const txtColor = (!isDark && (sliceBg === '#ffffff' || sliceBg.includes('rgba'))) ? '#0f172a' : '#ffffff';
                                const iconColor = isGrandPrize ? '#ffffff' : txtColor;
                                
                                let rIcon = 'fa-gift';
                                if (isGrandPrize) rIcon = 'fa-crown';
                                else if (r.name.includes('钱') || r.name.includes('现')) rIcon = 'fa-sack-dollar';
                                else if (r.name.includes('红包')) rIcon = 'fa-envelope-open-text';
                                else if (r.name.includes('金币') || r.name.includes('币')) rIcon = 'fa-coins';
                                else if (r.name.includes('爱') || r.name.includes('心')) rIcon = 'fa-heart';
                                else if (r.name.includes('图') || r.name.includes('数据') || r.name.includes('理财')) rIcon = 'fa-chart-pie';
                                else if (r.name.includes('书') || r.name.includes('学')) rIcon = 'fa-book';
                                else if (r.name.includes('账单')) rIcon = 'fa-file-invoice-dollar';
                                
                                return `<div class="bv7-roulette-label" style="transform: rotate(${rot}deg); color: ${txtColor};">
                                    <i class="fa-solid ${rIcon} bv7-roulette-icon" style="color:${iconColor};"></i>
                                    <div style="font-weight:900; font-size:0.85rem; max-width: 60px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${r.name}</div>
                                    <div style="font-size:0.7rem; font-weight:600; font-family:'Outfit', sans-serif;">${fmtCurrency(r.targetAmount)}</div>
                                </div>`;
                            }).join('')}
                        </div>
                        <div class="bv7-roulette-center" id="btn-spin-center">
                            <i class="fa-solid fa-arrows-spin"></i>
                            <span class="bv7-roulette-text-spin">SPIN</span>
                            <span class="bv7-roulette-text-sub">开始抽奖</span>
                        </div>
                    </div>
                    
                    ${affordableRewards.length > 0 ? `
                        <button id="btn-spin-action" class="btn btn--primary" style="padding:1rem 2.5rem; font-size:1.15rem; border-radius:3rem;"><i class="fa-solid fa-wand-magic-sparkles"></i> 马上抽奖！</button>
                    ` : `
                        <button class="btn btn--secondary" disabled style="padding:1rem 2.5rem; opacity:0.6; cursor:not-allowed; border-radius:2rem;">基金余额不足以抽取目前任何心愿，继续攒钱吧！</button>
                    `}
                `}
            </div>
        </div>
    `;

    document.getElementById('btn-back-dashboard')?.addEventListener('click', () => {
        renderBudgetPageV7();
    });

    const spinBtn = document.getElementById('btn-spin-action');
    const spinCenterBtn = document.getElementById('btn-spin-center');
    
    const executeSpin = () => {
            if (affordableRewards.length === 0) return;

            if (spinBtn) {
                spinBtn.disabled = true;
                spinBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 正在抽取...';
            }
            if (spinCenterBtn) spinCenterBtn.style.pointerEvents = 'none';
            
            const wheel = document.getElementById('roulette-wheel');
            wheel.style.transition = 'transform 4s cubic-bezier(0.1, 0.9, 0.2, 1)';
            
            const winIndex = Math.floor(Math.random() * affordableRewards.length);
            const winPrize = affordableRewards[winIndex];
            
            // 因为现在0区片的中心固定对准了 0度(正上方)，逆向旋转算出偏移所需度数即可
            const realIndex = wheelItems.findIndex(r => r.id === winPrize.id);
            const targetRot = 360 - (realIndex * sliceDeg);
            const spinRot = targetRot + (360 * 6); // 多转6圈
            
            wheel.style.transform = `rotate(${spinRot}deg)`;
            
            setTimeout(() => {
                if (window.confetti) {
                    if (winPrize.targetAmount >= 1000) {
                        const duration = 3000;
                        const end = Date.now() + duration;
                        (function frame() {
                            window.confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#fbbf24', '#fcd34d'] });
                            window.confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#9ca3af', '#f3f4f6'] });
                            if (Date.now() < end) requestAnimationFrame(frame);
                        }());
                    } else if (winPrize.targetAmount >= 300) {
                        window.confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 }, colors: ['#f43f5e', '#3b82f6', '#10b981'] });
                    } else {
                        window.confetti({ particleCount: 80, spread: 70, origin: { y: 0.5 }});
                    }
                }

                showBudgetModal({
                    title: '恭喜中奖！',
                    icon: 'fa-gift',
                    iconColor: '#f59e0b',
                    content: `🎉 命运的齿轮为您停留在：<br><br><div style="font-size:1.5rem; font-weight:bold; text-align:center; color:var(--primary-color); margin:1rem 0;">【${winPrize.name}】</div>本次抽奖已自动扣除奖励基金 <b>¥${winPrize.targetAmount}</b>。<br><br>奖品已移入家庭预算看板的「心愿待办」区，去实现它吧！`,
                    showActions: true,
                    okText: '开心收下',
                    onOk: () => {
                        state.accumulatedRewardFund -= winPrize.targetAmount;
                        const rRef = state.rewards.find(r => r.id === winPrize.id);
                        if(rRef) rRef.status = 1; 
                        saveStore();
                        renderRewardRoulette(container, state, renderBudgetPageV7, getStatusForReward, saveStore); 
                    }
                });
            }, 4100);
    };

    if (spinBtn) spinBtn.addEventListener('click', executeSpin);
    if (spinCenterBtn) spinCenterBtn.addEventListener('click', executeSpin);
};
