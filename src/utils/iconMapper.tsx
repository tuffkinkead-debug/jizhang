import { 
  Banknote, 
  Heart, 
  TrendingUp, 
  BookOpen, 
  Gift, 
  Receipt, 
  Coins, 
  Mail, 
  ShoppingBag,
  Smartphone,
  Plane,
  Car,
  Home
} from 'lucide-react';
import React from 'react';

export const getIconForWish = (name: string, className?: string) => {
  const lowerName = name.toLowerCase();
  const props = { className: className || "w-6 h-6" };

  if (lowerName.includes('钱') || lowerName.includes('money') || lowerName.includes('cash') || lowerName.includes('fund')) return <Banknote {...props} />;
  if (lowerName.includes('红包') || lowerName.includes('envelope')) return <Mail {...props} />;
  if (lowerName.includes('金') || lowerName.includes('coin') || lowerName.includes('gold')) return <Coins {...props} />;
  if (lowerName.includes('爱') || lowerName.includes('love') || lowerName.includes('heart')) return <Heart {...props} />;
  if (lowerName.includes('图') || lowerName.includes('chart') || lowerName.includes('data') || lowerName.includes('stock')) return <TrendingUp {...props} />;
  if (lowerName.includes('书') || lowerName.includes('book') || lowerName.includes('study')) return <BookOpen {...props} />;
  if (lowerName.includes('账') || lowerName.includes('bill') || lowerName.includes('receipt')) return <Receipt {...props} />;
  if (lowerName.includes('买') || lowerName.includes('shop') || lowerName.includes('bag')) return <ShoppingBag {...props} />;
  if (lowerName.includes('手机') || lowerName.includes('phone') || lowerName.includes('pad')) return <Smartphone {...props} />;
  if (lowerName.includes('游') || lowerName.includes('travel') || lowerName.includes('trip')) return <Plane {...props} />;
  if (lowerName.includes('车') || lowerName.includes('car')) return <Car {...props} />;
  if (lowerName.includes('房') || lowerName.includes('house')) return <Home {...props} />;
  
  return <Gift {...props} />;
};
