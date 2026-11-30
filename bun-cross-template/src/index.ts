// 你的应用入口
// 从这里开始写你的代码

const version = "1.0.0"

// 简单处理命令行参数
function main() {
  // --version 输出版本
  if (process.argv.includes("--version") || process.argv.includes("-v")) {
    console.log(`v${version}`)
    process.exit(0)
  }

  // --help 输出帮助
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    console.log(`
Bun 交叉编译测试应用 v${version}

Usage:
  myapp [options]

Options:
  --version, -v   输出版本信息
  --help, -h      显示帮助信息
  --hello         说你好
`)
    process.exit(0)
  }

  // --hello 示例
  if (process.argv.includes("--hello")) {
    console.log("👋 Hello from Bun cross-compile template!")
    console.log(`   运行平台: ${process.platform}/${process.arch}`)
    process.exit(0)
  }

  // 默认输出
  console.log("🎉 恭喜！你的 Bun 交叉编译 EXE 成功运行！")
  console.log(`   当前平台: ${process.platform}/${process.arch}`)
  console.log()
  console.log("💡 提示：运行 --help 查看更多选项")
}

// 运行主函数
main()
