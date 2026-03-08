export interface WishItem {
  id: string;
  name: string;
  cost: number;
  priority?: number;
}

export const INITIAL_WISHES: WishItem[] = [
  { id: '1', name: '家庭旅游', cost: 5000 },
  { id: '2', name: '新款手机', cost: 3000 },
  { id: '3', name: '理财基金', cost: 1000 },
  { id: '4', name: '精装书籍', cost: 200 },
  { id: '5', name: '爱心晚餐', cost: 500 },
  { id: '6', name: '游戏主机', cost: 2500 },
  { id: '7', name: '健身卡', cost: 1500 },
  { id: '8', name: '清空购物车', cost: 2000 },
  { id: '9', name: '大额红包', cost: 888 },
  { id: '10', name: '家务豁免', cost: 0 },
  { id: '11', name: '豪华大餐', cost: 1200 },
  { id: '12', name: '看电影', cost: 100 },
];
