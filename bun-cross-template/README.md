# Bun 交叉编译 Windows EXE 模板

在 **Linux** 上直接交叉编译生成 **Windows .exe** 可执行文件，基于 Bun 实现。

## 📋 前置要求

只需要安装 Bun：

```bash
curl -fsSL https://bun.sh/install | bash
```

## 🚀 快速开始

```bash
# 1. 安装依赖
bun install

# 2. 构建所有平台（包含 Windows exe）
bun run build

# 或者只构建当前平台（开发测试用）
bun run build:single
```

## 📦 输出结果

构建完成后，在 `dist/` 目录下：

```
dist/
├── myapp-windows-arm64/
│   └── bin/
│       └── myapp.exe          ← Windows ARM64 可执行文件
├── myapp-windows-x64/
│   └── bin/
│       └── myapp.exe          ← Windows X64 可执行文件（绝大多数 Windows 用这个）
├── myapp-linux-x64/
│   └── bin/
│       └── myapp              ← Linux 可执行文件
└── ... 其他平台
```

## ⚙️ 自定义配置

编辑 `build.ts` 顶部的 `CONFIG` 对象：

```ts
const CONFIG = {
  // 入口文件，可以多个
  entrypoints: ["./src/index.ts"],
  // 输出的应用名称（Windows 自动加 .exe）
  appName: "myapp",
  // 输出目录
  outDir: "dist",
  // 是否使用 tsconfig
  useTsConfig: true,
  // 排除的原生依赖
  externals: ["node-gyp"],
}
```

## 🎯 支持的平台

| 操作系统     | 架构               | 输出文件               |
| ------------ | ------------------ | ---------------------- |
| Linux        | arm64              | `myapp`                |
| Linux        | x64                | `myapp`                |
| Linux        | x64 (baseline)     | `myapp` (无 AVX2 优化) |
| Linux (musl) | arm64/x64          | `myapp`                |
| macOS        | arm64/x64          | `myapp`                |
| **Windows**  | **arm64**          | **`myapp.exe`**        |
| **Windows**  | **x64**            | **`myapp.exe`** ✅     |
| **Windows**  | **x64 (baseline)** | **`myapp.exe`**        |

## 💡 原理说明

Bun (v1.2+) 原生支持 **交叉编译**，内置了所有平台的工具链：

1. 你在 Linux 上写 TypeScript/JavaScript
2. Bun 直接帮你交叉编译成 Windows 可执行文件
3. 输出是**单个独立 EXE**，包含 Bun 运行时，用户不需要安装 Node.js/Bun
4. 不需要安装 MinGW、Windows SDK 或其他交叉编译工具

**输出大小**：一般在 40-60MB 左右（包含整个 Bun 运行时），压缩后可以更小。

## 📝 使用示例

修改完你的代码后：

```bash
# 全量构建，生成所有平台，包括 Windows exe
bun run build

# 看一下生成的 exe
ls -la dist/myapp-windows-x64/bin/
# 输出: myapp.exe
```

然后就可以把 `.exe` 发给 Windows 用户直接运行了！

## ⚠️ 注意事项

1. **原生模块 (native addons)**：如果你的项目依赖 C/C++ 原生模块，这些模块也需要交叉编译，Bun 不能帮你处理这部分。这种情况下需要把它们放在 `externals` 里。

2. **Node.js API**：绝大多数 Node.js/API Bun 都支持，少数非常小众的 API 可能不支持。

3. \*_体积：如果你需要更小的体积，可以考虑 UPX 压缩：`upx --best dist/_/bin/\*.exe` 可以压缩到 20MB 左右。

## 📄 License

MIT
