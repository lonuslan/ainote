import { useState, useEffect, useCallback } from "react";
import { useNotebookStore, FileItem } from "../stores/notebookStore";
import { useThemeStore } from "../stores/themeStore";

export default function FileTree() {
  const {
    currentCollection, files, setFiles,
    currentFile, setCurrentFile, setFileContent, unsaved,
  } = useNotebookStore();
  const theme = useThemeStore((s) => s.theme);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  const isDark = theme === "dark";
  const textGray = isDark ? "text-gray-400" : theme === "light" ? "text-gray-500" : "text-amber-700";
  const activeBg = "bg-blue-600/30 text-blue-300";
  const hoverBg = isDark ? "hover:bg-gray-700/50" : theme === "light" ? "hover:bg-gray-200" : "hover:bg-amber-200";
  const itemText = isDark ? "text-gray-300" : theme === "light" ? "text-gray-700" : "text-amber-800";

  useEffect(() => {
    if (currentCollection) loadFiles();
    else setFiles([]);
  }, [currentCollection?.id]);

  async function loadFiles() {
    if (!currentCollection) return;
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const list = await invoke<FileItem[]>("list_files", {
        collectionId: currentCollection.id,
      });
      setFiles(list);
    } catch {}
  }

  async function createFile() {
    if (!currentCollection) return;
    const name = prompt("输入文件名称:");
    if (!name?.trim()) return;
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const f = await invoke<FileItem>("create_file", {
        collectionId: currentCollection.id,
        name: name.trim(),
      });
      setFiles([...files, f]);
    } catch {}
  }

  async function openFile(f: FileItem) {
    if (unsaved) {
      const state = useNotebookStore.getState();
      if (state.currentFile) {
        try {
          const { invoke } = await import("@tauri-apps/api/core");
          await invoke("save_file", { id: state.currentFile.id, content: state.fileContent });
          state.setUnsaved(false);
        } catch {}
      }
    }
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const content = await invoke<string>("read_file", { id: f.id });
      setCurrentFile(f);
      setFileContent(content);
    } catch {}
  }

  async function deleteFile(id: string) {
    if (!confirm("确定删除此文件？")) return;
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("delete_file", { id });
      setFiles(files.filter((f) => f.id !== id));
      if (currentFile?.id === id) { setCurrentFile(null); setFileContent(""); }
    } catch {}
  }

  const onContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  }, []);

  useEffect(() => {
    const close = () => setContextMenu(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);

  const menuBg = isDark ? "bg-gray-700" : theme === "light" ? "bg-white" : "bg-amber-50";
  const menuBorder = isDark ? "border-gray-600" : theme === "light" ? "border-gray-200" : "border-amber-200";

  if (!currentCollection) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-gray-600 p-4 text-center">
        请先选择一个集合
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" onContextMenu={onContextMenu}>
      <div className="p-2 flex items-center justify-between">
        <span className={`font-semibold text-xs uppercase tracking-wider truncate ${textGray}`}>
          {currentCollection.name}
        </span>
        <button onClick={createFile} className={`text-xs ${textGray} hover:text-blue-400`} title="新建文件">+</button>
      </div>
      <div className="flex-1 overflow-y-auto px-1 space-y-0.5">
        {files.map((f) => (
          <div
            key={f.id}
            onClick={() => openFile(f)}
            className={`group flex items-center justify-between px-2 py-1.5 rounded cursor-pointer text-xs ${
              currentFile?.id === f.id ? activeBg : `${itemText} ${hoverBg}`
            }`}
          >
            <span className="truncate">📄 {f.name}</span>
            <button
              onClick={(e) => { e.stopPropagation(); deleteFile(f.id); }}
              className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 text-xs"
            >✕</button>
          </div>
        ))}
        {files.length === 0 && (
          <div className={`text-xs ${textGray} text-center py-4`}>右键新建文件</div>
        )}
      </div>

      {contextMenu && (
        <div className="fixed inset-0 z-50" onClick={() => setContextMenu(null)}>
          <div
            className={`absolute ${menuBg} border ${menuBorder} rounded-lg shadow-xl py-1 min-w-[140px]`}
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <button
              onClick={() => { createFile(); setContextMenu(null); }}
              className="w-full text-left px-3 py-1.5 text-xs hover:bg-blue-600 hover:text-white"
            >新建文件</button>
          </div>
        </div>
      )}
    </div>
  );
}
