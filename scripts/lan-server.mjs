import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appDir = path.resolve(__dirname, '../app');
const distDir = path.join(appDir, 'dist');
const requireFromApp = createRequire(path.join(appDir, 'package.json'));

const QRCode = requireFromApp('qrcode');
const selfsigned = requireFromApp('selfsigned');

const HTTP_PORT = Number(process.env.HTTP_PORT || 8440);
const HTTPS_PORT = Number(process.env.HTTPS_PORT || 8443);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function getLanIps() {
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family !== 'IPv4' || net.internal) continue;
      if (net.address.startsWith('169.254.')) continue; // Ignore link-local APIPA

      const isVirtual =
        /vmware|vmnet|vbox|virtual|vethernet|wsl|hyper-v|docker|zerotier|tailscale|radmin|vpn|clash|mihomo|sing-box|tun|tap|wireguard|bluetooth|蓝牙|loopback/i.test(
          name
        );
      const isWifiOrLan = /wi-?fi|wlan|无线|ethernet|以太网/i.test(name);
      const isHomeSubnet =
        net.address.startsWith('192.168.') ||
        net.address.startsWith('10.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(net.address);

      let score = 0;
      if (isWifiOrLan) score += 100;
      if (isHomeSubnet) score += 50;
      if (net.address.startsWith('192.168.1.') || net.address.startsWith('192.168.0.') || net.address.startsWith('192.168.31.')) {
        score += 15;
      }
      if (isVirtual) score -= 200;

      candidates.push({ ip: net.address, name, score, isVirtual });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

function getLanIp() {
  const list = getLanIps();
  return list[0]?.ip || '127.0.0.1';
}

function createStaticHandler() {
  return (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : decodeURIComponent(urlPath));

    if (!filePath.startsWith(distDir)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(distDir, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600' });
    fs.createReadStream(filePath).pipe(res);
  };
}

async function main() {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    console.error('❌ 未找到打包产物 dist/index.html，请先在 app 目录执行 npm run build');
    process.exit(1);
  }

  const allIps = getLanIps();
  const lanIp = allIps[0]?.ip || '127.0.0.1';
  const lanName = allIps[0]?.name || 'Local';
  const handler = createStaticHandler();

  const httpServer = http.createServer(handler);
  await new Promise((resolve) => httpServer.listen(HTTP_PORT, '0.0.0.0', resolve));

  // Generate local self-signed cert for HTTPS (enables live getUserMedia viewfinder on mobile LAN)
  const attrs = [{ name: 'commonName', value: lanIp }];
  const pems = selfsigned.generate(attrs, {
    days: 365,
    keySize: 2048,
    extensions: [
      {
        name: 'subjectAltName',
        altNames: [
          ...allIps.filter((x) => !x.isVirtual).map((x) => ({ type: 7, ip: x.ip })),
          { type: 7, ip: '127.0.0.1' },
          { type: 2, value: 'localhost' },
        ],
      },
    ],
  });

  const httpsServer = https.createServer({ key: pems.private, cert: pems.cert }, handler);
  await new Promise((resolve) => httpsServer.listen(HTTPS_PORT, '0.0.0.0', resolve));

  const httpUrl = `http://${lanIp}:${HTTP_PORT}`;
  const httpsUrl = `https://${lanIp}:${HTTPS_PORT}`;

  console.log('\n==============================================================');
  console.log('   📷  尼康 Z50 II 拍景导师 · 手机相机教学 App 已启动！');
  console.log('==============================================================');
  console.log(`▶ 已自动识别主网卡 [${lanName}]：`);
  console.log(`   ${httpUrl}`);
  console.log(`\n▶ HTTPS 地址（支持手机内嵌实时取景器，首次打开需点“高级 -> 继续前往”）:`);
  console.log(`   ${httpsUrl}`);
  const backups = allIps.slice(1).filter((x) => !x.isVirtual);
  if (backups.length > 0) {
    console.log('\n▶ 其他可用局域网地址:');
    for (const b of backups) {
      console.log(`   http://${b.ip}:${HTTP_PORT}  (${b.name})`);
    }
  }
  console.log(`\n▶ 本机电脑预览地址:`);
  console.log(`   http://127.0.0.1:${HTTP_PORT}`);
  console.log('==============================================================\n');

  const qrText = await QRCode.toString(httpUrl, { type: 'terminal', small: true });
  console.log(qrText);
  console.log('💡 提示：手机与电脑连同一个 Wi-Fi，扫码打开后点「添加到主屏幕」即可像原生 App 一样离线使用！');
  console.log('   按 Ctrl+C 可关闭服务。\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
