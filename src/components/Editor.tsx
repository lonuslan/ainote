import { useEffect, useCallback, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import ImageExtension from "@tiptap/extension-image";
import LinkExtension from "@tiptap/extension-link";
import { useNotebookStore } from "../stores/notebookStore";
import { useThemeStore } from "../stores/themeStore";

export default function Editor() {
  const { currentFile, setFileContent, setUnsaved, unsaved } =
    useNotebookStore();
  const theme = useThemeStore((s) => s.theme);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRemoteChange = useRef(false);
  const [saving, setSaving] = useState(false);

  const editorBg = theme === "dark" ? "bg-gray-900" : theme === "light" ? "bg-white" : "bg-amber-50";
  const editorText = theme === "dark" ? "text-gray-100" : theme === "light" ? "text-gray-900" : "text-amber-950";

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      ImageExtension,
      LinkExtension.configure({
        openOnClick: true,
        HTMLAttributes: { class: "text-blue-400 underline cursor-pointer" },
      }),
    ],
    content: "",
    editorProps: {
      attributes: {
        class: `prose max-w-none p-4 focus:outline-none min-h-full text-sm leading-relaxed ${editorText}`,
      },
    },
    onUpdate: ({ editor }) => {
      if (isRemoteChange.current) return;
      setFileContent(JSON.stringify(editor.getJSON()));
      setUnsaved(true);
    },
  });

  useEffect(() => {
    if (!editor || !currentFile) return;
    const content = useNotebookStore.getState().fileContent;
    if (content) {
      try {
        const json = JSON.parse(content);
        isRemoteChange.current = true;
        editor.commands.setContent(json);
        isRemoteChange.current = false;
      } catch {
        isRemoteChange.current = true;
        editor.commands.setContent(content);
        isRemoteChange.current = false;
      }
    } else {
      isRemoteChange.current = true;
      editor.commands.setContent("");
      isRemoteChange.current = false;
    }
  }, [currentFile?.id]);

  const save = useCallback(async () => {
    const state = useNotebookStore.getState();
    if (!state.currentFile || !state.unsaved) return;
    setSaving(true);
    try {
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("save_file", {
        id: state.currentFile.id,
        content: state.fileContent,
      });
      setUnsaved(false);
    } catch {}
    setSaving(false);
  }, [setUnsaved]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "s") {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [save]);

  useEffect(() => {
    if (!unsaved) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(save, 3000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [unsaved, save]);

  function insertLink() {
    const url = prompt("输入链接地址 (https://...):");
    if (!url) return;
    editor?.chain().focus().setLink({ href: url }).run();
  }

  function insertVideo() {
    const url = prompt("输入视频地址 (YouTube/Bilibili/MP4链接):");
    if (!url) return;

    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
    const blMatch = url.match(/bilibili\.com\/video\/(BV\w+)/);
    let embedHtml = "";

    if (ytMatch) {
      embedHtml = `<div data-video-embed="youtube" style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;max-width:100%"><iframe src="https://www.youtube.com/embed/${ytMatch[1]}" style="position:absolute;top:0;left:0;width:100%;height:100%" frameborder="0" allowfullscreen></iframe></div>`;
    } else if (blMatch) {
      embedHtml = `<div data-video-embed="bilibili" style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;max-width:100%"><iframe src="https://player.bilibili.com/player.html?bvid=${blMatch[1]}" style="position:absolute;top:0;left:0;width:100%;height:100%" frameborder="0" allowfullscreen></iframe></div>`;
    } else if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) {
      embedHtml = `<div data-video-embed="local" style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;max-width:100%"><video controls style="position:absolute;top:0;left:0;width:100%;height:100%"><source src="${url}"></video></div>`;
    } else {
      embedHtml = `<p><a href="${url}" target="_blank">📹 ${url}</a></p>`;
    }

    editor?.chain().focus().insertContent(embedHtml).run();
  }

  function insertImage() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const { invoke } = await import("@tauri-apps/api/core");
        const buf = await file.arrayBuffer();
        const arr = Array.from(new Uint8Array(buf));
        const state = useNotebookStore.getState();
        const imageId = await invoke<string>("upload_image", {
          fileId: state.currentFile!.id,
          name: file.name,
          contentType: file.type,
          data: arr,
        });
        const imageData = await invoke<number[]>("read_image", { id: imageId });
        const blob = new Blob([new Uint8Array(imageData)], { type: file.type });
        const url = URL.createObjectURL(blob);
        editor?.chain().focus().setImage({ src: url }).run();
      } catch (e) {
        console.error("图片上传失败:", e);
      }
    };
    input.click();
  }

  if (!currentFile) {
    return (
      <div className={`h-full flex items-center justify-center text-sm ${theme === "dark" ? "text-gray-600" : "text-gray-400"}`}>
        打开一个文件开始编辑
      </div>
    );
  }

  const headerBg = theme === "dark" ? "bg-gray-800" : theme === "light" ? "bg-white" : "bg-amber-100";
  const headerBorder = theme === "dark" ? "border-gray-700" : theme === "light" ? "border-gray-200" : "border-amber-200";
  const toolbarBg = theme === "dark" ? "bg-gray-800/50" : theme === "light" ? "bg-gray-50" : "bg-amber-100/50";
  const btnHover = theme === "dark" ? "hover:bg-gray-600" : theme === "light" ? "hover:bg-gray-200" : "hover:bg-amber-200";
  const textGray = theme === "dark" ? "text-gray-400" : theme === "light" ? "text-gray-500" : "text-amber-700";

  return (
    <div className="flex flex-col h-full">
      <div className={`h-8 flex items-center justify-between px-3 ${headerBg} border-b ${headerBorder} text-xs shrink-0`}>
        <span className={theme === "dark" ? "text-gray-300" : "text-gray-700"}>{currentFile.name}</span>
        <div className="flex items-center gap-2">
          <span className={unsaved ? "text-yellow-500" : "text-green-600"}>
            {unsaved ? "● 未保存" : "✓ 已保存"}
          </span>
        </div>
      </div>
      <div className={`flex items-center gap-1 px-3 py-1 ${toolbarBg} border-b ${headerBorder}/50 shrink-0`}>
        <ToolbarButton onClick={() => editor?.chain().focus().toggleBold().run()} active={editor?.isActive("bold")} label="B" title="粗体" hover={btnHover} theme={theme} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleItalic().run()} active={editor?.isActive("italic")} label="I" title="斜体" hover={btnHover} theme={theme} />
        <div className={`w-px h-4 ${theme === "dark" ? "bg-gray-600" : "bg-gray-300"} mx-1`} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} active={editor?.isActive("heading", { level: 1 })} label="H1" title="标题1" hover={btnHover} theme={theme} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} active={editor?.isActive("heading", { level: 2 })} label="H2" title="标题2" hover={btnHover} theme={theme} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} active={editor?.isActive("heading", { level: 3 })} label="H3" title="标题3" hover={btnHover} theme={theme} />
        <div className={`w-px h-4 ${theme === "dark" ? "bg-gray-600" : "bg-gray-300"} mx-1`} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleBulletList().run()} active={editor?.isActive("bulletList")} label="•" title="无序列表" hover={btnHover} theme={theme} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleOrderedList().run()} active={editor?.isActive("orderedList")} label="1." title="有序列表" hover={btnHover} theme={theme} />
        <div className={`w-px h-4 ${theme === "dark" ? "bg-gray-600" : "bg-gray-300"} mx-1`} />
        <button onClick={insertLink} className={`px-1.5 py-0.5 text-xs rounded ${textGray} ${btnHover}`} title="插入链接">🔗</button>
        <button onClick={insertImage} className={`px-1.5 py-0.5 text-xs rounded ${textGray} ${btnHover}`} title="插入图片">🖼</button>
        <button onClick={insertVideo} className={`px-1.5 py-0.5 text-xs rounded ${textGray} ${btnHover}`} title="插入视频">🎬</button>
        <div className="flex-1" />
        <button
          onClick={save}
          disabled={!unsaved || saving}
          className={`px-2 py-0.5 text-xs rounded font-medium transition-colors ${
            unsaved
              ? "bg-blue-600 hover:bg-blue-700 text-white"
              : "bg-transparent text-gray-500"
          }`}
        >
          {saving ? "保存中..." : "保存"}
        </button>
      </div>
      <div className={`flex-1 overflow-y-auto ${editorBg}`}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function ToolbarButton({
  onClick,
  active,
  label,
  title,
  hover,
  theme,
}: {
  onClick: () => void;
  active?: boolean;
  label: string;
  title: string;
  hover: string;
  theme: string;
}) {
  const textGray = theme === "dark" ? "text-gray-400" : theme === "light" ? "text-gray-500" : "text-amber-700";
  return (
    <button
      onClick={onClick}
      title={title}
      className={`px-1.5 py-0.5 text-xs rounded font-medium ${
        active ? "bg-blue-600 text-white" : `${textGray} ${hover}`
      }`}
    >
      {label}
    </button>
  );
}
