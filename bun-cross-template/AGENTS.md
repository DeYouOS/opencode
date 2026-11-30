# Bun 交叉编译 Windows EXE 开发规范

## 概述

本项目是 \*\*在 Linux 环境下，使用 Bun 交叉编译生成 Windows `.exe` 可执行文件的模板项目。

## 技术原理

Bun (v1.2+) \*\*原生支持交叉编译，内置了所有目标平台的工具链，不需要额外安装 MinGW、Windows SDK 或其他交叉编译工具。当你指定 `target: bun-win32-x64，Bun 会自动输出正确的 PE 格式 `.exe` 文件。

## 目录结构

```
bun-cross-template/
├── AGENTS.md      # 本文档
├── README.md      # 用户使用说明
├── build.ts       # 构建脚本 - 核心在这里
├── package.json   # npm 配置
├── tsconfig.json  # TypeScript 配置
└── src/
    └── index.ts   # 应用入口
```

## 构建脚本配置

修改 `build.ts` 头部 `CONFIG` 对象：

```typescript
const CONFIG = {
  // 入口文件，支持多个
  entrypoints: ["./src/index.ts"],
  // 输出应用名称（Windows 自动加 .exe）
  appName: "myapp",
  // 输出目录
  outDir: "dist",
  // 是否使用 tsconfig
  useTsConfig: true,
  // 需要排除的原生依赖
  externals: ["node-gyp"],
}
```

## 支持的目标平台

| OS           | 架构      | 输出        | 说明                           |
| ------------ | --------- | ----------- | ------------------------------ |
| linux        | arm64     | `myapp`     | Linux ARM64                    |
| linux        | x64       | `myapp`     | Linux X86_64                   |
| linux        | x64       | `myapp`     | baseline - 无 AVX2，兼容老 CPU |
| linux (musl) | arm64/x64 | `myapp`     | musl libc                      |
| darwin       | arm64/x64 | `myapp`     | macOS                          |
| win32        | arm64/x64 | `myapp.exe` | Windows ✅                     |

## 常用命令

```bash
# 安装依赖
bun install

# 开发运行
bun run dev

# 构建所有平台（包含 Windows exe）
bun run build

# 只构建当前平台（开发测试）
bun run build:single
```

## 代码规范

- 使用 TypeScript
- 遵循 Bun 最佳实践
- 使用 `Bun.build({ compile: true })` 生成单二进制
- 交叉编译目标格式必须是 `bun-${os}-${arch}`
- Windows 目标必须传 `windows: {}` 配置项
- Bun 会自动给 Windows 输出添加 `.exe` 扩展名，不需要手动加

## 重要提示

1. \*\*原生 C/C++ 模块：如果项目依赖原生 node-gyp 模块，需要：
   - 在 `CONFIG.externals` 排除它们
   - 这些模块需要单独交叉编译
   - 纯 JS/TS 依赖没有问题

2. \*\*输出大小：
   - 输出包含完整 Bun 运行时，所以文件大小约 40-120MB
   - 可以用 UPX 压缩到 20-50MB

3. \*\*当前平台测试：`--single` 参数只编译当前平台，更快，适合开发调试

4. \*_依赖安装：使用 `bun install --os="_" --cpu="\*"` 安装所有平台的原生依赖

## 验证输出

构建完成后检查 Windows EXE 格式：

```bash
file dist/myapp-windows-x64/bin/myapp.exe
# 应该输出: PE32+ executable (console) x86-64, for MS Windows
```

## 提交规范

- 不要把 `dist/` 加入 Git
- 模板保持简洁，只保留源码和构建脚本
- 提交信息用中文，说明修改内容

## 故障排查

\*\*Q: 构建失败提示找不到模块？
A: 检查 `entrypoints` 路径是否正确，确保所有源文件存在

\*\*Q: EXE 在 Windows 运行崩溃？
A: 检查是否有原生模块没有被正确排除，原生模块需要单独交叉编译

\*\*Q: 构建很慢？
A: 开发测试用 `--single 只编译当前平台，全量构建本来就要编译多个平台自然慢一些
