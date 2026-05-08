# AiNote

轻量级加密记事本，基于 Tauri v2 构建的 Windows 桌面应用。

## 特性

- **加密存储** — AES-256-GCM 文件级加密，内容在数据库中始终以密文存储，仅在内存中解密
- **强密码认证** — Argon2id 密码哈希，强制要求 8 位以上、大小写字母+数字+特殊字符
- **富文本编辑** — 基于 Tiptap，支持标题、粗体、斜体、列表、链接、图片、视频嵌入
- **主题切换** — 暗色 / 亮色 / 护眼三种风格
- **集合管理** — 树形文档结构，一个集合包含多个文件，右键菜单操作
- **自动保存** — Ctrl+S 手动保存 + 3 秒防抖自动保存
- **轻量** — 安装包 ~10MB，内存占用 ~50MB

## 技术栈

| 层 | 技术 |
|---|---|
| 框架 | Tauri v2 |
| 前端 | React 18 + TypeScript + Vite |
| 后端 | Rust |
| 编辑器 | Tiptap (ProseMirror) |
| 加密 | AES-256-GCM + Argon2id + PBKDF2 |
| 存储 | SQLite (rusqlite) |
| 样式 | TailwindCSS |
| 状态管理 | Zustand |

## 开发环境要求

- Node.js >= 18
- Rust >= 1.70 (MSVC 工具链)
- Visual Studio 2022 Build Tools（含 C++ 工作负载）
- Windows 10/11

## 快速开始

```bash
# 安装依赖
npm install

# 设置 MSVC 环境（Windows）
source setup-msvc.sh

# 开发模式
npm run tauri dev

# 生产构建
npm run tauri build
```

构建产物位于 `src-tauri/target/release/notebook-app.exe`。

## 项目结构

```
notebook-app/
├── src/                      # React 前端
│   ├── components/
│   │   ├── Login.tsx         # 登录/注册页
│   │   ├── MainLayout.tsx    # 主布局（含主题切换）
│   │   ├── Sidebar.tsx       # 文档树侧边栏（集合+文件）
│   │   ├── Editor.tsx        # 富文本编辑器
│   │   └── PasswordStrength.tsx  # 密码强度指示器
│   ├── stores/
│   │   ├── authStore.ts      # 认证状态
│   │   ├── notebookStore.ts  # 文档状态
│   │   └── themeStore.ts     # 主题状态
│   ├── App.tsx
│   └── main.tsx
├── src-tauri/                # Rust 后端
│   ├── src/
│   │   ├── main.rs           # 入口
│   │   ├── lib.rs            # 插件注册与启动
│   │   ├── commands.rs       # Tauri IPC 命令（全部后端接口）
│   │   ├── crypto.rs         # AES-256-GCM 加解密 + Argon2 哈希
│   │   ├── db.rs             # SQLite 数据库初始化
│   │   ├── models.rs         # 数据模型
│   │   └── auth.rs           # 认证工具
│   ├── Cargo.toml
│   └── tauri.conf.json
├── package.json
└── vite.config.ts
```

## 数据存储

数据库文件位于 `%APPDATA%\notebook\data.db`。

所有文件内容和图片以 AES-256-GCM 加密的 Blob 形式存储，加密密钥由用户密码通过 PBKDF2 派生，仅在登录会话期间存在于内存中，关闭程序即销毁。

## 加密方案

```
用户密码 → Argon2id(password, salt) → 存储哈希（用于登录验证）
用户密码 → PBKDF2(password, salt)  → AES-256 密钥（用于内容加解密）
```

- 每个文件使用独立的随机 IV（12 字节）
- 加密算法：AES-256-GCM（认证加密，防篡改）
- 图片同样加密存储为 Blob

## 后端接口

| 命令 | 参数 | 说明 |
|------|------|------|
| `register` | username, password | 注册新用户 |
| `login` | username, password | 登录（派生加密密钥） |
| `logout` | - | 清除会话密钥 |
| `create_collection` | name | 创建集合 |
| `list_collections` | - | 列出所有集合 |
| `delete_collection` | id | 删除集合及其文件 |
| `create_file` | collection_id, name | 创建文件 |
| `list_files` | collection_id | 列出集合下文件 |
| `read_file` | id | 读取并解密文件内容 |
| `save_file` | id, content | 加密并保存文件内容 |
| `delete_file` | id | 删除文件及其图片 |
| `upload_image` | file_id, name, content_type, data | 上传加密图片 |
| `read_image` | id | 读取并解密图片 |

## License

MIT
