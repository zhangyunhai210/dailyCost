import type { CategoryId } from './expense';

export interface Category {
  id: CategoryId;
  name: string;
  icon: string;
  color: string;
  isSystem: boolean;
  sortOrder: number;
  createdAt: number;
}

export const SYSTEM_CATEGORIES: Omit<Category, 'createdAt'>[] = [
  { id: 'cat_entertainment', name: '娱乐', icon: '🎬', color: '#FF6B6B', isSystem: true, sortOrder: 1 },
  { id: 'cat_productivity', name: '生产力', icon: '💼', color: '#4ECDC4', isSystem: true, sortOrder: 2 },
  { id: 'cat_hardware', name: '硬件', icon: '💻', color: '#45B7D1', isSystem: true, sortOrder: 3 },
  { id: 'cat_communication', name: '通讯', icon: '📱', color: '#96CEB4', isSystem: true, sortOrder: 4 },
  { id: 'cat_health', name: '健康', icon: '🏃', color: '#88D8B0', isSystem: true, sortOrder: 5 },
  { id: 'cat_education', name: '教育', icon: '📚', color: '#FFEAA7', isSystem: true, sortOrder: 6 },
  { id: 'cat_finance', name: '金融', icon: '💰', color: '#DDA0DD', isSystem: true, sortOrder: 7 },
  { id: 'cat_other', name: '其他', icon: '📦', color: '#B0C4DE', isSystem: true, sortOrder: 8 },
];
