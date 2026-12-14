import {
  formatShutterSpeed,
  getLensMaxApertureAtFocal,
  NIKON_Z50_II_SPECS,
  SCENE_LABELS,
  SHUTTER_SPEEDS,
  snapToNearest,
  STANDARD_APERTURES,
  STANDARD_ISOS,
} from '../data/z50ii';
import type {
  CompositionGuideType,
  CompositionPlan,
  ImageAnalysisMetrics,
  NikonLens,
  OperationStep,
  SceneCategory,
  ShootingIntent,
  ShootingMode,
  Z50IIRecommendation,
} from '../types/camera';

const PHONE_MAIN_EQUIV_MM = 24;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getPreferredDxFocal(
  scene: Exclude<SceneCategory, 'auto'>,
  intent: ShootingIntent,
  metrics: ImageAnalysisMetrics
): { idealDxMm: number; whyZh: string } {
  if (intent === 'bokeh') {
    if (scene === 'portrait') {
      return {
        idealDxMm: 95,
        whyZh: '18-140mm 拍虚化秘籍：拧到长焦 95mm（等效 142mm）+ 光圈全开 f/6.3，靠长焦物理压缩感就能拍出比广角强得多的奶油虚化！',
      };
    }
    if (scene === 'food') {
      return {
        idealDxMm: 70,
        whyZh: '拧到 70mm（等效 105mm）利用 18-140mm 优秀的近摄能力，既避免镜头挡光又能大幅虚化凌乱桌面背景。',
      };
    }
    return {
      idealDxMm: 85,
      whyZh: '18-140mm 拧到 85mm（等效 128mm）中长焦端，能明显压缩远景、剥离杂乱背景，轻松获得虚化层次。',
    };
  }

  switch (scene) {
    case 'landscape':
      return metrics.topSkyRatio > 0.35
        ? {
            idealDxMm: 18,
            whyZh: '拧回 18mm 最广角端（等效 27mm）完整纳入辽阔天空与前景层次，同时 18mm 端光圈最大（f/3.5）画质通透。',
          }
        : {
            idealDxMm: 28,
            whyZh: '18-140mm 的 28mm 端（等效 42mm）接近人眼自然视野，兼顾风景开阔感与边缘锐度，画面紧凑耐看。',
          };
    case 'architecture':
      return {
        idealDxMm: 18,
        whyZh: '使用 18mm 广角端（等效 27mm）完整收拢高大建筑与空间线条，拍出干净利落的几何张力。',
      };
    case 'portrait':
      return {
        idealDxMm: 70,
        whyZh: '用 18-140mm 拍人像黄金区间是 50–85mm！70mm（等效 105mm）人物五官立体无畸变，还能把杂乱路人排除出画面并自然虚化背景。',
      };
    case 'street':
      return {
        idealDxMm: 24,
        whyZh: 'DX 24mm（等效 36mm）接近经典 35mm 人文焦段，且 18-140mm 在 24mm 时还能保持 f/4.0 较大光圈，扫街进退自如。',
      };
    case 'night':
      return {
        idealDxMm: 18,
        whyZh: '夜景强烈建议回拧到 18mm 端（等效 27mm）！这是 18-140mm 光圈最大（f/3.5）的位置，进光量比长焦端多出 1.7 档，且安全快门更慢、画质更纯净！',
      };
    case 'food':
      return {
        idealDxMm: 50,
        whyZh: '拧到 50mm（等效 75mm）餐盘完全无变形，配合 18-140mm 出色的近距离对焦能力，坐姿即可拍出杂志感特写。',
      };
    case 'action':
      return {
        idealDxMm: 105,
        whyZh: '充分发挥 18-140mm 的长焦优势！拧到 105mm（等效 158mm）在远距离就能拉近抓拍萌宠、运动人物或飞鸟，冲击力极强。',
      };
    case 'backlight':
      return {
        idealDxMm: 50,
        whyZh: '拧到 50mm（等效 75mm）比广角更能放大夕阳与逆光主体占比（想把太阳拍得更大可直接拧到 100–140mm 压缩长焦！）。',
      };
  }
}

function buildCompositionPlan(
  scene: Exclude<SceneCategory, 'auto'>,
  metrics: ImageAnalysisMetrics,
  dxFocalMm: number,
  equivFocalMm: number,
  lens: NikonLens
): CompositionPlan {
  const { subjectPoint, horizonTiltDeg, topSkyRatio, lineOrientationBias, highlightClipRatio, shadowClipRatio, avgBrightness } = metrics;

  let guideType: CompositionGuideType = 'rule_of_thirds';
  let guideNameZh = '三分法（九宫格交点）构图';
  let headlineZh = '把核心主体落在九宫格交点，留出呼吸空间';
  let targetAnchor = {
    x: subjectPoint.x < 0.5 ? 0.333 : 0.667,
    y: subjectPoint.y < 0.5 ? 0.333 : 0.667,
  };

  if (scene === 'landscape') {
    if (topSkyRatio > 0.36) {
      guideType = 'horizon_low';
      guideNameZh = '低地平线三分构图（突出天空）';
      headlineZh = '天空云层或色彩很有层次，地平线压在下 1/3 处';
      targetAnchor = { x: 0.5, y: 0.667 };
    } else {
      guideType = 'horizon_high';
      guideNameZh = '高地平线三分构图（突出前景）';
      headlineZh = '地面/前景纹理更丰富，地平线抬到上 1/3 处';
      targetAnchor = { x: 0.5, y: 0.333 };
    }
  } else if (scene === 'architecture') {
    if (Math.abs(lineOrientationBias) > 0.12) {
      guideType = 'symmetry';
      guideNameZh = '中心对称 + 垂直线条构图';
      headlineZh = '站到建筑中轴线正中，开启水平仪确保立柱竖直';
      targetAnchor = { x: 0.5, y: 0.5 };
    } else {
      guideType = 'leading_lines';
      guideNameZh = '透视引导线构图';
      headlineZh = '利用走廊、屋檐或道路斜线，将视线引向画面深处';
      targetAnchor = { x: 0.5, y: 0.42 };
    }
  } else if (scene === 'portrait') {
    guideType = 'center_portrait';
    guideNameZh = '人像视线留白 + 上三分眼部构图';
    headlineZh = '人物眼睛放在上 1/3 水平线上，面朝方向多留空白';
    targetAnchor = { x: subjectPoint.x < 0.45 ? 0.35 : subjectPoint.x > 0.55 ? 0.65 : 0.5, y: 0.333 };
  } else if (scene === 'street' || scene === 'night') {
    guideType = 'leading_lines';
    guideNameZh = '道路引导线 + 三分兴趣点构图';
    headlineZh = '沿街道/灯光延伸方向低机位拍摄，等待人物走进三分点';
    targetAnchor = { x: subjectPoint.x < 0.5 ? 0.333 : 0.667, y: 0.55 };
  } else if (scene === 'food') {
    guideType = 'golden_spiral';
    guideNameZh = '45° 黄金视角 + 黄金螺旋聚焦';
    headlineZh = '用 45° 斜俯拍或 90° 纯俯拍，主菜居中偏三分点、配菜做前景虚化';
    targetAnchor = { x: 0.5, y: 0.5 };
  } else if (scene === 'backlight') {
    guideType = 'rule_of_thirds';
    guideNameZh = '逆光轮廓 + 三分视觉落点';
    headlineZh = '让主体遮挡一部分强光源，制造柔和发丝光或剪影层次';
    targetAnchor = { x: subjectPoint.x < 0.5 ? 0.333 : 0.667, y: 0.62 };
  }

  // Compute recommended Z50 II crop box on the phone (~24mm equiv) photo
  const scaleRatio = clamp(PHONE_MAIN_EQUIV_MM / Math.max(PHONE_MAIN_EQUIV_MM, equivFocalMm), 0.28, 1.0);
  const cropW = scaleRatio;
  const cropH = scaleRatio;
  // Center the crop box nicely around detected subject blended with ideal frame
  const desiredCenterX = clamp(subjectPoint.x * 0.65 + 0.5 * 0.35, cropW / 2, 1 - cropW / 2);
  const desiredCenterY = clamp(subjectPoint.y * 0.65 + 0.5 * 0.35, cropH / 2, 1 - cropH / 2);

  const cropFrame = {
    x: Number((desiredCenterX - cropW / 2).toFixed(3)),
    y: Number((desiredCenterY - cropH / 2).toFixed(3)),
    w: Number(cropW.toFixed(3)),
    h: Number(cropH.toFixed(3)),
    phoneEquivMm: PHONE_MAIN_EQUIV_MM,
    z50DxFocalMm: dxFocalMm,
    z50EquivMm: equivFocalMm,
  };

  // Diagnostics based on actual phone photo analysis
  const diagnostics: string[] = [];
  if (Math.abs(horizonTiltDeg) >= 2.2) {
    const dir = horizonTiltDeg > 0 ? '向右偏斜' : '向左偏斜';
    diagnostics.push(`检测到画面地平线/结构线约${dir} ${Math.abs(horizonTiltDeg).toFixed(1)}°，Z50 II 请按 DISP 键调出「虚拟水平仪」对齐变绿。`);
  }
  if (highlightClipRatio > 0.08) {
    diagnostics.push(`画面高光区域有过曝风险（约 ${(highlightClipRatio * 100).toFixed(0)}% 过亮），已为你自动压暗曝光补偿并开启高光保护策略。`);
  }
  if (shadowClipRatio > 0.25 && avgBrightness < 85) {
    diagnostics.push(`当前现场整体偏暗（约 EV ${metrics.estimatedEv.toFixed(1)}），建议稳固握持相机或寻找栏杆/桌面依托防手抖。`);
  }
  if (Math.abs(subjectPoint.x - 0.5) < 0.07 && Math.abs(subjectPoint.y - 0.5) < 0.07 && (scene === 'landscape' || scene === 'street')) {
    diagnostics.push('手机样片视觉重心偏死板居中，换用相机拍摄时可微微转动镜头将主体放到三分交点，画面会更灵动。');
  }
  if (equivFocalMm > PHONE_MAIN_EQUIV_MM + 4) {
    diagnostics.push(`手机主摄约等效 24mm 偏广，杂物较多；图上黄色取景框即为 Z50 II 拧到 ${dxFocalMm}mm（等效 ${equivFocalMm}mm）后的精简构图范围！`);
  } else if (lens.isPrime) {
    diagnostics.push(`当前使用 ${lens.shortName} 定焦镜头（固定等效 ${equivFocalMm}mm），请“变焦靠走”前后挪动脚步来贴合黄色构图框。`);
  }

  // Actionable physical stance tips
  const stanceTips: string[] = [];
  if (scene === 'portrait') {
    stanceTips.push('机位高度与人物眼睛齐平（拍全身显腿长则放低至腰部并微仰拍）。');
    stanceTips.push('18-140mm 拍人像虚化诀窍：人退后几步、把镜头拧到 70–100mm，并让人物离开背景墙至少 2～3 米！');
    stanceTips.push('翻开 Z50 II 的侧翻触摸屏，顺着人物视线方向多留三分之一空白。');
  } else if (scene === 'landscape') {
    stanceTips.push('在画面底部找一点前景（石头、栏杆、树枝或倒影），立刻让风光片有近-中-远三层立体感。');
    stanceTips.push('双脚与肩同宽站稳，双肘夹紧身体肋部，用电子取景器 (EVF) 抵住眉骨形成三点稳定支撑。');
    stanceTips.push(`按 Z50 II 机背 DISP 键调出虚拟水平仪，确认绿线水平后再轻柔按快门。`);
  } else if (scene === 'architecture') {
    stanceTips.push('尽量放平机身，避免大幅仰拍导致大楼严重内倒；若刻意仰拍就蹲低夸张透视。');
    stanceTips.push('观察画面四角，去掉半截广告牌、路人肩膀或多余电线杆。');
    stanceTips.push('开启 Z50 II 构图九宫格（MENU -> 自定义设定 d16 网格显示），用竖线校准墙体边缘。');
  } else if (scene === 'night') {
    stanceTips.push('尽量寻找路灯暖光与深蓝天空（或橱窗灯光）的冷暖对比，避免对着纯黑死角拍摄。');
    stanceTips.push('无三脚架时把相机靠在栏杆/矮墙上，或者打开连拍模式连拍 3 张选最清晰的一张。');
    stanceTips.push('构图时避开画面正前方的直射强车灯或大眩光灯牌，防止镜头产生鬼影。');
  } else if (scene === 'food') {
    stanceTips.push('首选靠窗自然侧逆光！关闭头顶杂乱的混合色温射灯，让食物表面有立体高光。');
    stanceTips.push('机位与桌面呈 45° 斜拍（立体感最强），或 90° 垂直俯拍（适合精致多盘摆盘）。');
    stanceTips.push('发挥 18-140mm 的近摄优势：拧到 50–85mm 稍微退后半步拍摄，餐盘不畸变、桌面杂物还能自然虚化。');
  } else if (scene === 'street') {
    stanceTips.push('放低机位至胸口/腰部，翻出 Z50 II 侧翻屏低角度盲拍，既不打扰路人又更有电影视角。');
    stanceTips.push('先选好干净有光影的背景框，再“守株待兔”等行人走到三分交点按下快门。');
  } else if (scene === 'action') {
    stanceTips.push('在运动主体前进的方向预留 1/3 的画面空白，不要把主体贴在快要撞出画面的边缘。');
    stanceTips.push('半按快门让 Z50 II 的 EXPEED 7 3D 跟踪咬住目标，保持连拍跟拍。');
  } else {
    stanceTips.push('调整站位让主体边缘勾勒出一圈金色逆光轮廓，避免正午/强光直接冲进镜头导致灰雾。');
    stanceTips.push('想要剪影效果就对亮部天空测光；想看清人物脸部则开启主动动态 D-Lighting 或补光。');
  }

  return {
    guideType,
    guideNameZh,
    headlineZh,
    targetAnchor,
    cropFrame,
    stanceTips,
    diagnostics,
  };
}

export function generateZ50IIRecommendation(
  metrics: ImageAnalysisMetrics,
  lens: NikonLens,
  selectedScene: SceneCategory,
  intent: ShootingIntent
): Z50IIRecommendation {
  const scene: Exclude<SceneCategory, 'auto'> =
    selectedScene === 'auto' ? metrics.detectedScene : selectedScene;

  // 1. Focal length recommendation clamped to mounted Nikon Z lens
  const { idealDxMm, whyZh: idealFocalWhy } = getPreferredDxFocal(scene, intent, metrics);
  const focalLengthMm = lens.isPrime
    ? lens.minFocalMm
    : Math.round(clamp(idealDxMm, lens.minFocalMm, lens.maxFocalMm));
  const equivFocalLengthMm = Math.round(focalLengthMm * NIKON_Z50_II_SPECS.cropFactor);

  let focalNoteZh = idealFocalWhy;
  if (lens.isPrime) {
    focalNoteZh = `当前装配定焦镜头 ${lens.shortName}（固定 ${focalLengthMm}mm，等效 ${equivFocalLengthMm}mm）。${
      Math.abs(focalLengthMm - idealDxMm) > 8
        ? focalLengthMm < idealDxMm
          ? '视角比理想焦段略广，建议往前走近 2～3 步让主体更饱满。'
          : '视角比理想焦段更长，建议往后退 2～3 步纳入更多环境。'
        : '焦段与当前场景非常契合！'
    }`;
  } else if (focalLengthMm !== idealDxMm) {
    focalNoteZh = `当前镜头 ${lens.shortName} 范围是 ${lens.minFocalMm}-${lens.maxFocalMm}mm，已自动匹配最接近的 ${focalLengthMm}mm（等效 ${equivFocalLengthMm}mm）。${idealFocalWhy}`;
  }

  // 2. Determine real max aperture at this focal length
  const lensMaxAperture = getLensMaxApertureAtFocal(lens, focalLengthMm);

  // 3. Choose Shooting Mode & Target Aperture
  let mode: ShootingMode = 'A';
  let modeNameZh = 'A 档 · 光圈优先模式';
  let modeReasonZh = '你只需控制光圈决定背景虚化/清晰范围，Z50 II 自动匹配精准快门，出片率最高。';

  let targetAperture = lensMaxAperture;
  if (intent === 'bokeh') {
    targetAperture = lensMaxAperture;
  } else if (intent === 'sharp_all' || scene === 'landscape' || scene === 'architecture') {
    // Sweet spot for APS-C DX sharpness is f/7.1 - f/8 (before diffraction kicks in around f/11+)
    targetAperture = Math.max(lensMaxAperture, metrics.estimatedEv < 6 ? 5.6 : 8.0);
  } else if (scene === 'portrait') {
    targetAperture = Math.max(lensMaxAperture, lensMaxAperture < 2.2 ? 2.0 : lensMaxAperture);
  } else if (scene === 'food') {
    targetAperture = Math.max(lensMaxAperture, lensMaxAperture < 2.2 ? 2.5 : lensMaxAperture);
  } else if (scene === 'night') {
    targetAperture = lensMaxAperture;
  } else if (scene === 'street') {
    targetAperture = Math.max(lensMaxAperture, metrics.estimatedEv >= 10 ? 5.6 : lensMaxAperture);
  } else if (scene === 'action') {
    targetAperture = Math.max(lensMaxAperture, lensMaxAperture < 2.5 ? 2.8 : lensMaxAperture);
  } else if (scene === 'backlight') {
    targetAperture = Math.max(lensMaxAperture, metrics.estimatedEv >= 10 ? 5.6 : 4.0);
  }

  targetAperture = Math.max(lensMaxAperture, snapToNearest(targetAperture, STANDARD_APERTURES));
  // Ensure targetAperture never goes wider than lensMaxAperture after snapping
  if (targetAperture < lensMaxAperture) {
    targetAperture = lensMaxAperture;
  }

  // 4. Calculate safe handheld shutter speed for Z50 II (1.5x crop, NO IBIS)
  const reciprocalShutter = 1 / (focalLengthMm * NIKON_Z50_II_SPECS.cropFactor);
  const vrGainFactor = lens.hasVR ? 3.5 : 1.0; // Conservative ~1.8 stops real-world gain for beginners
  let minSafeShutter = reciprocalShutter * vrGainFactor;

  if (scene === 'action' || intent === 'freeze_motion') {
    mode = 'S';
    modeNameZh = 'S 档 · 快门优先模式';
    modeReasonZh = '动态场景防糊片最关键！由你锁定高速快门定格动作，相机自动配合光圈与 ISO。';
    minSafeShutter = 1 / 1000;
  } else if (scene === 'portrait') {
    minSafeShutter = Math.min(minSafeShutter, 1 / 125); // Humans blink/move slightly
  } else if (scene === 'street') {
    minSafeShutter = Math.min(minSafeShutter, 1 / 250);
  } else if (scene === 'night' && metrics.estimatedEv < 4.5) {
    mode = 'M';
    modeNameZh = 'M 档 · 手动曝光模式';
    modeReasonZh = '暗光夜景反差极大，直接用 M 档锁定最大光圈与安全快门（搭配自动 ISO 或三脚架），防止相机被路灯骗得忽明忽暗。';
    minSafeShutter = lens.hasVR ? 1 / 20 : Math.min(reciprocalShutter, 1 / 40);
  } else {
    minSafeShutter = Math.min(minSafeShutter, lens.hasVR ? 1 / 20 : reciprocalShutter);
  }

  // 5. Exposure Compensation EV based on real photo highlights/backlighting/intent
  let exposureCompEv = 0;
  if (scene === 'backlight' || metrics.lightingCondition === 'backlit') {
    exposureCompEv = metrics.highlightClipRatio > 0.12 ? -0.7 : -0.3;
  } else if (metrics.highlightClipRatio > 0.1) {
    exposureCompEv = -0.7;
  } else if (metrics.highlightClipRatio > 0.04 || intent === 'cinematic') {
    exposureCompEv = -0.3;
  } else if (scene === 'portrait' && metrics.avgBrightness < 110) {
    exposureCompEv = 0.3;
  } else if (scene === 'food' && metrics.avgBrightness < 130) {
    exposureCompEv = 0.3;
  }

  // 6. Solve Exposure Triangle: EV100 = log2(N^2 / t) => t = N^2 / 2^(EV + log2(ISO/100))
  const effectiveEv = clamp(metrics.estimatedEv - exposureCompEv, 0.5, 15.5);
  let iso = 100;
  let shutterSeconds = (targetAperture * targetAperture) / Math.pow(2, effectiveEv);

  if (mode === 'S') {
    shutterSeconds = snapToNearest(minSafeShutter, SHUTTER_SPEEDS);
    // Required ISO = 100 * N^2 / (t * 2^EV)
    const rawIso = (100 * targetAperture * targetAperture) / (shutterSeconds * Math.pow(2, effectiveEv));
    iso = snapToNearest(clamp(rawIso, 100, 6400), STANDARD_ISOS);
  } else {
    // If shutter is slower than safe handheld limit, raise ISO
    if (shutterSeconds > minSafeShutter) {
      const targetIsoRaw = (100 * targetAperture * targetAperture) / (minSafeShutter * Math.pow(2, effectiveEv));
      if (targetIsoRaw <= 6400) {
        iso = snapToNearest(clamp(targetIsoRaw, 100, 6400), STANDARD_ISOS);
        shutterSeconds = snapToNearest(minSafeShutter, SHUTTER_SPEEDS);
      } else {
        // Very dark scene: cap ISO at 6400 or suggest tripod
        iso = intent === 'low_light_clean' ? 800 : 6400;
        const tAtIso = (targetAperture * targetAperture) / Math.pow(2, effectiveEv + Math.log2(iso / 100));
        shutterSeconds = snapToNearest(clamp(tAtIso, 1 / 4000, 8), SHUTTER_SPEEDS);
      }
    } else {
      // Plenty of light! Keep ISO 100 and clamp shutter <= 1/4000s (Z50 II max shutter)
      iso = 100;
      if (shutterSeconds < NIKON_Z50_II_SPECS.maxShutterSpeed) {
        shutterSeconds = NIKON_Z50_II_SPECS.maxShutterSpeed;
        // Stop down aperture if still overexposed
        const neededN = Math.sqrt(shutterSeconds * Math.pow(2, effectiveEv));
        targetAperture = Math.max(targetAperture, snapToNearest(clamp(neededN, lensMaxAperture, 16), STANDARD_APERTURES));
      } else {
        shutterSeconds = snapToNearest(shutterSeconds, SHUTTER_SPEEDS);
      }
    }
  }

  const tripodRecommended = shutterSeconds > minSafeShutter * 1.4 || (scene === 'night' && intent === 'low_light_clean');
  if (tripodRecommended && intent === 'low_light_clean' && scene === 'night') {
    iso = 200;
    const tTripod = (targetAperture * targetAperture) / Math.pow(2, effectiveEv + Math.log2(iso / 100));
    shutterSeconds = snapToNearest(clamp(tTripod, 0.25, 15), SHUTTER_SPEEDS);
  }

  const shutterLabel = formatShutterSpeed(shutterSeconds);
  const autoIsoRecommended = !tripodRecommended && (scene === 'street' || scene === 'action' || scene === 'portrait' || metrics.estimatedEv < 10);
  const autoIsoMax = intent === 'low_light_clean' ? 3200 : 6400;
  const autoIsoMinShutter = formatShutterSpeed(snapToNearest(minSafeShutter, SHUTTER_SPEEDS));

  // 7. Focus Mode, AF-Area Mode & EXPEED 7 Subject Detection
  let focusMode: 'AF-S' | 'AF-C' | 'MF' = 'AF-S';
  let afAreaMode = '单点 AF';
  let subjectDetection = '关闭（静态风光防误吸）';
  let driveMode = '单张拍摄 (S)';

  if (scene === 'portrait') {
    focusMode = 'AF-C';
    afAreaMode = '宽区域 AF (L) 或 自动区域 AF';
    subjectDetection = '人物（自动锁定眼部）';
    driveMode = '低速连拍 (CL · 约5张/秒)';
  } else if (scene === 'action') {
    focusMode = 'AF-C';
    afAreaMode = '3D 跟踪（Z50 II 强项）';
    subjectDetection = '动物 / 鸟类 / 交通工具（按主体选）';
    driveMode = '高速连拍 (CH · 约11张/秒)';
  } else if (scene === 'street') {
    focusMode = 'AF-C';
    afAreaMode = '3D 跟踪';
    subjectDetection = '自动（优先识别人物与车辆）';
    driveMode = '低速连拍 (CL)';
  } else if (scene === 'food') {
    focusMode = 'AF-S';
    afAreaMode = '微点 AF（精准对焦食物纹理）';
    subjectDetection = '关闭';
    driveMode = '单张拍摄 (S)';
  } else if (scene === 'night' && tripodRecommended) {
    focusMode = 'AF-S';
    afAreaMode = '单点 AF（对准远处亮灯边缘）';
    subjectDetection = '关闭';
    driveMode = '自拍 2 秒（防按快门手抖）';
  } else if (scene === 'backlight') {
    focusMode = 'AF-S';
    afAreaMode = '单点 AF（放在主体清晰边缘）';
    subjectDetection = '人物 / 自动';
    driveMode = '单张拍摄 (S)';
  }

  // 8. Metering, White Balance, Active D-Lighting, Picture Control
  let meteringMode = '矩阵测光（全局均衡）';
  if (scene === 'backlight' || metrics.highlightClipRatio > 0.08 || scene === 'night') {
    meteringMode = '高光重点测光（防高光死白）';
  } else if (scene === 'portrait' && metrics.contrastScore > 55) {
    meteringMode = '中央重点测光（照顾人物面部）';
  }

  let whiteBalance = '自动 1（保留暖色氛围）';
  if (scene === 'night') {
    whiteBalance = '3800K～4300K（高级冷调蓝调）或 自动 0';
  } else if (scene === 'backlight' || metrics.lightingCondition === 'golden_hour') {
    whiteBalance = '阴天 / 6000K（强化金色夕阳暖感）';
  } else if (scene === 'food') {
    whiteBalance = '自动 1（保留暖色，食物更有食欲）';
  } else if (scene === 'portrait') {
    whiteBalance = '自动 0（保留白色，肤色通透不泛黄）';
  } else if (metrics.colorTempKelvin < 4200) {
    whiteBalance = '自动 1（平衡室内暖光不偏橘）';
  }

  let activeDLighting: Z50IIRecommendation['activeDLighting'] = '自动';
  if (metrics.dynamicRangeStops > 7.5 || scene === 'backlight' || scene === 'landscape') {
    activeDLighting = '高';
  } else if (scene === 'night' || intent === 'cinematic') {
    activeDLighting = '低';
  } else {
    activeDLighting = '标准';
  }

  let pictureControl = '标准 (SD)';
  let pictureControlWhyZh = '色彩准确自然，细节丰富，适合大多数日常记录。';
  if (intent === 'cinematic') {
    pictureControl = '丰富色调人像 / 尼康云创电影配方';
    pictureControlWhyZh = '保留暗部质感与柔和过渡，直出即有胶片氛围感。';
  } else if (scene === 'landscape') {
    pictureControl = '风景 (LS)';
    pictureControlWhyZh = '强化天空蓝与植被绿的层次及清晰度，风光片直出通透有力。';
  } else if (scene === 'portrait') {
    pictureControl = '人像 (PT) 或 丰富色调人像';
    pictureControlWhyZh = '柔化皮肤过渡，避免锐化过重显毛孔，人像肤色白皙红润。';
  } else if (scene === 'food') {
    pictureControl = '鲜艳 (VI)';
    pictureControlWhyZh = '适度提升色彩饱和与明快反差，让美食色泽诱人。';
  } else if (scene === 'architecture' && metrics.contrastScore > 55) {
    pictureControl = '单色 (MC) 或 鲜艳 (VI)';
    pictureControlWhyZh = '强光影建筑用黑白单色极具高级几何感；蓝天建筑则可选鲜艳。';
  } else if (scene === 'backlight') {
    pictureControl = '自然 (NL) 或 风景 (LS)';
    pictureControlWhyZh = '大光比逆光下，自然模式能保住更多暗部与晚霞细节。';
  } else if (scene === 'night') {
    pictureControl = '鲜艳 (VI) 或 晨曦/霓虹云创配方';
    pictureControlWhyZh = '让城市灯光和霓虹色彩更扎实明艳，夜景不发灰。';
  }

  const vrAdvice = !lens.hasVR
    ? `当前镜头 ${lens.shortName} 无 VR 防抖（且 Z50 II 无机身防抖），请务必保持快门不慢于 ${formatShutterSpeed(reciprocalShutter)} 并双手夹紧稳持！`
    : tripodRecommended
      ? '上架使用三脚架拍摄长曝光时，请在 i 菜单将【光学减震 VR】设为「关闭」，避免防抖镜片微漂移导致模糊！'
      : `当前镜头自带 ${lens.vrStops} 档光学防抖，请在 i 菜单确认【减震 VR】已开启「${scene === 'action' ? '运动' : '标准'}」模式。`;

  // 9. Composition Plan
  const composition = buildCompositionPlan(scene, metrics, focalLengthMm, equivFocalLengthMm, lens);

  // 10. Step-by-Step Nikon Z50 II Hands-on Operation Guide!
  const operationSteps: OperationStep[] = [];
  let stepOrder = 1;

  // Step 1: Zoom ring (or walking distance if prime)
  operationSteps.push({
    id: 'step-focal',
    order: stepOrder++,
    titleZh: lens.isPrime ? '确认定焦站位距离' : '拧镜头变焦环定焦段',
    targetValue: `${focalLengthMm}mm (等效 ${equivFocalLengthMm}mm)`,
    controlId: 'zoom_ring',
    view: 'top',
    dialDirection: 'twist_lens',
    actionZh: lens.isPrime
      ? `你当前装的是 ${lens.shortName}（不可变焦），请参照上方构图预览里的黄色框，前后微调站位即可。`
      : `左手旋转 18-140mm 镜头中段的【变焦环】，将焦距数字拧到 ${focalLengthMm}mm 对准镜筒白点（对应全画幅等效 ${equivFocalLengthMm}mm 视角）。`,
    whyZh: focalNoteZh,
  });

  // Step 2: Mode Dial
  operationSteps.push({
    id: 'step-mode',
    order: stepOrder++,
    titleZh: '拨动模式拨盘选档位',
    targetValue: `${mode} 档 (${modeNameZh.split('·')[1]?.trim() || mode})`,
    controlId: 'mode_dial',
    secondaryControlId: 'photo_video_switch',
    view: 'top',
    dialDirection: 'right',
    actionZh: `先确认模式拨盘下方的【照片/视频拨杆】拨在「📷 相机」图标，再把机顶【模式拨盘】转到「${mode}」。`,
    whyZh: modeReasonZh,
  });

  // Step 3: Aperture / Shutter primary dial
  if (mode === 'A') {
    operationSteps.push({
      id: 'step-aperture',
      order: stepOrder++,
      titleZh: '食指转前拨盘调光圈',
      targetValue: `f/${targetAperture}`,
      controlId: 'sub_command_dial',
      view: 'top',
      dialDirection: targetAperture <= 4 ? 'left' : 'right',
      actionZh: `用右手食指拨动握把前方的【副指令拨盘（前拨盘）】，看着屏幕左下角把 F 值调到 f/${targetAperture}。`,
      whyZh:
        targetAperture <= lensMaxAperture + 0.2
          ? `已开到该焦段最大可用光圈 f/${targetAperture}，进光量最大、背景虚化能力最强。`
          : `收缩到 f/${targetAperture} 是 Z50 II APS-C 画幅的锐度黄金区，从前景到远景都清晰扎实。`,
    });
  } else if (mode === 'S') {
    operationSteps.push({
      id: 'step-shutter',
      order: stepOrder++,
      titleZh: '拇指转后拨盘锁定快门',
      targetValue: shutterLabel,
      controlId: 'main_command_dial',
      view: 'top',
      dialDirection: 'right',
      actionZh: `用右手拇指拨动机顶右后的【主指令拨盘（后拨盘）】，将快门速度调快至 ${shutterLabel}。`,
      whyZh: `高速快门 ${shutterLabel} 能彻底冻结快速移动的主体，杜绝拖影糊片。`,
    });
  } else {
    // M mode: set BOTH aperture and shutter
    operationSteps.push({
      id: 'step-aperture-m',
      order: stepOrder++,
      titleZh: '前拨盘调光圈 + 后拨盘调快门',
      targetValue: `f/${targetAperture} · ${shutterLabel}`,
      controlId: 'sub_command_dial',
      secondaryControlId: 'main_command_dial',
      view: 'top',
      dialDirection: 'right',
      actionZh: `右手食指转【前拨盘】把光圈设为 f/${targetAperture}；再用右手拇指转【后拨盘】把快门设为 ${shutterLabel}。`,
      whyZh: `在 M 档下双拨盘独立掌控光圈与快门，曝光结果稳定可控，不受环境灯光闪烁干扰。`,
    });
  }

  // Step 4: ISO
  operationSteps.push({
    id: 'step-iso',
    order: stepOrder++,
    titleZh: '按住 ISO 键设定感光度',
    targetValue: autoIsoRecommended ? `ISO ${iso} (推荐开自动 ISO ≤ ${autoIsoMax})` : `ISO ${iso}`,
    controlId: 'iso_button',
    secondaryControlId: 'main_command_dial',
    view: 'top',
    dialDirection: 'hold_and_turn',
    actionZh: autoIsoRecommended
      ? `按住快门后方的【ISO 键】不放，转【前拨盘】开启「ISO-A 自动」，再转【后拨盘】将基础值设为 ${iso}（菜单内设最高上限 ${autoIsoMax}、最慢快门 ${autoIsoMinShutter}）。`
      : `按住快门后方的【ISO 键】不放，同时转动【后拨盘】将感光度精准定在 ISO ${iso}（若屏幕显示 ISO-A，先转前拨盘关闭自动）。`,
    whyZh:
      iso <= 200
        ? '低感光度 ISO 100-200 能发挥 Z50 II 传感器最大宽容度，画面最细腻无噪点。'
        : `当前光线较暗，ISO ${iso} 仍在 Z50 II EXPEED 7 良好控噪区间内，优先保证快门不抖糊！`,
  });

  // Step 5: Exposure compensation (for A / S mode)
  if (mode !== 'M') {
    const evText = exposureCompEv === 0 ? '0.0 EV' : `${exposureCompEv > 0 ? '+' : ''}${exposureCompEv.toFixed(1)} EV`;
    operationSteps.push({
      id: 'step-ev',
      order: stepOrder++,
      titleZh: '微调曝光补偿 (+/-)',
      targetValue: evText,
      controlId: 'exp_comp_button',
      secondaryControlId: 'main_command_dial',
      view: 'top',
      dialDirection: 'hold_and_turn',
      actionZh: `按住机顶 ISO 旁边的【+/- 曝光补偿键】不放，同时转动【后拨盘】将屏幕曝光条调至 ${evText}。`,
      whyZh:
        exposureCompEv < 0
          ? '稍微欠曝可以锁住天空云彩或高光灯牌细节，避免高光死白拉不回来。'
          : exposureCompEv > 0
            ? '轻微提亮画面让肤色或美食更通透讨喜。'
            : '当前环境光比均衡，保持 0.0 EV 标准曝光即可，若回看偏亮/暗再微调 ±0.3 EV。',
    });
  }

  // Step 6: i-Menu for AF, Subject Detection, Metering & VR
  operationSteps.push({
    id: 'step-imenu',
    order: stepOrder++,
    titleZh: '按机背 i 键设对焦与测光',
    targetValue: `${focusMode} · ${afAreaMode.split('（')[0]}`,
    controlId: 'i_button',
    secondaryControlId: 'multi_selector',
    view: 'rear',
    dialDirection: 'press',
    actionZh: `按下机背右侧的【i 键】打开快捷菜单（可直接手指点屏幕修改）：\n① 对焦模式 → ${focusMode}\n② AF 区域模式 → ${afAreaMode}\n③ 主体侦测 → ${subjectDetection}\n④ 测光模式 → ${meteringMode.split('（')[0]}\n⑤ 动态 D-Lighting → ${activeDLighting}`,
    whyZh: 'Z50 II 搭载旗舰级 EXPEED 7 芯片，用好「AF区域 + 主体侦测」能牢牢咬住眼睛/主体不跑焦。',
  });

  // Step 7: Dedicated Picture Control button (Signature Z50 II feature!)
  operationSteps.push({
    id: 'step-pc',
    order: stepOrder++,
    titleZh: '一键开启优化校准色彩',
    targetValue: pictureControl,
    controlId: 'picture_control_button',
    view: 'top',
    dialDirection: 'press',
    actionZh: `按下 Z50 II 机顶专属的【优化校准按键】（热靴右前方），旋转拨盘选「${pictureControl}」，并顺手把白平衡设为「${whiteBalance.split('（')[0]}」。`,
    whyZh: pictureControlWhyZh,
  });

  // Step 8: DISP level + Final Shutter Release
  operationSteps.push({
    id: 'step-shoot',
    order: stepOrder++,
    titleZh: '校准水平仪并半按合焦拍摄',
    targetValue: driveMode.split('（')[0],
    controlId: 'disp_button',
    secondaryControlId: 'shutter_power',
    view: 'rear',
    dialDirection: 'press',
    actionZh: `按机背右上【DISP 键】调出虚拟水平仪对齐画面；如需切换连拍/2秒自拍按下方【驱动模式键】选「${driveMode}」；最后半按快门看到对焦框变绿，稳住呼吸轻按拍摄！`,
    whyZh: '横平竖直 + 精准合焦 + 不手抖，是让相机照片瞬间超越手机随手拍的三大底线。',
  });

  const proChecklist = [
    vrAdvice,
    `当前建议快门 ${shutterLabel}，${lens.hasVR ? '镜头 VR 辅助' : '无防抖定焦'}安全参考快门约 ${formatShutterSpeed(snapToNearest(minSafeShutter, SHUTTER_SPEEDS))}。`,
    tripodRecommended
      ? '光线极暗：强烈建议使用三脚架或将相机稳放在栏杆/矮墙上，开启「2秒自拍」并关闭 VR 防抖！'
      : '建议照片画质设为「RAW + JPEG 精细」（i 菜单可改），直出好看的同时保留后期救回空间。',
  ];

  return {
    cameraName: NIKON_Z50_II_SPECS.modelZh,
    lens,
    scene,
    sceneLabelZh: SCENE_LABELS[scene],
    intent,
    mode,
    modeNameZh,
    modeReasonZh,
    focalLengthMm,
    equivFocalLengthMm,
    focalNoteZh,
    aperture: targetAperture,
    shutterSeconds,
    shutterLabel,
    iso,
    autoIsoRecommended,
    autoIsoMax,
    autoIsoMinShutter,
    exposureCompEv,
    focusMode,
    afAreaMode,
    subjectDetection,
    meteringMode,
    whiteBalance,
    pictureControl,
    pictureControlWhyZh,
    activeDLighting,
    driveMode,
    vrAdvice,
    tripodRecommended,
    composition,
    operationSteps,
    proChecklist,
  };
}
