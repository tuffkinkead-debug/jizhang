import React, { useState, useMemo } from 'react';
import LuckyWheel from './LuckyWheel';
import { INITIAL_WISHES, WishItem } from '../types';
import { Wallet, Gift, AlertCircle, Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Dashboard() {
  const [fundPool, setFundPool] = useState<number>(3000);
  const [wishes, setWishes] = useState<WishItem[]>(INITIAL_WISHES);
  const [lastWinner, setLastWinner] = useState<WishItem | null>(null);
  const [newWishName, setNewWishName] = useState('');
  const [newWishCost, setNewWishCost] = useState('');

  // Filter wishes based on fund pool and sort by cost descending (highest value = grand prize)
  const validWishes = useMemo(() => {
    return wishes
      .filter(wish => wish.cost <= fundPool)
      .sort((a, b) => b.cost - a.cost);
  }, [wishes, fundPool]);

  const handleSpinEnd = (winner: WishItem) => {
    setLastWinner(winner);
    // Optional: Deduct from pool? Or just show result?
    // Requirement doesn't specify deduction, just "Lucky Draw".
  };

  const addWish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWishName || !newWishCost) return;
    const cost = parseFloat(newWishCost);
    if (isNaN(cost)) return;

    const newWish: WishItem = {
      id: Date.now().toString(),
      name: newWishName,
      cost: cost
    };
    setWishes([...wishes, newWish]);
    setNewWishName('');
    setNewWishCost('');
  };

  const removeWish = (id: string) => {
    setWishes(wishes.filter(w => w.id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 p-4 md:p-8">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        
        {/* Left Column: Controls & Data */}
        <div className="space-y-6">
          <header className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">家庭心愿单抽奖</h1>
            <p className="text-gray-500">Family Wishlist Lucky Draw</p>
          </header>

          {/* Fund Pool Card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Wallet className="w-5 h-5 text-teal-500" />
                奖励基金池
              </h2>
              <span className="text-2xl font-mono font-bold text-teal-600">
                ¥{fundPool.toLocaleString()}
              </span>
            </div>
            <label className="block text-sm text-gray-500 mb-2">调整基金金额 (Adjust Fund Pool)</label>
            <input
              type="range"
              min="0"
              max="10000"
              step="100"
              value={fundPool}
              onChange={(e) => setFundPool(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-teal-500"
            />
            <div className="mt-2 flex justify-between text-xs text-gray-400">
              <span>¥0</span>
              <span>¥5,000</span>
              <span>¥10,000</span>
            </div>
          </div>

          {/* Wishlist Management */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Gift className="w-5 h-5 text-purple-500" />
              心愿单管理 ({wishes.length})
            </h2>
            
            {/* Add New Wish */}
            <form onSubmit={addWish} className="flex gap-2 mb-6">
              <input
                type="text"
                placeholder="心愿名称 (Wish Name)"
                value={newWishName}
                onChange={(e) => setNewWishName(e.target.value)}
                className="flex-1 px-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
              />
              <input
                type="number"
                placeholder="金额 (Cost)"
                value={newWishCost}
                onChange={(e) => setNewWishCost(e.target.value)}
                className="w-24 px-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all"
              />
              <button 
                type="submit"
                className="p-2 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </form>

            {/* List */}
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {wishes.map(wish => {
                const isValid = wish.cost <= fundPool;
                return (
                  <div 
                    key={wish.id} 
                    className={`
                      flex items-center justify-between p-3 rounded-xl border transition-all
                      ${isValid 
                        ? 'bg-white border-gray-100 hover:border-teal-200 hover:shadow-sm' 
                        : 'bg-gray-50 border-transparent opacity-60'}
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`
                        w-2 h-2 rounded-full 
                        ${isValid ? 'bg-teal-400' : 'bg-red-300'}
                      `} />
                      <span className="font-medium text-gray-700">{wish.name}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-sm text-gray-500">¥{wish.cost}</span>
                      <button 
                        onClick={() => removeWish(wish.id)}
                        className="text-gray-300 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="mt-4 p-3 bg-blue-50 rounded-xl flex items-start gap-3 text-sm text-blue-700">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>
                只有金额小于等于当前基金池 (¥{fundPool}) 的心愿才会出现在抽奖转盘中。
                <br/>
                当前可用心愿: <strong>{validWishes.length}</strong> 个
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: The Wheel */}
        <div className="flex flex-col items-center justify-center min-h-[500px] bg-white rounded-3xl border border-gray-100 shadow-sm p-8 relative overflow-hidden">
          {/* Subtle Background Pattern */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
               style={{ backgroundImage: 'radial-gradient(#2DD4BF 1px, transparent 1px)', backgroundSize: '24px 24px' }} 
          />

          <div className="mb-8 text-center">
            <h3 className="text-xl font-bold text-gray-800">幸运大抽奖</h3>
            <p className="text-sm text-gray-500">Spin to win your wish!</p>
          </div>

          <LuckyWheel 
            items={validWishes} 
            onSpinEnd={handleSpinEnd} 
          />

          {/* Winner Modal / Display */}
          <AnimatePresence>
            {lastWinner && (
              <motion.div 
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-md rounded-3xl"
              >
                <div className="text-center p-8 bg-white rounded-2xl shadow-2xl border border-gray-100 max-w-sm mx-4 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 to-yellow-400" />
                  
                  <div className="mb-4 inline-flex items-center justify-center w-16 h-16 rounded-full bg-yellow-100 text-yellow-600">
                    <Gift className="w-8 h-8" />
                  </div>
                  
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">恭喜中奖!</h2>
                  <p className="text-gray-500 mb-6">You won:</p>
                  
                  <div className="text-3xl font-bold text-emerald-600 mb-2">
                    {lastWinner.name}
                  </div>
                  <div className="text-lg text-gray-400 font-mono mb-8">
                    价值: ¥{lastWinner.cost}
                  </div>
                  
                  <button 
                    onClick={() => setLastWinner(null)}
                    className="w-full py-3 bg-gray-900 text-white rounded-xl font-semibold hover:bg-gray-800 transition-transform active:scale-95"
                  >
                    收下礼物 (Claim)
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
