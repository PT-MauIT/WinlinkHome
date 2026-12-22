import { create } from 'zustand'

export type LinkKind = 'workspace' | 'favorite'

interface LinkModalState {
  open: boolean
  editId: string | null
  prefillUrl: string
  kind: LinkKind
  presetGroupIds: string[]
}

interface UIStore {
  screen: 'home' | 'admin'
  linkModal: LinkModalState
  categoryModalOpen: boolean
  newsFormOpen: boolean
  groupsPanelOpen: boolean

  setScreen: (s: 'home' | 'admin') => void

  openAddLink: (kind: LinkKind, prefillUrl?: string, presetGroupIds?: string[]) => void
  openEditLink: (kind: LinkKind, id: string) => void
  closeLinkModal: () => void

  openCategoryModal: () => void
  closeCategoryModal: () => void

  openNewsForm: () => void
  closeNewsForm: () => void

  openGroupsPanel: () => void
  closeGroupsPanel: () => void
}

export const useUI = create<UIStore>((set) => ({
  screen: 'home',
  linkModal: { open: false, editId: null, prefillUrl: '', kind: 'favorite', presetGroupIds: [] },
  categoryModalOpen: false,
  newsFormOpen: false,
  groupsPanelOpen: false,

  setScreen: (s) => set({ screen: s }),

  openAddLink: (kind, prefillUrl = '', presetGroupIds = []) =>
    set({ linkModal: { open: true, editId: null, prefillUrl, kind, presetGroupIds } }),
  openEditLink: (kind, id) =>
    set({ linkModal: { open: true, editId: id, prefillUrl: '', kind, presetGroupIds: [] } }),
  closeLinkModal: () =>
    set({ linkModal: { open: false, editId: null, prefillUrl: '', kind: 'favorite', presetGroupIds: [] } }),

  openCategoryModal: () => set({ categoryModalOpen: true }),
  closeCategoryModal: () => set({ categoryModalOpen: false }),

  openNewsForm: () => set({ newsFormOpen: true }),
  closeNewsForm: () => set({ newsFormOpen: false }),

  openGroupsPanel: () => set({ groupsPanelOpen: true }),
  closeGroupsPanel: () => set({ groupsPanelOpen: false }),
}))
