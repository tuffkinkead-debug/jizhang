import React from 'react';
import { createRoot } from 'react-dom/client';
import { appState } from '../appState.js';
import { fmtCurrency } from '../../utils/formatters.js';
import { showToast } from '../../utils/dom.js';
import LuckyWheel from '../../../src/components/LuckyWheel.tsx';
import { showBudgetModal } from './modal.js';

const RouletteApp = ({ state, renderBudgetPageV7, getStatusForReward, saveStore, container }) => {
    const allPendingRewards = state.rewards.filter(r => getStatusForReward(r) === 0);
    const affordableRewards = allPendingRewards.filter(r => r.targetAmount <= state.accumulatedRewardFund);
    const hasRewards = affordableRewards.length > 0;
    
    const wheelItems = hasRewards ? [...affordableRewards].sort((a,b) => b.targetAmount - a.targetAmount).map(r => ({
        id: r.id,
        name: r.name,
        cost: r.targetAmount
    })) : [];

    const handleSpinEnd = (item) => {
        const winPrize = affordableRewards.find(r => r.id === item.id);
        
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

        if (showBudgetModal) {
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
                    // Re-render the roulette component to reflect the new state
                    renderRewardRoulette(container, state, renderBudgetPageV7, getStatusForReward, saveStore);
                }
            });
        }
    };

    const handleBack = () => {
        renderBudgetPageV7();
    };

    return (
        <div className="bv7-container fade-in" style={{ width: '100%' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingTop: '1rem' }}>
                <div>
                    <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>
                        <i className="fa-solid fa-gift bv7-text-primary" style={{ color: 'var(--primary-color)' }}></i> 幸运摇奖池
                    </h1>
                </div>
                <button 
                    id="btn-back-dashboard" 
                    className="btn btn--secondary" 
                    style={{ borderRadius: '2rem', padding: '0.5rem 1rem' }}
                    onClick={handleBack}
                >
                    <i className="fa-solid fa-arrow-left"></i> 返回看板
                </button>
            </header>
            
            <div className="bv7-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '4rem 2rem', boxShadow: '0 10px 40px rgba(0,0,0,0.04)' }}>
                <p className="bv7-text-muted" style={{ marginBottom: '0.5rem', fontSize: '1.1rem', fontWeight: 600 }}>当前奖励基金总额</p>
                <div style={{ fontSize: '3.5rem', fontWeight: 900, color: 'var(--primary-color)', marginBottom: '2rem', letterSpacing: '-0.03em' }}>
                    {fmtCurrency(state.accumulatedRewardFund)}
                </div>
                
                {!hasRewards ? (
                    <div style={{ textAlign: 'center', opacity: 0.6, marginTop: '2rem' }}>
                        <i className="fa-solid fa-box-open" style={{ fontSize: '3rem', marginBottom: '1rem' }}></i>
                        <p>心愿池空空如也（或者所有心愿都已抽出），去设置里添加吧！</p>
                    </div>
                ) : (
                    <div className="flex justify-center items-center my-8">
                        <LuckyWheel items={wheelItems} onSpinEnd={handleSpinEnd} />
                    </div>
                )}
            </div>
        </div>
    );
};

let root = null;

export const renderRewardRoulette = (container, state, renderBudgetPageV7, getStatusForReward, saveStore) => {
    // Check if the container still has the React app
    const isReactMounted = container.querySelector('.bv7-container') !== null;
    
    if (root && !isReactMounted) {
        try {
            root.unmount();
        } catch (e) {
            console.warn("Failed to unmount previous roulette root", e);
        }
        root = null;
    }

    if (!root) {
        container.innerHTML = '';
        root = createRoot(container);
    }
    
    root.render(
        <RouletteApp 
            state={state} 
            renderBudgetPageV7={renderBudgetPageV7} 
            getStatusForReward={getStatusForReward} 
            saveStore={saveStore} 
            container={container}
        />
    );
};
