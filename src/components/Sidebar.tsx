import { useState, useEffect, useCallback } from "react";
import { useNotebookStore, Collection, FileItem } from "../stores/notebookStore";
import { useThemeStore } from "../stores/themeStore";

export default function Sidebar() {
  const {
    collections, setCollections,
    currentCollection, setCurrentCollection,
    files, setFiles,
    currentFile, setCurrentFile, setFileContent, unsaved,
  } = useNotebookStore();
  const theme = useThemeStore((s) => s.theme);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; type: "collection" | "file"; collectionId?: string } | null>(null);

  const isDark = theme === "dark";
  const textGray = isDark ? "text-gray-400" : theme === "light" ? "text-gray-500" : "text-amber-700";
  const activeBg = "bg-blue-600/30 text-blue-300";
  const hoverBg = isDark ? "hover:bg-gray-700/50" : theme === "light" ? "hover:bg-gray-200" : "hover:bg-amber-200";
  const itemText = isDark ? "text-gray-300" : theme === "light" ? "text-gray-700" : "text-amber-800";

  useEffect(() => { loadCollections(); }, []);

  async function loadCollections() {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const list = await invoke<Collection[]>("list_collections");
      setCollections(list);
    } catch {}
  }

  async function loadFiles(collectionId: string) {
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const list = await invoke<FileItem[]>("list_files", { collectionId });
      setFiles(list);
    } catch {}
  }

  async function createCollection() {
    const name = prompt("输入集合名称:");
    if (!name?.trim()) return;
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const c = await invoke<Collection>("create_collection", { name: name.trim() });
      setCollections([c, ...collections]);
    } catch {}
  }

  async function deleteCollection(id: string) {
    if (!confirm("确定删除此集合及其所有文件？")) return;
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("delete_collection", { id });
      setCollections(collections.filter((c) => c.id !== id));
      if (currentCollection?.id === id) {
        setCurrentCollection(null);
        setFiles([]);
      }
    } catch {}
  }

  async function createFile() {
    if (!currentCollection) return;
    const name = prompt("输入文件名称:");
    if (!name?.trim()) return;
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      const f = await invoke<FileItem>("create_file", { collectionId: currentCollection.id, name: name.trim() });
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

  function handleCollectionClick(c: Collection) {
    setCurrentCollection(c);
    loadFiles(c.id);
  }

  const onContextMenu = useCallback((e: React.MouseEvent, type: "collection" | "file", collectionId?: string) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, type, collectionId });
  }, []);

  useEffect(() => {
    const close = () => setContextMenu(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);

  const menuBg = isDark ? "bg-gray-700" : theme === "light" ? "bg-white" : "bg-amber-50";
  const menuBorder = isDark ? "border-gray-600" : theme === "light" ? "border-gray-200" : "border-amber-200";

  return (
    <div className="flex flex-col h-full" onContextMenu={(e) => onContextMenu(e, "collection")}>
      <div className="p-2 flex items-center justify-between border-b border-gray-700/30">
        <span className={`font-semibold text-xs uppercase tracking-wider ${textGray}`}>文档</span>
        <button onClick={createCollection} className={`text-xs ${textGray} hover:text-blue-400`} title="新建集合">+</button>
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {collections.map((c) => (
          <div key={c.id}>
            <div
              onClick={() => handleCollectionClick(c)}
              onContextMenu={(e) => onContextMenu(e, "collection", c.id)}
              className={`flex items-center justify-between px-3 py-1.5 cursor-pointer text-sm ${
                currentCollection?.id === c.id ? activeBg : `${itemText} ${hoverBg}`
              }`}
            >
              <span className="truncate flex items-center gap-1">
                <span className="text-xs">{currentCollection?.id === c.id ? "📂" : "📁"}</span>
                {c.name}
              </span>
              <button
                onClick={(e) => { e.stopPropagation(); deleteCollection(c.id); }}
                className="opacity-0 hover:opacity-100 text-gray-500 hover:text-red-400 text-xs group-hover:opacity-100"
              >✕</button>
            </div>
            {currentCollection?.id === c.id && (
              <div className="ml-2 border-l border-gray-700/30">
                {files.map((f) => (
                  <div
                    key={f.id}
                    onClick={() => openFile(f)}
                    onContextMenu={(e) => onContextMenu(e, "file", f.id)}
                    className={`flex items-center justify-between pl-6 pr-3 py-1 cursor-pointer text-xs ${
                      currentFile?.id === f.id ? activeBg : `${itemText} ${hoverBg}`
                    }`}
                  >
                    <span className="truncate flex items-center gap-1">
                      <span>📄</span>
                      {f.name}
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteFile(f.id); }}
                      className="opacity-0 hover:opacity-100 text-gray-500 hover:text-red-400 text-xs"
                    >✕</button>
                  </div>
                ))}
                <div
                  onClick={createFile}
                  className={`flex items-center gap-1 pl-6 pr-3 py-1 cursor-pointer text-xs ${textGray} ${hoverBg} italic`}
                >
                  + 新建文件
                </div>
              </div>
            )}
          </div>
        ))}
        {collections.length === 0 && (
          <div className={`text-xs ${textGray} text-center py-4`}>右键新建集合</div>
        )}
      </div>

      {contextMenu && (
        <div className="fixed inset-0 z-50" onClick={() => setContextMenu(null)}>
          <div
            className={`absolute ${menuBg} border ${menuBorder} rounded-lg shadow-xl py-1 min-w-[140px]`}
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            {contextMenu.type === "collection" ? (
              <>
                <button
                  onClick={() => { createCollection(); setContextMenu(null); }}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-blue-600 hover:text-white"
                >新建集合</button>
                {contextMenu.collectionId && (
                  <button
                    onClick={() => { deleteCollection(contextMenu.collectionId!); setContextMenu(null); }}
                    className="w-full text-left px-3 py-1.5 text-xs hover:bg-red-600 hover:text-white"
                  >删除集合</button>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={() => { createFile(); setContextMenu(null); }}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-blue-600 hover:text-white"
                >新建文件</button>
                <button
                  onClick={() => { deleteFile(contextMenu.collectionId!); setContextMenu(null); }}
                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-red-600 hover:text-white"
                >删除文件</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
