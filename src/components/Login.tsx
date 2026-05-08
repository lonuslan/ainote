import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import PasswordStrength from "./PasswordStrength";
import { invoke } from "@tauri-apps/api/core";

function validatePassword(pw: string): boolean {
  return (
    pw.length >= 8 &&
    /[A-Z]/.test(pw) &&
    /[a-z]/.test(pw) &&
    /\d/.test(pw) &&
    /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pw)
  );
}

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = async () => {
    setError("");
    if (!username.trim() || !password) {
      setError("用户名和密码不能为空");
      return;
    }
    if (!validatePassword(password)) {
      setError("密码不符合强密码要求");
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        await invoke("register", { username: username.trim(), password });
      }
      const result = await invoke<string>("login", {
        username: username.trim(),
        password,
      });
      login(username.trim(), result);
      navigate("/app");
    } catch (e: unknown) {
      setError(typeof e === "string" ? e : (e as Error).message || "操作失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800">
      <div className="w-full max-w-sm p-8 bg-gray-800/50 rounded-xl border border-gray-700 shadow-2xl">
        <h1 className="text-2xl font-bold text-center mb-6 text-white">
          AiNote
        </h1>

        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
          <div>
            <input
              type="text"
              placeholder="用户名"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <input
              type="password"
              placeholder="密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
            />
            <PasswordStrength password={password} />
          </div>

          {error && (
            <div className="text-red-400 text-sm text-center">{error}</div>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
          >
            {loading ? "请稍候..." : (isRegister ? "注册" : "登录")}
          </button>

          <div className="text-center">
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="text-sm text-gray-400 hover:text-gray-300"
            >
              {isRegister ? "已有账号？去登录" : "没有账号？去注册"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
