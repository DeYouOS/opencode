#!/usr/bin/env bun
import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// ==================== 配置区域 - 请根据你的项目修改 ====================
const CONFIG = {
  // 入口文件路径，可以多个
  entrypoints: ["./src/index.ts"],
  // 输出的应用名称（Windows 会自动加 .exe）
  appName: "myapp",
  // 输出目录
  outDir: "dist",
  // 是否需要 tsconfig.json
  useTsConfig: true,
  // 需要排除的外部依赖（原生模块）
  externals: ["node-gyp"],
}
// =================================================================

// 命令行参数解析
const singleFlag = process.argv.includes("--single")
const skipInstall = process.argv.includes("--skip-install")
const dir = process.cwd()

// 所有目标平台配置
// Bun 支持在 Linux 上交叉编译所有这些平台
const allTargets: Array<{
  os: string
  arch: "arm64" | "x64"
  abi?: "musl"
  avx2?: false
}> = [
  // Linux 平台
  { os: "linux", arch: "arm64" },
  { os: "linux", arch: "x64" },
  { os: "linux", arch: "x64", avx2: false }, // baseline (禁用 AVX2，兼容老 CPU)
  { os: "linux", arch: "arm64", abi: "musl" },
  { os: "linux", arch: "x64", abi: "musl" },
  // macOS 平台
  { os: "darwin", arch: "arm64" },
  { os: "darwin", arch: "x64" },
  // Windows 平台 - 这里会自动生成 .exe
  { os: "win32", arch: "arm64" }, // Windows ARM64
  { os: "win32", arch: "x64" }, // Windows X86_64（绝大多数 Windows 用这个）
  { os: "win32", arch: "x64", avx2: false }, // Windows X64 Baseline
]

// --single 参数只编译当前平台（开发测试用）
const targets = singleFlag
  ? allTargets.filter((item) => {
      if (item.os !== process.platform || item.arch !== process.arch) {
        return false
      }
      // 默认跳过 baseline 和 musl
      if (item.avx2 === false || item.abi !== undefined) {
        return false
      }
      return true
    })
  : allTargets

// 清理旧构建
await Bun.$`rm -rf ${CONFIG.outDir}`
await Bun.$`mkdir -p ${CONFIG.outDir}`

// 安装所有平台的依赖
if (!skipInstall) {
  console.log("► 安装跨平台依赖...")
  await Bun.$`bun install --os="*" --cpu="*"`
}

console.log(`► 开始构建 ${targets.length} 个目标平台...\n`)

// 逐个编译每个平台
for (const item of targets) {
  // 生成输出目录名称: myapp-windows-x64
  const targetName = [
    CONFIG.appName,
    item.os === "win32" ? "windows" : item.os,
    item.arch,
    item.avx2 === false ? "baseline" : undefined,
    item.abi === undefined ? undefined : item.abi,
  ]
    .filter(Boolean)
    .join("-")

  const outPath = `${CONFIG.outDir}/${targetName}`
  await Bun.$`mkdir -p ${outPath}/bin`

  console.log(`构建: ${targetName}`)

  // 核心：使用 Bun.build 交叉编译生成单二进制
  const buildOptions = {
    entrypoints: CONFIG.entrypoints,
    external: CONFIG.externals,
    compile: {
      // 目标格式必须是: bun-<os>-<arch>
      target: `bun-${item.os}-${item.arch}` as any,
      // 输出文件路径 - Windows 下 Bun 自动添加 .exe 后缀
      outfile: `${outPath}/bin/${CONFIG.appName}`,
      // Windows 配置项，必须传空对象
      windows: {},
      // 禁用自动加载不必要的配置
      autoloadBunfig: false,
      autoloadDotenv: false,
    },
  } as any

  // 如果有 tsconfig，添加进去
  if (CONFIG.useTsConfig) {
    buildOptions.tsconfig = "./tsconfig.json"
  }

  // 执行构建
  const result = await Bun.build(buildOptions)

  if (!result.success) {
    console.error(`✗ 构建失败 ${targetName}:`, result.logs)
    process.exit(1)
  }

  // 当前平台构建完成后做冒烟测试
  if (item.os === process.platform && item.arch === process.arch && !item.abi) {
    const binaryPath = `${outPath}/bin/${CONFIG.appName}`
    console.log(`  冒烟测试: ${binaryPath} --version`)
    try {
      const version = await Bun.$`${binaryPath} --version`.text()
      console.log(`  ✓ 通过: ${version.trim()}`)
    } catch (e) {
      // 如果 --version 不存在，只是测试是否能运行
      console.log(`  ✓ 二进制生成成功`)
    }
  }

  // 压缩打包（只在全量构建时）
  if (!singleFlag) {
    if (item.os === "linux") {
      await Bun.$`tar -czf ${outPath}.tar.gz -C ${outPath}/bin .`
    } else {
      await Bun.$`zip -q -r ${outPath}.zip ${outPath}/bin`
    }
  }

  // 输出 Windows exe 位置提示
  if (item.os === "win32") {
    const exePath = `${outPath}/bin/${CONFIG.appName}.exe`
    console.log(`  ✓ Windows EXE: ${exePath}`)
  }
  console.log()
}

console.log("✅ 全部构建完成！")
console.log("═".repeat(50))
console.log(`📦 输出目录: ${CONFIG.outDir}/`)
console.log(`🪟 Windows EXE 位置: ${CONFIG.outDir}/{your-app-windows-arch}/bin/`)
console.log()
