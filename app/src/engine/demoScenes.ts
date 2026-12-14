import type { SceneCategory } from '../types/camera';

export interface DemoSceneItem {
  id: string;
  title: string;
  subtitle: string;
  hintScene: Exclude<SceneCategory, 'auto'>;
  render: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

export const DEMO_SCENES: DemoSceneItem[] = [
  {
    id: 'sunset-lake',
    title: '黄昏湖畔日落',
    subtitle: '逆光暖调 · 湖面倒影',
    hintScene: 'backlight',
    render: (ctx, w, h) => {
      // Sunset sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, '#1e3a5f');
      sky.addColorStop(0.45, '#b45309');
      sky.addColorStop(0.82, '#f97316');
      sky.addColorStop(1, '#fde68a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.62);

      // Glowing sun near right third
      const sunX = w * 0.67;
      const sunY = h * 0.44;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, w * 0.28);
      sunGlow.addColorStop(0, '#ffffff');
      sunGlow.addColorStop(0.25, '#fef08a');
      sunGlow.addColorStop(0.65, 'rgba(249,115,22,0.35)');
      sunGlow.addColorStop(1, 'rgba(249,115,22,0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, w, h);

      // Distant mountain silhouette
      ctx.fillStyle = '#2d1e2f';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.62);
      ctx.lineTo(w * 0.18, h * 0.48);
      ctx.lineTo(w * 0.42, h * 0.56);
      ctx.lineTo(w * 0.72, h * 0.51);
      ctx.lineTo(w, h * 0.58);
      ctx.lineTo(w, h * 0.62);
      ctx.closePath();
      ctx.fill();

      // Lake reflection
      const water = ctx.createLinearGradient(0, h * 0.62, 0, h);
      water.addColorStop(0, '#c2410c');
      water.addColorStop(0.45, '#3b2439');
      water.addColorStop(1, '#0f172a');
      ctx.fillStyle = water;
      ctx.fillRect(0, h * 0.62, w, h * 0.38);

      // Shimmering sun reflection path
      for (let i = 0; i < 24; i++) {
        const ry = h * 0.64 + i * ((h * 0.34) / 24);
        const rw = 26 + i * 3.8;
        ctx.fillStyle = `rgba(254, 240, 138, ${Math.max(0.08, 0.75 - i * 0.025)})`;
        ctx.fillRect(sunX - rw / 2 + Math.sin(i * 1.4) * 6, ry, rw, 3);
      }

      // Foreground wooden pier leading lines on left
      ctx.fillStyle = '#141118';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.96);
      ctx.lineTo(w * 0.34, h * 0.67);
      ctx.lineTo(w * 0.43, h * 0.67);
      ctx.lineTo(w * 0.25, h);
      ctx.closePath();
      ctx.fill();
    },
  },
  {
    id: 'neon-night',
    title: '霓虹夜景街道',
    subtitle: '暗光高反差 · 赛博灯光',
    hintScene: 'night',
    render: (ctx, w, h) => {
      // Deep night sky
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#070b18');
      bg.addColorStop(0.55, '#111827');
      bg.addColorStop(1, '#090d16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Dark buildings left & right
      ctx.fillStyle = '#0e1320';
      ctx.fillRect(0, h * 0.08, w * 0.34, h * 0.72);
      ctx.fillRect(w * 0.66, h * 0.05, w * 0.34, h * 0.75);

      // Glowing neon signs
      const signs = [
        { x: w * 0.08, y: h * 0.24, sw: w * 0.2, sh: h * 0.14, color: '#ec4899' },
        { x: w * 0.14, y: h * 0.44, sw: w * 0.16, sh: h * 0.1, color: '#06b6d4' },
        { x: w * 0.7, y: h * 0.2, sw: w * 0.22, sh: h * 0.15, color: '#f59e0b' },
        { x: w * 0.72, y: h * 0.42, sw: w * 0.18, sh: h * 0.12, color: '#38bdf8' },
      ];
      for (const s of signs) {
        ctx.save();
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 28;
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x, s.y, s.sw, s.sh);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(s.x + 8, s.y + 10, s.sw - 16, 4);
        ctx.fillRect(s.x + 8, s.y + 22, s.sw * 0.6, 4);
        ctx.restore();
      }

      // Wet street perspective leading lines
      ctx.fillStyle = '#131b2e';
      ctx.beginPath();
      ctx.moveTo(w * 0.34, h * 0.72);
      ctx.lineTo(w * 0.66, h * 0.72);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Road lane stripes & neon reflections
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.72);
      ctx.lineTo(w * 0.5, h);
      ctx.stroke();

      const pinkRef = ctx.createRadialGradient(w * 0.28, h * 0.86, 5, w * 0.28, h * 0.86, 80);
      pinkRef.addColorStop(0, 'rgba(236,72,153,0.45)');
      pinkRef.addColorStop(1, 'rgba(236,72,153,0)');
      ctx.fillStyle = pinkRef;
      ctx.fillRect(0, h * 0.72, w, h * 0.28);

      const cyanRef = ctx.createRadialGradient(w * 0.72, h * 0.86, 5, w * 0.72, h * 0.86, 80);
      cyanRef.addColorStop(0, 'rgba(56,189,248,0.45)');
      cyanRef.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = cyanRef;
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
    },
  },
  {
    id: 'window-portrait',
    title: '窗边自然光人像',
    subtitle: '室内柔光 · 肤色质感',
    hintScene: 'portrait',
    render: (ctx, w, h) => {
      // Cozy indoor wall
      const wall = ctx.createLinearGradient(0, 0, w, h);
      wall.addColorStop(0, '#57534e');
      wall.addColorStop(0.5, '#44403c');
      wall.addColorStop(1, '#292524');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);

      // Soft bright window on left
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(w * 0.04, h * 0.08, w * 0.24, h * 0.62);
      ctx.strokeStyle = '#44403c';
      ctx.lineWidth = 6;
      ctx.strokeRect(w * 0.04, h * 0.08, w * 0.24, h * 0.62);

      // Soft light spill
      const light = ctx.createRadialGradient(w * 0.25, h * 0.35, 10, w * 0.45, h * 0.42, w * 0.55);
      light.addColorStop(0, 'rgba(255,250,240,0.45)');
      light.addColorStop(1, 'rgba(255,250,240,0)');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, w, h);

      // Stylized portrait silhouette with warm natural skin tones near right-center
      const px = w * 0.56;
      // Shoulders / jacket
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.ellipse(px, h * 0.88, w * 0.24, h * 0.26, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(px - w * 0.24, h * 0.88, w * 0.48, h * 0.2);

      // Neck & Face (warm skin tone)
      ctx.fillStyle = '#e2b194';
      ctx.fillRect(px - 18, h * 0.52, 36, h * 0.14);
      ctx.beginPath();
      ctx.ellipse(px, h * 0.41, w * 0.13, h * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hair
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.arc(px, h * 0.36, w * 0.145, Math.PI * 0.92, Math.PI * 2.08);
      ctx.fill();

      // Subtle green indoor plant in background right
      ctx.fillStyle = '#365314';
      ctx.beginPath();
      ctx.ellipse(w * 0.88, h * 0.58, 28, 60, -0.3, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'modern-arch',
    title: '现代极简建筑',
    subtitle: '垂直几何 · 蓝天高反差',
    hintScene: 'architecture',
    render: (ctx, w, h) => {
      // Crisp blue sky
      const sky = ctx.createLinearGradient(0, 0, w, h);
      sky.addColorStop(0, '#0369a1');
      sky.addColorStop(0.6, '#38bdf8');
      sky.addColorStop(1, '#bae6fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Main symmetrical glass tower
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(w * 0.22, h * 0.14, w * 0.56, h * 0.86);

      // Shaded right wing for geometric contrast
      ctx.fillStyle = '#475569';
      ctx.fillRect(w * 0.5, h * 0.14, w * 0.28, h * 0.86);

      // Strong vertical & horizontal architectural mullions
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 8; i++) {
        const x = w * 0.22 + (w * 0.56 * i) / 8;
        ctx.beginPath();
        ctx.moveTo(x, h * 0.14);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let j = 0; j <= 10; j++) {
        const y = h * 0.14 + (h * 0.86 * j) / 10;
        ctx.beginPath();
        ctx.moveTo(w * 0.22, y);
        ctx.lineTo(w * 0.78, y);
        ctx.stroke();
      }

      // Dramatic diagonal shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.moveTo(w * 0.22, h * 0.45);
      ctx.lineTo(w * 0.78, h * 0.22);
      ctx.lineTo(w * 0.78, h);
      ctx.lineTo(w * 0.22, h);
      ctx.closePath();
      ctx.fill();
    },
  },
  {
    id: 'cafe-coffee',
    title: '午后手冲咖啡',
    subtitle: '暖色桌面 · 静物特写',
    hintScene: 'food',
    render: (ctx, w, h) => {
      // Warm walnut wooden table
      const wood = ctx.createLinearGradient(0, 0, 0, h);
      wood.addColorStop(0, '#5c3a21');
      wood.addColorStop(0.5, '#784c2c');
      wood.addColorStop(1, '#432818');
      ctx.fillStyle = wood;
      ctx.fillRect(0, 0, w, h);

      // Soft wood grain lines
      ctx.strokeStyle = 'rgba(40, 20, 8, 0.25)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (h * i) / 16);
        ctx.lineTo(w, (h * i) / 16 + 8);
        ctx.stroke();
      }

      // Ceramic saucer & latte cup
      ctx.fillStyle = '#f5f5f4';
      ctx.beginPath();
      ctx.ellipse(w * 0.48, h * 0.56, w * 0.24, h * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e7e5e4';
      ctx.beginPath();
      ctx.ellipse(w * 0.48, h * 0.52, w * 0.16, h * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Espresso & latte art foam
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(w * 0.48, h * 0.51, w * 0.135, h * 0.082, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(w * 0.48, h * 0.51, w * 0.055, 0, Math.PI * 2);
      ctx.fill();

      // Golden croissant on plate top-right
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(w * 0.76, h * 0.34, w * 0.14, h * 0.08, -0.4, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'coastal-road',
    title: '晴朗山海公路',
    subtitle: '开阔风光 · 绿植与蓝天',
    hintScene: 'landscape',
    render: (ctx, w, h) => {
      // Bright daytime sky
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.52);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.7, '#7dd3fc');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.52);

      // Fluffy clouds
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(w * 0.25, h * 0.22, 34, 0, Math.PI * 2);
      ctx.arc(w * 0.33, h * 0.2, 42, 0, Math.PI * 2);
      ctx.arc(w * 0.42, h * 0.23, 30, 0, Math.PI * 2);
      ctx.fill();

      // Deep ocean right
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(w * 0.48, h * 0.5, w * 0.52, h * 0.5);

      // Green coastal hillside left
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.38);
      ctx.quadraticCurveTo(w * 0.32, h * 0.42, w * 0.56, h * 0.52);
      ctx.lineTo(w * 0.45, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Sweeping asphalt road leading line
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(w * 0.54, h * 0.52);
      ctx.lineTo(w * 0.62, h * 0.52);
      ctx.lineTo(w * 0.92, h);
      ctx.lineTo(w * 0.24, h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 12]);
      ctx.beginPath();
      ctx.moveTo(w * 0.58, h * 0.52);
      ctx.lineTo(w * 0.58, h);
      ctx.stroke();
      ctx.setLineDash([]);
    },
  },
];

export function renderDemoSceneToDataUrl(sceneId: string, width = 720, height = 540): string {
  const item = DEMO_SCENES.find((s) => s.id === sceneId) || DEMO_SCENES[0];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  item.render(ctx, width, height);
  return canvas.toDataURL('image/jpeg', 0.9);
}
