import { describe, expect, it } from 'vitest';
import { getLensMaxApertureAtFocal, USER_PRIMARY_LENS } from '../data/z50ii';
import { analyzeImageData } from './imageAnalyzer';
import { generateZ50IIRecommendation } from './photoCoach';

function makeSolidImage(width: number, height: number, r: number, g: number, b: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return data;
}

describe('Nikon Z50 II + NIKKOR Z DX 18-140mm VR Solver', () => {
  it('interpolates exact real variable max aperture for Z DX 18-140mm f/3.5-6.3 VR', () => {
    expect(getLensMaxApertureAtFocal(USER_PRIMARY_LENS, 18)).toBe(3.5);
    expect(getLensMaxApertureAtFocal(USER_PRIMARY_LENS, 24)).toBe(4.0);
    expect(getLensMaxApertureAtFocal(USER_PRIMARY_LENS, 35)).toBe(5.0);
    expect(getLensMaxApertureAtFocal(USER_PRIMARY_LENS, 50)).toBe(5.6);
    expect(getLensMaxApertureAtFocal(USER_PRIMARY_LENS, 70)).toBe(6.3);
    expect(getLensMaxApertureAtFocal(USER_PRIMARY_LENS, 140)).toBe(6.3);
    // Clamping outside range
    expect(getLensMaxApertureAtFocal(USER_PRIMARY_LENS, 12)).toBe(3.5);
    expect(getLensMaxApertureAtFocal(USER_PRIMARY_LENS, 200)).toBe(6.3);
  });

  it('uses telephoto compression (95mm, f/6.3) for portrait bokeh on 18-140mm', () => {
    const brightDay = makeSolidImage(100, 80, 140, 175, 215);
    const metrics = analyzeImageData(brightDay, 100, 80);

    const rec = generateZ50IIRecommendation(metrics, USER_PRIMARY_LENS, 'portrait', 'bokeh');
    const maxAllowed = getLensMaxApertureAtFocal(USER_PRIMARY_LENS, rec.focalLengthMm);
    expect(rec.focalLengthMm).toBe(95);
    expect(rec.equivFocalLengthMm).toBe(143);
    expect(rec.aperture).toBeGreaterThanOrEqual(maxAllowed);
    expect(rec.aperture).toBe(6.3);
  });

  it('uses widest 18mm f/3.5 on 18-140mm for low-light night scene in M mode', () => {
    const width = 100;
    const height = 80;
    const night = makeSolidImage(width, height, 12, 16, 26);
    for (let y = 20; y < 35; y++) {
      for (let x = 65; x < 85; x++) {
        const idx = (y * width + x) * 4;
        night[idx] = 245;
        night[idx + 1] = 60;
        night[idx + 2] = 180;
      }
    }
    const metrics = analyzeImageData(night, width, height);
    expect(metrics.lightingCondition).toBe('low_light');
    expect(metrics.detectedScene).toBe('night');

    const rec = generateZ50IIRecommendation(metrics, USER_PRIMARY_LENS, 'auto', 'balanced');
    expect(rec.mode).toBe('M');
    expect(rec.focalLengthMm).toBe(18);
    expect(rec.aperture).toBe(3.5);
    expect(rec.operationSteps.some((s) => s.controlId === 'picture_control_button')).toBe(true);
    expect(rec.operationSteps.some((s) => s.controlId === 'i_button')).toBe(true);
  });

  it('uses 105mm telephoto + S mode >= 1/1000s for action freeze_motion', () => {
    const brightScene = makeSolidImage(100, 80, 160, 175, 190);
    const metrics = analyzeImageData(brightScene, 100, 80);

    const rec = generateZ50IIRecommendation(metrics, USER_PRIMARY_LENS, 'action', 'freeze_motion');
    expect(rec.mode).toBe('S');
    expect(rec.focalLengthMm).toBe(105);
    expect(rec.shutterSeconds).toBeLessThanOrEqual(1 / 1000);
    expect(rec.focusMode).toBe('AF-C');
    expect(rec.afAreaMode).toContain('3D');
  });

  it('uses 18mm wide angle with horizon_low guide and f/8 sharpness for sky landscape', () => {
    const width = 100;
    const height = 80;
    const img = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        if (y < 40) {
          img[idx] = 85;
          img[idx + 1] = 170;
          img[idx + 2] = 240;
        } else {
          img[idx] = 45;
          img[idx + 1] = 135;
          img[idx + 2] = 55;
        }
        img[idx + 3] = 255;
      }
    }
    const metrics = analyzeImageData(img, width, height);
    expect(metrics.topSkyRatio).toBeGreaterThan(0.5);
    expect(metrics.detectedScene).toBe('landscape');

    const rec = generateZ50IIRecommendation(metrics, USER_PRIMARY_LENS, 'auto', 'sharp_all');
    expect(rec.focalLengthMm).toBe(18);
    expect(rec.equivFocalLengthMm).toBe(27);
    expect(rec.composition.guideType).toBe('horizon_low');
    expect(rec.aperture).toBeGreaterThanOrEqual(7.1);
    expect(rec.vrAdvice).toContain('5 档光学防抖');
  });
});
