import { execFileSync } from 'node:child_process';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const appDir = path.join(rootDir, 'app');
const requireFromApp = createRequire(path.join(appDir, 'package.json'));
const QRCode = requireFromApp('qrcode');

function runGit(args, inherit = false) {
  return execFileSync('git', args, {
    cwd: rootDir,
    stdio: inherit ? 'inherit' : 'pipe',
    encoding: 'utf8',
  });
}

function getOriginUrl() {
  try {
    return runGit(['remote', 'get-url', 'origin']).trim();
  } catch {
    return '';
  }
}

function parseGithubPagesUrl(remoteUrl) {
  const m = remoteUrl.match(/github\.com[:/]([^/]+)\/([^/.]+)(?:\.git)?$/i);
  if (!m) return null;
  const user = m[1];
  const repo = m[2];
  if (repo.toLowerCase() === `${user.toLowerCase()}.github.io`) {
    return { user, repo, pagesUrl: `https://${user}.github.io/` };
  }
  return { user, repo, pagesUrl: `https://${user}.github.io/${repo}/` };
}

async function main() {
  console.log('\n==============================================================');
  console.log('   🚀  尼康 Z50 II 拍景导师 -> 发布到 GitHub Pages 永久 HTTPS');
  console.log('==============================================================\n');

  let origin = getOriginUrl();
  if (!origin) {
    const rl = readline.createInterface({ input, output });
    console.log('请先在浏览器打开 https://github.com/new 创建一个公开仓库（建议命名为 z50ii-camera-coach，不要勾选 README）。');
    const answer = (
      await rl.question('\n粘贴你的 GitHub 仓库地址（例如 https://github.com/waterinthefall/z50ii-camera-coach.git）:\n> ')
    ).trim();
    rl.close();

    if (!answer) {
      console.log('已取消。');
      process.exit(1);
    }
    origin = answer.endsWith('.git') ? answer : `${answer}.git`;
    runGit(['remote', 'add', 'origin', origin], true);
  } else {
    console.log(`已关联远程仓库：${origin}`);
  }

  console.log('\n[1/2] 正在推送代码与自动部署工作流到 GitHub main 分支...');
  runGit(['push', '-u', 'origin', 'main'], true);

  const info = parseGithubPagesUrl(origin);
  console.log('\n==============================================================');
  console.log('   ✅ 推送成功！GitHub Actions 正在自动打包部署（约 1 分钟完成）');
  console.log('==============================================================');
  if (info) {
    console.log(`\n📌 首次部署请在浏览器打开以下页面启用 GitHub Pages：`);
    console.log(`   https://github.com/${info.user}/${info.repo}/settings/pages`);
    console.log(`   → Source 选择 【GitHub Actions】 即可！`);
    console.log(`\n🌐 你的永久免费 HTTPS 手机网址（约 1 分钟后生效）：`);
    console.log(`   ${info.pagesUrl}\n`);
    const qr = await QRCode.toString(info.pagesUrl, { type: 'terminal', small: true });
    console.log(qr);
    console.log('📱 用 iPhone Safari 扫码打开一次 → 点分享 →「添加到主屏幕」');
    console.log('   之后关掉电脑、关掉反重力、甚至开飞行模式都能永久离线使用！\n');
  }
}

main().catch((err) => {
  console.error('\n❌ 推送失败：', err.message || err);
  console.error('提示：请确认仓库已在 GitHub 上创建，且登录账号有写入权限。');
  process.exit(1);
});
