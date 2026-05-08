import { useState, useEffect, useCallback } from "react";
import { useNotebookStore, Collection } from "../stores/notebookStore";
import { useThemeStore } from "../stores/themeStore";

export default function CollectionList() {
  const { collections, setCollections, setCurrentCollection, currentCollection } =
    useNotebookStore();
  const theme = useThemeStore((s) => s.theme);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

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
      if (currentCollection?.id === id) setCurrentCollection(null);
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

  return (
    <div className="flex flex-col h-full" onContextMenu={onContextMenu}>
      <div className="p-2 flex items-center justify-between">
        <span className={`font-semibold text-xs uppercase tracking-wider ${textGray}`}>集合</span>
        <button onClick={createCollection} className={`text-xs ${textGray} hover:text-blue-400`} title="新建集合">+</button>
      </div>
      <div className="flex-1 overflow-y-auto px-1 space-y-0.5">
        {collections.map((c) => (
          <div
            key={c.id}
            onClick={() => setCurrentCollection(c)}
            className={`group flex items-center justify-between px-2 py-1.5 rounded cursor-pointer text-sm ${
              currentCollection?.id === c.id ? activeBg : `${itemText} ${hoverBg}`
            }`}
          >
            <span className="truncate">📁 {c.name}</span>
            <button
              onClick={(e) => { e.stopPropagation(); deleteCollection(c.id); }}
              className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 text-xs"
            >✕</button>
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
            <button
              onClick={() => { createCollection(); setContextMenu(null); }}
              className="w-full text-left px-3 py-1.5 text-xs hover:bg-blue-600 hover:text-white"
            >新建集合</button>
          </div>
        </div>
      )}
    </div>
  );
}
