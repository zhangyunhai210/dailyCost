import { create } from 'zustand';
import type { Category } from '@/domain/category';
import { loadAllCategories, saveCategory, deleteCategory } from '@/db';

interface CategoryState {
  categories: Category[];
  isLoaded: boolean;
  loadAll: () => Promise<void>;
  addCategory: (cat: Category) => Promise<void>;
  updateCategory: (cat: Category) => Promise<void>;
  removeCategory: (id: string) => Promise<void>;
  getCategoryById: (id: string) => Category | undefined;
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  isLoaded: false,

  loadAll: async () => {
    const cats = await loadAllCategories();
    set({ categories: cats, isLoaded: true });
  },

  addCategory: async (cat) => {
    await saveCategory(cat);
    set({ categories: [...get().categories, cat] });
  },

  updateCategory: async (cat) => {
    await saveCategory(cat);
    set({ categories: get().categories.map(c => c.id === cat.id ? cat : c) });
  },

  removeCategory: async (id) => {
    await deleteCategory(id);
    set({ categories: get().categories.filter(c => c.id !== id) });
  },

  getCategoryById: (id) => get().categories.find(c => c.id === id),
}));
