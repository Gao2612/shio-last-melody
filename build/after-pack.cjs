/*
 * electron-builder afterPack：在打包好的 Electron 可执行文件上关闭用不到的「熔断开关」（Electron Fuses）。
 *
 * 为什么：已签名、玩家信任的游戏程序，不应该能被别的程序借来当 Node.js 运行任意脚本
 * （ELECTRON_RUN_AS_NODE、NODE_OPTIONS、--inspect）。这些开关写死在二进制里，运行时无法再打开。
 *   RunAsNode                         关：不能用 ELECTRON_RUN_AS_NODE=1 把游戏当 node 用
 *   EnableNodeOptionsEnvironmentVariable 关：忽略 NODE_OPTIONS（例如 --require 注入脚本）
 *   EnableNodeCliInspectArguments     关：忽略 --inspect / --inspect-brk（主进程调试器）
 *   GrantFileProtocolExtraPrivileges  关：游戏页面走 app://，不需要 file:// 的额外权限
 *   OnlyLoadAppFromAsar               开：只从 app.asar 启动，不读同目录下的 app/ 文件夹
 * 没有打开 asar 完整性校验（EnableEmbeddedAsarIntegrityValidation）：electron-builder 25 在 Windows 上
 * 还不写入校验值，打开后游戏会无法启动。见 docs/SECURITY.md。
 */
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { flipFuses, FuseVersion, FuseV1Options } = require('@electron/fuses');

/** 打包出的可执行文件。Linux 打包器有 executableName 属性，Windows 打包器没有，要从配置里取（package.json 的 build.executableName） */
function executablePath(ctx){
  const plat = ctx.electronPlatformName, dir = ctx.appOutDir, p = ctx.packager, info = p.appInfo;
  if (plat === 'darwin') return path.join(dir, `${info.productFilename}.app`);
  const name = p.executableName || p.platformSpecificBuildOptions?.executableName || p.config.executableName || info.productFilename;
  return path.join(dir, `${name}${plat === 'win32' ? '.exe' : ''}`);
}

exports.default = async function afterPack(ctx){
  const plat = ctx.electronPlatformName;
  // 自动化测试包（tools/real-screenshots.cjs 用 Playwright 驱动，需要 --inspect 与远程调试端口）：
  //   npx electron-builder --linux dir -c.extraMetadata.shioTestBuild=true
  // 这个标记会写进包内的 package.json，主进程据此放行调试参数。发行版（CI）从不加这个标记。
  if (ctx.packager.config.extraMetadata?.shioTestBuild){ console.log('  • 测试包：保留调试入口（不用于发行）'); return; }
  const exe = executablePath(ctx);
  if (!fs.existsSync(exe)) throw new Error(`afterPack：找不到可执行文件 ${exe}`);
  await flipFuses(exe, {
    version:FuseVersion.V1,
    resetAdHocDarwinSignature:plat === 'darwin',   // 改动二进制后 macOS 的临时签名会失效，需要重签（Apple Silicon 必需）
    [FuseV1Options.RunAsNode]:false,
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable]:false,
    [FuseV1Options.EnableNodeCliInspectArguments]:false,
    [FuseV1Options.GrantFileProtocolExtraPrivileges]:false,
    [FuseV1Options.OnlyLoadAppFromAsar]:true
  });
  console.log(`  • 已关闭 Electron 调试与 Node 入口（fuses）  file=${path.relative(process.cwd(), exe)}`);
};
