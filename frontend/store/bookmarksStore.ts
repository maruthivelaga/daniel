import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface BookmarksState {
  bookmarks: Set<string>;
  addBookmark: (problemId: string) => void;
  removeBookmark: (problemId: string) => void;
  isBookmarked: (problemId: string) => boolean;
  toggleBookmark: (problemId: string) => void;
}

export const useBookmarksStore = create<BookmarksState>()(
  persist(
    (set, get) => ({
      bookmarks: new Set<string>(),
      
      addBookmark: (problemId) => 
        set((state) => ({
          bookmarks: new Set(state.bookmarks).add(problemId),
        })),
      
      removeBookmark: (problemId) =>
        set((state) => {
          const newBookmarks = new Set(state.bookmarks);
          newBookmarks.delete(problemId);
          return { bookmarks: newBookmarks };
        }),
      
      isBookmarked: (problemId) => get().bookmarks.has(problemId),
      
      toggleBookmark: (problemId) => {
        const { isBookmarked, addBookmark, removeBookmark } = get();
        if (isBookmarked(problemId)) {
          removeBookmark(problemId);
        } else {
          addBookmark(problemId);
        }
      },
    }),
    {
      name: 'bookmarks-storage',
      // Custom serialization for Set
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name);
          if (!str) return null;
          const { state } = JSON.parse(str);
          return {
            state: {
              ...state,
              bookmarks: new Set(state.bookmarks || []),
            },
          };
        },
        setItem: (name, value) => {
          const { state } = value;
          localStorage.setItem(
            name,
            JSON.stringify({
              state: {
                ...state,
                bookmarks: Array.from(state.bookmarks),
              },
            })
          );
        },
        removeItem: (name) => localStorage.removeItem(name),
      },
    }
  )
);
