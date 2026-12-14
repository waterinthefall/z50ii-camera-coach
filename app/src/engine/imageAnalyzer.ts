import type { ImageAnalysisMetrics, SceneCategory } from '../types/camera';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Pure pixel-level computer vision analyzer.
 * Works both in browser Canvas and in Node unit tests.
 */
export function analyzeImageData(data: Uint8ClampedArray, width: number, height: number): ImageAnalysisMetrics {
  const totalPixels = Math.max(1, width * height);
  const lum = new Float32Array(totalPixels);
  const histogram = new Array<number>(16).fill(0);

  let sumLum = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumSat = 0;
  let highlightCount = 0;
  let shadowCount = 0;

  let topBandPixels = 0;
  let topSkyCount = 0;
  let topLumSum = 0;
  let bottomLumSum = 0;
  let bottomBandPixels = 0;

  let foliageCount = 0;
  let centerPixels = 0;
  let centerSkinCount = 0;
  let centerWarmCount = 0;
  let centerLumSum = 0;
  let outerLumSum = 0;
  let outerPixels = 0;

  // 6x6 spatial grid for saliency & subject localization
  const GRID = 6;
  const cellEnergy = new Float32Array(GRID * GRID);
  const cellColorPop = new Float32Array(GRID * GRID);
  const cellCounts = new Float32Array(GRID * GRID);

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    const gy = Math.min(GRID - 1, Math.floor(ny * GRID));

    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];

      const yLum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      lum[idx] = yLum;
      sumLum += yLum;
      sumR += r;
      sumG += g;
      sumB += b;

      const bin = Math.min(15, Math.floor((yLum / 256) * 16));
      histogram[bin]++;

      if (yLum > 240) highlightCount++;
      if (yLum < 22) shadowCount++;

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      sumSat += sat;

      const nx = x / width;
      const gx = Math.min(GRID - 1, Math.floor(nx * GRID));
      const gIdx = gy * GRID + gx;
      cellCounts[gIdx]++;
      cellColorPop[gIdx] += sat;

      // Sky detection in upper 38%
      if (ny < 0.38) {
        topBandPixels++;
        topLumSum += yLum;
        const isBlueSky = b > r + 14 && b > g - 8 && yLum > 85;
        const isBrightOvercastSky = yLum > 185 && sat < 0.22;
        const isSunsetSky = r > b + 28 && yLum > 95 && sat > 0.25;
        if (isBlueSky || isBrightOvercastSky || isSunsetSky) {
          topSkyCount++;
        }
      } else if (ny > 0.62) {
        bottomBandPixels++;
        bottomLumSum += yLum;
      }

      // Green foliage
      if (g > r + 12 && g > b + 12 && g > 40) {
        foliageCount++;
      }

      // Center vs outer (portrait & backlight detection)
      const inCenter = nx > 0.25 && nx < 0.75 && ny > 0.18 && ny < 0.82;
      if (inCenter) {
        centerPixels++;
        centerLumSum += yLum;
        // Heuristic skin tone in RGB
        if (r > 95 && g > 45 && b > 25 && r > g && r > b && r - g > 12 && maxC - minC > 15 && r < 245) {
          centerSkinCount++;
        }
        // Warm food/wood tones
        if (r > b + 25 && g > b + 8 && yLum > 55) {
          centerWarmCount++;
        }
      } else {
        outerPixels++;
        outerLumSum += yLum;
      }
    }
  }

  const avgBrightness = sumLum / totalPixels;
  const avgR = sumR / totalPixels;
  const avgB = sumB / totalPixels;
  const saturation = sumSat / totalPixels;

  // Contrast standard deviation & dynamic range percentile approximation
  let varianceSum = 0;
  for (let i = 0; i < totalPixels; i++) {
    const diff = lum[i] - avgBrightness;
    varianceSum += diff * diff;
  }
  const contrastScore = clamp(Math.sqrt(varianceSum / totalPixels) * 1.15, 0, 100);

  const normHist = histogram.map((c) => Number((c / totalPixels).toFixed(4)));
  let cum = 0;
  let p05Bin = 0;
  let p95Bin = 15;
  for (let i = 0; i < 16; i++) {
    cum += normHist[i];
    if (cum <= 0.05) p05Bin = i;
    if (cum <= 0.95) p95Bin = i;
  }
  const lowLum = Math.max(4, (p05Bin + 0.5) * 16);
  const highLum = Math.max(lowLum + 4, (p95Bin + 0.5) * 16);
  const dynamicRangeStops = Number(clamp(Math.log2(highLum / lowLum) * 1.45, 2.5, 11.5).toFixed(1));

  // Sobel edge analysis for detail density, horizontal/vertical bias, horizon tilt, and saliency
  let edgeSum = 0;
  let horizEdgeEnergy = 0;
  let vertEdgeEnergy = 0;
  let tiltAngleWeightedSum = 0;
  let tiltWeightTotal = 0;

  for (let y = 1; y < height - 1; y++) {
    const gy = Math.min(GRID - 1, Math.floor((y / height) * GRID));
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const gxVal =
        -lum[i - width - 1] +
        lum[i - width + 1] -
        2 * lum[i - 1] +
        2 * lum[i + 1] -
        lum[i + width - 1] +
        lum[i + width + 1];
      const gyVal =
        -lum[i - width - 1] -
        2 * lum[i - width] -
        lum[i - width + 1] +
        lum[i + width - 1] +
        2 * lum[i + width] +
        lum[i + width + 1];

      const mag = Math.hypot(gxVal, gyVal);
      edgeSum += mag;
      // Vertical edges have large |gxVal|, horizontal edges (like horizon) have large |gyVal|
      vertEdgeEnergy += Math.abs(gxVal);
      horizEdgeEnergy += Math.abs(gyVal);

      const gx = Math.min(GRID - 1, Math.floor((x / width) * GRID));
      cellEnergy[gy * GRID + gx] += mag;

      // Measure slight horizon tilt from strong near-horizontal edges
      if (mag > 90 && Math.abs(gyVal) > Math.abs(gxVal) * 2.5) {
        const angleRad = Math.atan2(gxVal, gyVal);
        const angleDeg = (angleRad * 180) / Math.PI;
        if (Math.abs(angleDeg) <= 14) {
          tiltAngleWeightedSum += angleDeg * mag;
          tiltWeightTotal += mag;
        }
      }
    }
  }

  const innerCount = Math.max(1, (width - 2) * (height - 2));
  const edgeDensity = clamp(edgeSum / innerCount / 140, 0, 1);
  const lineOrientationBias = clamp(
    (horizEdgeEnergy - vertEdgeEnergy) / Math.max(1, horizEdgeEnergy + vertEdgeEnergy),
    -1,
    1
  );
  const horizonTiltDeg =
    tiltWeightTotal > 4000 ? Number(clamp(tiltAngleWeightedSum / tiltWeightTotal, -12, 12).toFixed(1)) : 0;

  // Compute visual focal point (saliency centroid) from 6x6 grid
  let salWeightSum = 0;
  let salX = 0;
  let salY = 0;
  let maxScore = 0;
  const cellScores = new Float32Array(GRID * GRID);

  for (let gy = 0; gy < GRID; gy++) {
    for (let gx = 0; gx < GRID; gx++) {
      const idx = gy * GRID + gx;
      const cnt = Math.max(1, cellCounts[idx]);
      const avgE = cellEnergy[idx] / cnt / 120;
      const avgC = cellColorPop[idx] / cnt;
      const cx = (gx + 0.5) / GRID;
      const cy = (gy + 0.5) / GRID;
      // Mild center bias so corners of frame noise don't hijack subject
      const distCenter = Math.hypot(cx - 0.5, cy - 0.5);
      const centerWeight = 1 - distCenter * 0.45;
      const score = (avgE * 0.68 + avgC * 0.32) * centerWeight;
      cellScores[idx] = score;
      if (score > maxScore) maxScore = score;
      salWeightSum += score;
      salX += cx * score;
      salY += cy * score;
    }
  }

  const subjectPoint = {
    x: Number(clamp(salWeightSum > 0 ? salX / salWeightSum : 0.5, 0.16, 0.84).toFixed(3)),
    y: Number(clamp(salWeightSum > 0 ? salY / salWeightSum : 0.5, 0.16, 0.84).toFixed(3)),
  };

  // Bounding box of high-saliency cells
  let minGx = GRID - 1;
  let maxGx = 0;
  let minGy = GRID - 1;
  let maxGy = 0;
  const salThreshold = maxScore * 0.58;
  for (let gy = 0; gy < GRID; gy++) {
    for (let gx = 0; gx < GRID; gx++) {
      if (cellScores[gy * GRID + gx] >= salThreshold) {
        minGx = Math.min(minGx, gx);
        maxGx = Math.max(maxGx, gx);
        minGy = Math.min(minGy, gy);
        maxGy = Math.max(maxGy, gy);
      }
    }
  }

  const subjectBox = {
    x: Number((minGx / GRID).toFixed(3)),
    y: Number((minGy / GRID).toFixed(3)),
    w: Number(Math.max(0.22, (maxGx - minGx + 1) / GRID).toFixed(3)),
    h: Number(Math.max(0.22, (maxGy - minGy + 1) / GRID).toFixed(3)),
  };

  // Ratios & derived metrics
  const highlightClipRatio = highlightCount / totalPixels;
  const shadowClipRatio = shadowCount / totalPixels;
  const topSkyRatio = topBandPixels > 0 ? topSkyCount / topBandPixels : 0;
  const foliageRatio = foliageCount / totalPixels;
  const skinToneRatio = centerPixels > 0 ? centerSkinCount / centerPixels : 0;
  const centerWarmRatio = centerPixels > 0 ? centerWarmCount / centerPixels : 0;
  const topLumAvg = topBandPixels > 0 ? topLumSum / topBandPixels : avgBrightness;
  const bottomLumAvg = bottomBandPixels > 0 ? bottomLumSum / bottomBandPixels : avgBrightness;
  const centerLumAvg = centerPixels > 0 ? centerLumSum / centerPixels : avgBrightness;
  const outerLumAvg = outerPixels > 0 ? outerLumSum / outerPixels : avgBrightness;

  // Color temperature estimation (warm R>B -> lower Kelvin? Wait: camera WB/scene color temp: warm light = 3200K, daylight = 5500K, shade/blue = 7500K)
  const rbRatio = (avgR + 1) / (avgB + 1);
  const colorTempKelvin = Math.round(clamp(5600 / Math.pow(rbRatio, 0.95), 2700, 8800));

  // Estimate scene EV100 from luminance + shadow/highlight profile + sky cues
  let estimatedEv = 5.5 + (avgBrightness / 255) * 8.5;
  if (avgBrightness < 68 && shadowClipRatio > 0.3) {
    estimatedEv = clamp(2.4 + (avgBrightness / 68) * 3.0, 2.0, 5.4);
  } else if (topSkyRatio > 0.35 && avgBrightness > 135) {
    estimatedEv = clamp(11.8 + (avgBrightness - 135) / 45, 11.5, 14.5);
  } else if (topSkyRatio < 0.08 && avgBrightness < 125) {
    // Likely indoor
    estimatedEv = clamp(6.0 + (avgBrightness / 125) * 3.0, 5.8, 9.2);
  }
  estimatedEv = Number(clamp(estimatedEv, 2.0, 14.8).toFixed(1));

  // Lighting condition classification
  let lightingCondition: ImageAnalysisMetrics['lightingCondition'] = 'daylight';
  let lightingLabelZh = '自然顺光 / 晴朗日间';

  const isBacklit =
    (outerLumAvg - centerLumAvg > 38 && highlightClipRatio > 0.04) ||
    (topLumAvg - bottomLumAvg > 65 && highlightClipRatio > 0.05);

  if (avgBrightness < 70 || (shadowClipRatio > 0.36 && avgBrightness < 95)) {
    lightingCondition = 'low_light';
    lightingLabelZh = '夜景暗光 / 高反差灯光';
  } else if (isBacklit) {
    lightingCondition = 'backlit';
    lightingLabelZh = '强烈逆光 / 大光比环境';
  } else if (colorTempKelvin < 4300 && topSkyRatio > 0.16 && saturation > 0.25) {
    lightingCondition = 'golden_hour';
    lightingLabelZh = '黄金时刻 / 日落暖光';
  } else if (topSkyRatio < 0.1 && avgBrightness < 145) {
    lightingCondition = 'indoor';
    lightingLabelZh = '室内环境光 / 窗边柔光';
  } else if (avgBrightness > 165 && contrastScore > 52) {
    lightingCondition = 'bright_sun';
    lightingLabelZh = '正午强阳光 / 高亮度';
  } else if (contrastScore < 38) {
    lightingCondition = 'overcast';
    lightingLabelZh = '阴天散射柔光 / 低反差';
  }

  // Scene Classification Scoreboard
  const scores: Record<Exclude<SceneCategory, 'auto'>, number> = {
    landscape: 0.25,
    portrait: 0.2,
    street: 0.25,
    architecture: 0.22,
    night: 0.1,
    food: 0.18,
    action: 0.12,
    backlight: 0.15,
  };

  if (lightingCondition === 'low_light') {
    scores.night += 0.72;
  }
  if (lightingCondition === 'backlit' || (lightingCondition === 'golden_hour' && highlightClipRatio > 0.03)) {
    scores.backlight += 0.56;
    scores.landscape += 0.25;
  }
  if (topSkyRatio > 0.3 && (foliageRatio > 0.08 || lineOrientationBias > 0.06)) {
    scores.landscape += 0.52;
  }
  if (topSkyRatio > 0.24 && foliageRatio > 0.14) {
    scores.landscape += 0.25;
  }
  if (skinToneRatio > 0.16 && topSkyRatio < 0.4) {
    scores.portrait += 0.58;
  }
  if (lineOrientationBias < -0.1 && edgeDensity > 0.24 && foliageRatio < 0.1) {
    scores.architecture += 0.54;
  }
  if (lightingCondition === 'indoor' && centerWarmRatio > 0.28 && topSkyRatio < 0.08 && skinToneRatio < 0.22) {
    scores.food += 0.54;
  }
  if (edgeDensity > 0.3 && topSkyRatio < 0.32 && lightingCondition !== 'low_light') {
    scores.street += 0.28;
  }

  let detectedScene: Exclude<SceneCategory, 'auto'> = 'landscape';
  let bestScore = -1;
  let totalScore = 0;
  for (const [k, v] of Object.entries(scores) as [Exclude<SceneCategory, 'auto'>, number][]) {
    totalScore += v;
    if (v > bestScore) {
      bestScore = v;
      detectedScene = k;
    }
  }

  return {
    width,
    height,
    aspectRatio: Number((width / Math.max(1, height)).toFixed(3)),
    avgBrightness: Number(avgBrightness.toFixed(1)),
    estimatedEv,
    contrastScore: Number(contrastScore.toFixed(1)),
    highlightClipRatio: Number(highlightClipRatio.toFixed(3)),
    shadowClipRatio: Number(shadowClipRatio.toFixed(3)),
    dynamicRangeStops,
    colorTempKelvin,
    saturation: Number(saturation.toFixed(3)),
    topSkyRatio: Number(topSkyRatio.toFixed(3)),
    foliageRatio: Number(foliageRatio.toFixed(3)),
    skinToneRatio: Number(skinToneRatio.toFixed(3)),
    edgeDensity: Number(edgeDensity.toFixed(3)),
    lineOrientationBias: Number(lineOrientationBias.toFixed(3)),
    horizonTiltDeg,
    subjectPoint,
    subjectBox,
    histogram: normHist,
    detectedScene,
    detectedSceneConfidence: Number(clamp(bestScore / Math.max(0.01, totalScore) * 2.2, 0.42, 0.96).toFixed(2)),
    lightingCondition,
    lightingLabelZh,
  };
}

/**
 * Load an image URL/DataURL in the browser, downscale to <=240px on offscreen canvas,
 * and run fast pixel-level computer vision analysis.
 */
export async function analyzeImageFromUrl(src: string): Promise<ImageAnalysisMetrics> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxDim = 220;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(32, Math.round((img.naturalWidth || 220) * scale));
      const h = Math.max(32, Math.round((img.naturalHeight || 220) * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        reject(new Error('无法创建 Canvas 2D 上下文'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const metrics = analyzeImageData(imgData.data, w, h);
      resolve({
        ...metrics,
        width: img.naturalWidth || w,
        height: img.naturalHeight || h,
        aspectRatio: Number(((img.naturalWidth || w) / Math.max(1, img.naturalHeight || h)).toFixed(3)),
      });
    };
    img.onerror = () => reject(new Error('图片加载失败，请重试'));
    img.src = src;
  });
}

/**
 * Compress a photo into a lightweight JPEG dataURL for thumbnail storage or optional Vision LLM calls.
 */
export async function compressImageDataUrl(src: string, maxDim = 640, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(64, Math.round((img.naturalWidth || maxDim) * scale));
      const h = Math.max(64, Math.round((img.naturalHeight || maxDim) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('无法压缩图片'));
    img.src = src;
  });
}
