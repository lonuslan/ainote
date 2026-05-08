import { create } from "zustand";

export interface Collection {
  id: string;
  name: string;
  created_at: string;
}

export interface FileItem {
  id: string;
  collection_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

interface NotebookState {
  collections: Collection[];
  files: FileItem[];
  currentCollection: Collection | null;
  currentFile: FileItem | null;
  fileContent: string;
  unsaved: boolean;
  setCollections: (collections: Collection[]) => void;
  setFiles: (files: FileItem[]) => void;
  setCurrentCollection: (c: Collection | null) => void;
  setCurrentFile: (f: FileItem | null) => void;
  setFileContent: (content: string) => void;
  setUnsaved: (v: boolean) => void;
}

export const useNotebookStore = create<NotebookState>((set) => ({
  collections: [],
  files: [],
  currentCollection: null,
  currentFile: null,
  fileContent: "",
  unsaved: false,
  setCollections: (collections) => set({ collections }),
  setFiles: (files) => set({ files }),
  setCurrentCollection: (c) => set({ currentCollection: c }),
  setCurrentFile: (f) => set({ currentFile: f }),
  setFileContent: (content) => set({ fileContent: content }),
  setUnsaved: (v) => set({ unsaved: v }),
}));
