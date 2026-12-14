import type { CameraControlSpec, ControlId, NikonLens, SceneCategory, ShootingIntent } from '../types/camera';

export const NIKON_Z50_II_SPECS = {
  model: 'Nikon Z50 II',
  modelZh: '尼康 Z50 II',
  sensorFormat: 'APS-C (DX)',
  cropFactor: 1.5,
  megapixels: 20.9,
  processor: 'EXPEED 7',
  nativeIsoMin: 100,
  nativeIsoMax: 51200,
  comfortableIsoMax: 6400,
  maxShutterSpeed: 1 / 4000,
  minShutterSpeed: 30,
  hasIBIS: false,
  subjectDetections: ['人物（眼部/面部）', '动物（猫/狗）', '鸟类', '交通工具（汽车/摩托/单车/火车）', '飞机', '自动'],
  highlights: [
    'EXPEED 7 旗舰同款对焦芯片，9种主体自动侦测',
    '机身顶部新增【专属优化校准按键】，一键切换尼康色彩方案',
    'APS-C 画幅 1.5× 焦距转换系数（例：35mm 镜头等效全幅 52.5mm）',
    '无机身防抖，需配合 VR 镜头防抖或遵守安全快门公式',
  ],
};

export const USER_PRIMARY_LENS: NikonLens = {
  id: 'z-dx-18-140',
  name: 'NIKKOR Z DX 18-140mm f/3.5-6.3 VR',
  shortName: '18-140mm VR',
  minFocalMm: 18,
  maxFocalMm: 140,
  minAperture: 22,
  apertureCurve: [
    { focalMm: 18, maxAperture: 3.5 },
    { focalMm: 24, maxAperture: 4.0 },
    { focalMm: 28, maxAperture: 4.5 },
    { focalMm: 35, maxAperture: 5.0 },
    { focalMm: 50, maxAperture: 5.6 },
    { focalMm: 70, maxAperture: 6.3 },
    { focalMm: 100, maxAperture: 6.3 },
    { focalMm: 140, maxAperture: 6.3 },
  ],
  hasVR: true,
  vrStops: 5.0,
  isPrime: false,
  weightGrams: 315,
  tagZh: '你的专属主力天涯镜',
  bestForZh: '等效 27-210mm 一镜全能，带 5 档光学 VR 防抖，广角大光圈 f/3.5 + 长焦 1:3 近摄虚化',
};

export const NIKON_Z_LENSES: NikonLens[] = [USER_PRIMARY_LENS];

/** Interpolate the true maximum aperture of a Nikon lens at a given focal length */
export function getLensMaxApertureAtFocal(lens: NikonLens, focalMm: number): number {
  const clamped = Math.max(lens.minFocalMm, Math.min(lens.maxFocalMm, focalMm));
  const curve = lens.apertureCurve;
  if (curve.length === 1) return curve[0].maxAperture;

  for (let i = 0; i < curve.length - 1; i++) {
    const a = curve[i];
    const b = curve[i + 1];
    if (clamped >= a.focalMm && clamped <= b.focalMm) {
      const t = (clamped - a.focalMm) / Math.max(1, b.focalMm - a.focalMm);
      const raw = a.maxAperture + t * (b.maxAperture - a.maxAperture);
      return Math.round(raw * 10) / 10;
    }
  }
  return curve[curve.length - 1].maxAperture;
}

export const Z50II_CONTROLS: Record<ControlId, CameraControlSpec> = {
  mode_dial: {
    id: 'mode_dial',
    view: 'top',
    nameZh: '模式拨盘 (Mode Dial)',
    labelShort: '模式拨盘',
    locationZh: '机顶右侧（取景器右边）',
    summaryZh: '切换 AUTO、P、S（快门优先）、A（光圈优先）、M（手动）及 U1-U3 自定义档位。',
    proTipZh: '新手日常 80% 场景推荐用 A 档（你定光圈控虚化，相机算快门）；拍运动切 S 档；夜景/星空切 M 档。',
    x: 274,
    y: 88,
    highlightRadius: 30,
  },
  photo_video_switch: {
    id: 'photo_video_switch',
    view: 'top',
    nameZh: '照片 / 视频切换拨杆',
    labelShort: '拍照/视频拨杆',
    locationZh: '模式拨盘底座外圈',
    summaryZh: '物理拨杆一键在「静止照片 📷」与「视频录制 🎥」之间切换。',
    proTipZh: '拍照前先确认拨杆停在相机图标（📷）一侧，照片与视频的菜单和 i 菜单是各自独立的！',
    x: 245,
    y: 108,
    highlightRadius: 18,
  },
  shutter_power: {
    id: 'shutter_power',
    view: 'top',
    nameZh: '电源开关 & 快门释放按钮',
    labelShort: '快门 / 电源',
    locationZh: '右手握把最前端顶部',
    summaryZh: '拨动外圈开关机；半按快门启动自动对焦和测光，合焦框变绿后再全按拍摄。',
    proTipZh: '半按快门时稳住呼吸，看到对焦框锁定主体（人物眼睛出现黄/绿框）再轻柔按下，避免手抖。',
    x: 334,
    y: 146,
    highlightRadius: 24,
  },
  sub_command_dial: {
    id: 'sub_command_dial',
    view: 'top',
    nameZh: '副指令拨盘（前拨盘）',
    labelShort: '前拨盘 (光圈)',
    locationZh: '右手握把前方（食指位置）',
    summaryZh: 'A 档和 M 档下默认直接调节【光圈 F 值】；按住 ISO 键转前拨盘可开关自动 ISO！',
    proTipZh: '记住口诀：「前拨盘管光圈，数字越小背景越虚、进光越多；数字越大前后越清晰」。',
    x: 356,
    y: 180,
    highlightRadius: 22,
  },
  main_command_dial: {
    id: 'main_command_dial',
    view: 'top',
    nameZh: '主指令拨盘（后拨盘）',
    labelShort: '后拨盘 (快门)',
    locationZh: '机顶右后侧（右手拇指位置）',
    summaryZh: 'S 档和 M 档下直接调节【快门速度】；按住 ISO 或 +/- 键时转后拨盘调节对应数值。',
    proTipZh: '向右拨加快快门（如 1/500s 凝固动作），向左拨放慢快门（如 1/30s 增加进光量）。',
    x: 354,
    y: 66,
    highlightRadius: 24,
  },
  iso_button: {
    id: 'iso_button',
    view: 'top',
    nameZh: 'ISO 感光度按键',
    labelShort: 'ISO 键',
    locationZh: '快门按钮后方右侧',
    summaryZh: '按住 ISO 键 + 转后拨盘调感光度数值；按住 ISO 键 + 转前拨盘开关「自动 ISO」。',
    proTipZh: 'Z50 II 原生 ISO 100 画质最纯净；光线暗时开自动 ISO 并把上限设为 6400 非常省心。',
    x: 325,
    y: 112,
    highlightRadius: 16,
  },
  exp_comp_button: {
    id: 'exp_comp_button',
    view: 'top',
    nameZh: '曝光补偿按键 (+/-)',
    labelShort: '+/- 曝光补偿',
    locationZh: 'ISO 按键右侧紧邻位置',
    summaryZh: '在 A / S / P 档下，按住 +/- 键并转动后拨盘，直接让画面变亮（+EV）或变暗（-EV）。',
    proTipZh: '遵循「白加黑减」原则，或大光比风光/夕阳时主动 -0.3 至 -0.7 EV 保护天空高光不过曝。',
    x: 352,
    y: 112,
    highlightRadius: 16,
  },
  picture_control_button: {
    id: 'picture_control_button',
    view: 'top',
    nameZh: '优化校准专属按键 (Z50 II 特色)',
    labelShort: '优化校准键',
    locationZh: '机顶右上方（热靴与模式拨盘之间偏前）',
    summaryZh: 'Z50 II 全新独有实体键！一键直达色彩风格（标准/鲜艳/人像/风景/单色/尼康云创配方），屏幕实时预览。',
    proTipZh: '按下后用前后拨盘或方向键直接刷滤镜效果，连 AUTO 档都能用，直出氛围感神器！',
    x: 294,
    y: 136,
    highlightRadius: 18,
  },
  movie_rec_button: {
    id: 'movie_rec_button',
    view: 'top',
    nameZh: '红点录制键',
    labelShort: '红点键',
    locationZh: '快门按钮左后方',
    summaryZh: '视频模式下开始/停止录像；拍照模式下可在自定义菜单 f2 里设为快捷功能键。',
    proTipZh: '很多老玩家会把它在拍照模式自定义为「切换测光」或「一键 100% 放大检视」。',
    x: 302,
    y: 112,
    highlightRadius: 15,
  },
  i_button: {
    id: 'i_button',
    view: 'rear',
    nameZh: 'i 快捷菜单键',
    labelShort: 'i 键',
    locationZh: '机背右侧中部（方向键上方偏右）',
    summaryZh: '尼康最好用的快捷键！按下后屏幕底部弹出 12 宫格快捷设置，可直接点触屏修改。',
    proTipZh: '对焦模式（AF-S/AF-C）、AF区域模式、主体侦测、测光模式、白平衡、动态D-Lighting 全在 i 菜单里一键搞定！',
    x: 332,
    y: 118,
    highlightRadius: 20,
  },
  drive_mode_button: {
    id: 'drive_mode_button',
    view: 'rear',
    nameZh: '释放模式 / 连拍自拍键',
    labelShort: '连拍/自拍键',
    locationZh: '机背右侧下方（放大缩小键旁）',
    summaryZh: '切换单张拍摄 (S)、低速连拍 (CL)、高速连拍 (CH)、高速连拍延长 (CH+) 以及 2s/10s 自拍定时。',
    proTipZh: '上三脚架拍夜景时设为「2秒自拍」，按下快门手离开机身避免按键震动；拍人像/宠物用「低速连拍 CL」。',
    x: 312,
    y: 186,
    highlightRadius: 18,
  },
  ael_afl_button: {
    id: 'ael_afl_button',
    view: 'rear',
    nameZh: 'AE-L / AF-L 锁定键',
    labelShort: 'AE-L/AF-L',
    locationZh: '机背右上方（取景器右侧）',
    summaryZh: '按住可锁定当前测光或对焦，也可以在菜单中设为「后键对焦 AF-ON」。',
    proTipZh: '先对明亮天空或主体测光，按住 AE-L 锁定曝光再重新构图，轻松掌控复杂光线。',
    x: 316,
    y: 66,
    highlightRadius: 18,
  },
  menu_button: {
    id: 'menu_button',
    view: 'rear',
    nameZh: 'MENU 主菜单键',
    labelShort: 'MENU 键',
    locationZh: '机背右侧（i 键左下方）',
    summaryZh: '进入完整的尼康 6 大分类菜单（照片拍摄、视频、自定义设定、回放、设定、网络）。',
    proTipZh: '设置「自动 ISO 感光度控制（最大感光度 & 最慢快门速度）」就在 照片拍摄菜单 -> ISO感光度设定 里。',
    x: 312,
    y: 152,
    highlightRadius: 18,
  },
  multi_selector: {
    id: 'multi_selector',
    view: 'rear',
    nameZh: '多重选择器 (方向键) & OK 键',
    labelShort: '方向键 / OK',
    locationZh: '机背右侧偏下大圆盘',
    summaryZh: '上下左右移动对焦点位置，或导航菜单；按下中心 OK 键一键把对焦点回中，或确认设置。',
    proTipZh: 'Z50 II 也支持直接用手指在侧翻触摸屏上点哪儿对哪儿，拍三分法构图时点一下主体即可精准合焦！',
    x: 350,
    y: 154,
    highlightRadius: 24,
  },
  disp_button: {
    id: 'disp_button',
    view: 'rear',
    nameZh: 'DISP 显示切换键',
    labelShort: 'DISP 键',
    locationZh: '机背右上角（后拨盘下方）',
    summaryZh: '循环切换取景屏幕信息：网格线、虚拟水平仪（防歪斜神器）、实时直方图、纯净无字画面。',
    proTipZh: '强烈建议拍风光和建筑时按 DISP 调出「虚拟水平仪」+ 菜单开启「构图网格」，从此照片不再歪！',
    x: 356,
    y: 86,
    highlightRadius: 18,
  },
  zoom_ring: {
    id: 'zoom_ring',
    view: 'top',
    nameZh: '镜头变焦环（焦距刻度）',
    labelShort: '镜头变焦环',
    locationZh: '镜头筒中段较宽的橡胶防滑环',
    summaryZh: '左右旋转变焦环，将镜头筒上的焦距数字对准白色基准点，即设定好所需焦段。',
    proTipZh: '18-140mm 实战技巧：暗光夜景尽量回拧到 18mm（最大光圈 f/3.5 进光最多）；想拍强背景虚化或特写则拧到 85-140mm 利用长焦压缩感！',
    x: 196,
    y: 188,
    highlightRadius: 28,
  },
  vr_switch: {
    id: 'vr_switch',
    view: 'rear',
    nameZh: 'VR 光学防抖开关（在 i 菜单中）',
    labelShort: 'VR 减震防抖',
    locationZh: '按 i 键 -> 减震 (VR) 选项',
    summaryZh: '手持拍摄时开启「标准」或「运动」VR 防抖；架在三脚架拍长曝光时务必关闭 VR！',
    proTipZh: 'Z50 II 机身没有五轴防抖，但你的 18-140mm 镜头自带超强 5 档光学 VR，手持拍摄（尤其是 70-140mm 长焦端）请务必保持 VR 开启！',
    x: 332,
    y: 118,
    highlightRadius: 20,
  },
};

export const SCENE_OPTIONS: { id: SceneCategory; label: string; short: string; emoji: string }[] = [
  { id: 'auto', label: '智能自动识别', short: '自动识别', emoji: '✨' },
  { id: 'landscape', label: '自然风光 / 城市天际', short: '风光', emoji: '🏔️' },
  { id: 'portrait', label: '人像 / 打卡留念', short: '人像', emoji: '🧑' },
  { id: 'street', label: '人文街拍 / 日常纪实', short: '街拍', emoji: '🚶' },
  { id: 'architecture', label: '建筑几何 / 室内空间', short: '建筑', emoji: '🏛️' },
  { id: 'night', label: '夜景灯光 / 蓝调时刻', short: '夜景', emoji: '🌃' },
  { id: 'food', label: '美食探店 / 桌面静物', short: '美食静物', emoji: '☕' },
  { id: 'action', label: '运动抓拍 / 萌宠飞鸟', short: '抓拍动态', emoji: '🐾' },
  { id: 'backlight', label: '逆光剪影 / 日落霞光', short: '逆光日落', emoji: '🌅' },
];

export const INTENT_OPTIONS: { id: ShootingIntent; label: string; desc: string }[] = [
  { id: 'balanced', label: '均衡推荐', desc: '兼顾画质与成功率' },
  { id: 'bokeh', label: '背景虚化', desc: '突出主体、柔和背景' },
  { id: 'sharp_all', label: '前后全清晰', desc: '景深大、细节拉满' },
  { id: 'freeze_motion', label: '定格瞬间', desc: '高速快门不糊片' },
  { id: 'cinematic', label: '电影氛围', desc: '保留暗部质感与光影' },
  { id: 'low_light_clean', label: '暗光控噪', desc: '尽量压低 ISO 保纯净' },
];

export const SCENE_LABELS: Record<Exclude<SceneCategory, 'auto'>, string> = {
  landscape: '自然风光 / 大场景',
  portrait: '环境人像 / 人物特写',
  street: '人文街拍 / 城市纪实',
  architecture: '建筑空间 / 几何线条',
  night: '城市夜景 / 暗光霓虹',
  food: '美食静物 / 桌面小品',
  action: '运动抓拍 / 萌宠动态',
  backlight: '逆光剪影 / 日落光影',
};

export const SHUTTER_SPEEDS = [
  1 / 4000,
  1 / 3200,
  1 / 2500,
  1 / 2000,
  1 / 1600,
  1 / 1250,
  1 / 1000,
  1 / 800,
  1 / 640,
  1 / 500,
  1 / 400,
  1 / 320,
  1 / 250,
  1 / 200,
  1 / 160,
  1 / 125,
  1 / 100,
  1 / 80,
  1 / 60,
  1 / 50,
  1 / 40,
  1 / 30,
  1 / 25,
  1 / 20,
  1 / 15,
  1 / 10,
  1 / 8,
  1 / 4,
  0.5,
  1,
  2,
  4,
  8,
  15,
];

export const STANDARD_APERTURES = [1.7, 1.8, 2.0, 2.2, 2.5, 2.8, 3.2, 3.5, 4.0, 4.5, 5.0, 5.6, 6.3, 7.1, 8.0, 9.0, 10, 11, 13, 14, 16];

export const STANDARD_ISOS = [100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 8000, 10000, 12800];

export function formatShutterSpeed(sec: number): string {
  if (sec >= 1) {
    return `${Math.round(sec * 10) / 10}s`;
  }
  if (sec >= 0.4) {
    return `1/2s`;
  }
  const denom = Math.round(1 / sec);
  return `1/${denom}s`;
}

export function snapToNearest(value: number, list: number[]): number {
  let best = list[0];
  let bestDiff = Math.abs(value - best);
  for (const item of list) {
    const d = Math.abs(value - item);
    if (d < bestDiff) {
      bestDiff = d;
      best = item;
    }
  }
  return best;
}

export const PICTURE_CONTROLS_Z50II = [
  { code: 'SD', name: '标准 (Standard)', use: '通用日常、还原真实自然色彩，后期空间足' },
  { code: 'VI', name: '鲜艳 (Vivid)', use: '花草、美食、晴天蓝天，饱和度与反差更明快' },
  { code: 'LS', name: '风景 (Landscape)', use: '山川湖海、日出日落，增强蓝绿层次与锐度' },
  { code: 'PT', name: '人像 (Portrait)', use: '拍人首选！肤色柔润自然、避免脸部生硬反差' },
  { code: 'NL', name: '自然 (Neutral)', use: '高反差逆光或打算回手机修图时保留更多细节' },
  { code: 'MC', name: '单色 / 丰富色调单色', use: '光影强烈的建筑几何、扫街纪实，高级黑白质感' },
  { code: 'DR', name: '创意 · 梦幻 / 晨曦 (Cloud)', use: '通过机顶优化校准键切换的电影氛围/日系清新直出配方' },
];
