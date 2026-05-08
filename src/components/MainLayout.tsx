import { useAuthStore } from "../stores/authStore";
import { useThemeStore, Theme } from "../stores/themeStore";
import { useNavigate } from "react-router-dom";
import CollectionList from "./CollectionList";
import FileTree from "./FileTree";
import Editor from "./Editor";

export default function MainLayout() {
  const { username, logout } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isDark = theme === "dark";
  const headerBg = isDark ? "bg-gray-800" : theme === "light" ? "bg-white" : "bg-amber-100";
  const headerBorder = isDark ? "border-gray-700" : theme === "light" ? "border-gray-200" : "border-amber-200";
  const headerText = isDark ? "text-gray-400" : theme === "light" ? "text-gray-500" : "text-amber-700";

  const themeOptions: { key: Theme; label: string; icon: string }[] = [
    { key: "dark", label: "暗色", icon: "🌙" },
    { key: "light", label: "亮色", icon: "☀" },
    { key: "sepia", label: "护眼", icon: "📖" },
  ];

  return (
    <div className={`h-screen flex flex-col ${isDark ? "bg-gray-900 text-gray-100" : theme === "light" ? "bg-white text-gray-900" : "bg-amber-50 text-amber-950"}`}>
      <header className={`h-10 flex items-center justify-between px-3 ${headerBg} border-b ${headerBorder} shrink-0`}>
        <h1 className="text-sm font-semibold">轻量记事本</h1>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 mr-2">
            {themeOptions.map((t) => (
              <button
                key={t.key}
                onClick={() => setTheme(t.key)}
                title={t.label}
                className={`px-1.5 py-0.5 text-xs rounded transition-colors ${
                  theme === t.key
                    ? (isDark ? "bg-gray-700" : theme === "light" ? "bg-gray-200" : "bg-amber-200")
                    : `${headerText} ${isDark ? "hover:bg-gray-700" : theme === "light" ? "hover:bg-gray-100" : "hover:bg-amber-100"}`
                }`}
              >
                {t.icon}
              </button>
            ))}
          </div>
          <span className={`text-xs ${headerText}`}>{username}</span>
          <button onClick={handleLogout} className={`text-xs ${headerText} hover:text-red-400 transition-colors`}>
            退出
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className={`w-48 ${isDark ? "bg-gray-800/50" : theme === "light" ? "bg-gray-50" : "bg-amber-100/50"} border-r ${headerBorder} flex flex-col shrink-0`}>
          <CollectionList />
        </aside>
        <aside className={`w-44 ${isDark ? "bg-gray-800/30" : theme === "light" ? "bg-gray-50/50" : "bg-amber-100/30"} border-r ${headerBorder} flex flex-col shrink-0`}>
          <FileTree />
        </aside>
        <main className="flex-1 flex flex-col overflow-hidden">
          <Editor />
        </main>
      </div>
    </div>
  );
}
