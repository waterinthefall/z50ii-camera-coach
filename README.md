# 📷 尼康 Z50 II 拍景导师 (Z50 II Camera Coach)

专为 **尼康 Z50 II (Nikon Z50 II)** 打造的手机端摄影教学相机 App（PWA 移动应用 + Capacitor 原生封装就绪），全部文件与缓存均存放于 **E 盘 (`E:\Z50II_CameraCoach`)**，不占用 C 盘项目空间。

---

## ✨ 核心功能

1. **手机实拍踩点 → 智能构图与焦段框选**
   - 直接调用手机后置相机拍一张现场环境照（或从相册导入 / 使用内置 6 大实战演练样片）。
   - **纯本地离线像素级视觉分析**（无需联网、无需 API Key）：实时分析画面亮度、曝光值 EV、动态范围、高光过曝比例、色温、天空/绿植/肤色占比、地平线偏斜角度以及视觉主体重心。
   - **Z50 II 真实等效焦段取景框**：手机主摄约等效 24mm，App 会在你的手机照片上直接画出尼康 Z50 II（APS-C 1.5× 画幅）拧到建议焦段（如 35mm 等效 52.5mm）后的黄色裁切构图框 + 三分法 / 引导线 / 中心对称 / 低地平线辅助线 + 建议主体落点。

2. **精准匹配尼康 Z50 II 机身 + 7 支常用 Z 卡口镜头**
   - 内置 `Z DX 16-50mm f/3.5-6.3 VR`（套机饼干头，精确拟合每个焦段的最大光圈变化曲线）、`Z DX 50-250mm VR`、`Z DX 18-140mm VR`、`Z DX 24mm f/1.7`、`Z 40mm f/2`、`Z 50mm f/1.8 S`、`Z DX 12-28mm PZ VR`。
   - 严格遵循 **尼康 Z50 II 硬件特性**：APS-C 1.5× 焦距转换系数、无机身防抖（自动根据所选镜头是否带 VR 计算安全快门）、EXPEED 7 九种主体侦测、机顶专属「优化校准」按键色彩方案推荐。

3. **手把手机身按键与拨盘调参教学**
   - 自绘交互式 **尼康 Z50 II 机顶俯视图 + 机背按键视图**。
   - 推荐的每一项参数（焦距、模式拨盘 A/S/M、前拨盘光圈、后拨盘快门、ISO 键 + 拨盘、+/- 曝光补偿、机背 `i` 键对焦/主体侦测/测光、机顶专属「优化校准」键、DISP 虚拟水平仪与快门释放）都会生成逐步清单，点击步骤自动在相机图上**高亮对应实体按键**！

4. **三大辅助学习模块**
   - **调参实验（曝光三要素模拟器）**：拖动模拟前拨盘光圈、后拨盘快门、ISO 和变焦环，实时看模拟 EVF 曝光标尺、背景虚化、手抖警报和高感噪点。
   - **Z50 II 机身图解手册**：点击相机上任何一颗按钮即可查看详细功能和老手实战技巧，附带直出色彩优化校准速查表。
   - **机位记录本**：一键收藏现场构图与参数配方，离线保存在手机本地。
   - **可选云端多模态 AI 深度点评**：在右上角设置中可按需填入 OpenAI 兼容（如通义千问 VL / 硅基流动 / OpenAI）或 Gemini API Key，对画面里的具体杂物与人物站姿给出深度建议（不填也 100% 离线可用）。

---

## 📱 如何在手机上立即使用（推荐）

1. 确保手机和电脑连接在**同一个 Wi-Fi** 下。
2. 双击打开 `E:\Z50II_CameraCoach\启动手机访问.bat`。
3. 命令行会显示一个 **二维码** 和局域网网址（如 `http://192.168.x.x:8440`）。
4. 用手机微信/相机扫码在浏览器打开：
   - **iPhone (Safari)**：点击底部分享图标 → **添加到主屏幕** → 手机桌面即出现「Z50 II 导师」全屏 App！
   - **安卓 (Chrome / Edge / 系统浏览器)**：点击右上角菜单 → **安装应用 / 添加到主屏幕**。
   - 添加到主屏幕后支持 **离线缓存**，带出门拍照没有信号也能用！

---

## 🛠️ 进阶：打包为原生 Android APK / iOS App（可选）

项目已内置 `app/capacitor.config.ts`。如果你之后安装了 Android Studio 或在 Mac 上使用 Xcode：

```powershell
cd E:\Z50II_CameraCoach\app
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npm run build
npx cap sync android
npx cap open android
```

---

## 📁 目录结构（全部位于 E 盘）

```text
E:\Z50II_CameraCoach\
├── 启动手机访问.bat          # 双击启动局域网服务并显示手机扫码二维码
├── README.md                 # 本使用说明
├── .npm-cache\               # npm 缓存（不占用 C 盘）
├── scripts\
│   └── lan-server.mjs        # HTTP + HTTPS 双协议局域网手机服务 + 终端二维码
└── app\                      # React + TypeScript + Tailwind PWA 源码与构建产物
    ├── capacitor.config.ts   # Capacitor 原生封装配置
    ├── public\               # PWA manifest、离线 Service Worker、App 图标
    └── src\
        ├── data\z50ii.ts     # 尼康 Z50 II 机身规格、按键坐标与 7 支 Z 镜头数据
        ├── engine\           # 像素级 CV 图像分析、参数求解器、AI 识图接口与演练样片
        └── components\       # 相机取景、构图框叠加、Z50 II 机身 SVG 图、曝光实验室
```
