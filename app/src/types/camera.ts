export type SceneCategory =
  | 'auto'
  | 'landscape'
  | 'portrait'
  | 'street'
  | 'architecture'
  | 'night'
  | 'food'
  | 'action'
  | 'backlight';

export type ShootingIntent =
  | 'balanced'
  | 'bokeh'
  | 'sharp_all'
  | 'freeze_motion'
  | 'cinematic'
  | 'low_light_clean';

export type ShootingMode = 'A' | 'S' | 'M' | 'P' | 'AUTO';

export type ControlView = 'top' | 'rear' | 'lens';

export type ControlId =
  | 'mode_dial'
  | 'photo_video_switch'
  | 'shutter_power'
  | 'sub_command_dial'
  | 'main_command_dial'
  | 'iso_button'
  | 'exp_comp_button'
  | 'picture_control_button'
  | 'movie_rec_button'
  | 'i_button'
  | 'drive_mode_button'
  | 'ael_afl_button'
  | 'menu_button'
  | 'multi_selector'
  | 'disp_button'
  | 'zoom_ring'
  | 'vr_switch';

export interface CameraControlSpec {
  id: ControlId;
  view: ControlView;
  nameZh: string;
  labelShort: string;
  locationZh: string;
  summaryZh: string;
  proTipZh: string;
  /** SVG normalized coordinates (0-400 x 0-240 viewBox) */
  x: number;
  y: number;
  highlightRadius: number;
}

export interface LensApertureStop {
  focalMm: number;
  maxAperture: number;
}

export interface NikonLens {
  id: string;
  name: string;
  shortName: string;
  minFocalMm: number;
  maxFocalMm: number;
  minAperture: number;
  /** Variable aperture curve; sorted ascending by focalMm */
  apertureCurve: LensApertureStop[];
  hasVR: boolean;
  vrStops: number;
  isPrime: boolean;
  weightGrams: number;
  tagZh: string;
  bestForZh: string;
}

export interface ImageAnalysisMetrics {
  width: number;
  height: number;
  aspectRatio: number;
  /** Average perceptual luminance 0..255 */
  avgBrightness: number;
  /** Estimated scene Exposure Value at ISO 100 (approx -2 to 16) */
  estimatedEv: number;
  /** Standard deviation of luminance (0..100) */
  contrastScore: number;
  /** Ratio of pixels near pure white (0..1) */
  highlightClipRatio: number;
  /** Ratio of pixels near pure black (0..1) */
  shadowClipRatio: number;
  /** Dynamic range spread in rough stops */
  dynamicRangeStops: number;
  /** Estimated color temperature in Kelvin (2600..9000) */
  colorTempKelvin: number;
  /** Average color saturation 0..1 */
  saturation: number;
  /** Sky/bright-upper-band ratio 0..1 */
  topSkyRatio: number;
  /** Green foliage ratio 0..1 */
  foliageRatio: number;
  /** Warm skin-tone central ratio 0..1 */
  skinToneRatio: number;
  /** Overall edge detail density 0..1 */
  edgeDensity: number;
  /** Horizontal vs vertical line dominance (-1 vertical .. +1 horizontal) */
  lineOrientationBias: number;
  /** Estimated horizon tilt angle in degrees (-12..+12) */
  horizonTiltDeg: number;
  /** Detected visual focal point (saliency centroid), normalized 0..1 */
  subjectPoint: { x: number; y: number };
  /** Estimated subject bounding box, normalized 0..1 */
  subjectBox: { x: number; y: number; w: number; h: number };
  /** 16-bin normalized luminance histogram */
  histogram: number[];
  /** Auto-detected scene classification */
  detectedScene: Exclude<SceneCategory, 'auto'>;
  detectedSceneConfidence: number;
  /** Lighting condition summary */
  lightingCondition: 'bright_sun' | 'daylight' | 'overcast' | 'golden_hour' | 'indoor' | 'low_light' | 'backlit';
  lightingLabelZh: string;
}

export type CompositionGuideType =
  | 'rule_of_thirds'
  | 'leading_lines'
  | 'symmetry'
  | 'golden_spiral'
  | 'center_portrait'
  | 'horizon_low'
  | 'horizon_high';

export interface CompositionPlan {
  guideType: CompositionGuideType;
  guideNameZh: string;
  headlineZh: string;
  /** Normalized target point where user should place the main subject (0..1) */
  targetAnchor: { x: number; y: number };
  /** Recommended crop frame on the phone photo (~24mm equiv) representing Z50 II focal length */
  cropFrame: {
    x: number;
    y: number;
    w: number;
    h: number;
    phoneEquivMm: number;
    z50DxFocalMm: number;
    z50EquivMm: number;
  };
  /** Step-by-step physical stance & framing advice */
  stanceTips: string[];
  /** Detected issue warnings from the phone photo */
  diagnostics: string[];
}

export interface OperationStep {
  id: string;
  order: number;
  titleZh: string;
  targetValue: string;
  controlId: ControlId;
  secondaryControlId?: ControlId;
  view: ControlView;
  actionZh: string;
  whyZh: string;
  dialDirection?: 'left' | 'right' | 'press' | 'hold_and_turn' | 'twist_lens';
}

export interface Z50IIRecommendation {
  cameraName: string;
  lens: NikonLens;
  scene: Exclude<SceneCategory, 'auto'>;
  sceneLabelZh: string;
  intent: ShootingIntent;
  mode: ShootingMode;
  modeNameZh: string;
  modeReasonZh: string;
  /** Physical focal length on Nikon Z50 II DX lens */
  focalLengthMm: number;
  /** 35mm full-frame equivalent focal length (x1.5) */
  equivFocalLengthMm: number;
  focalNoteZh: string;
  /** Exposure parameters */
  aperture: number;
  shutterSeconds: number;
  shutterLabel: string;
  iso: number;
  autoIsoRecommended: boolean;
  autoIsoMax: number;
  autoIsoMinShutter: string;
  exposureCompEv: number;
  /** Focus & Metering & Color */
  focusMode: 'AF-S' | 'AF-C' | 'MF';
  afAreaMode: string;
  subjectDetection: string;
  meteringMode: string;
  whiteBalance: string;
  pictureControl: string;
  pictureControlWhyZh: string;
  activeDLighting: '关闭' | '低' | '标准' | '高' | '自动';
  driveMode: string;
  vrAdvice: string;
  tripodRecommended: boolean;
  /** Composition & Hands-on Guide */
  composition: CompositionPlan;
  operationSteps: OperationStep[];
  proChecklist: string[];
  /** Optional AI semantic enrichment */
  aiEnhancedSummary?: string;
  aiExtraTips?: string[];
}

export interface VisionApiSettings {
  enabled: boolean;
  provider: 'openai_compat' | 'gemini';
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface SavedSpotRecord {
  id: string;
  timestamp: number;
  spotTitle: string;
  thumbnailDataUrl: string;
  sceneLabelZh: string;
  lensShortName: string;
  mode: ShootingMode;
  focalLengthMm: number;
  aperture: number;
  shutterLabel: string;
  iso: number;
  pictureControl: string;
  headlineZh: string;
}
