import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Camera, ChevronDown, ChevronUp, Eye, Layers, RotateCw } from 'lucide-react';
import {
  CATALOG_PRODUCTS,
  CATEGORY_INFO,
  KitchenLayout,
  Language,
  MaterialId,
  MATERIALS,
  ProductCategory,
} from '../data/catalogData';

interface Showroom3DProps {
  category: ProductCategory;
  layout: KitchenLayout;
  material: MaterialId;
  lang: Language;
  theme?: 'light' | 'dark';
  onCategoryChange: (category: ProductCategory) => void;
  onLayoutChange: (layout: KitchenLayout) => void;
  onMaterialChange: (material: MaterialId) => void;
  onOrderFrom3D: (category: ProductCategory, layout: KitchenLayout, material: MaterialId) => void;
}

type ViewDimension = '3d' | '2d-plan' | '2d-elevation' | 'photo';
type CameraPreset = 'hero' | 'front' | 'top' | 'detail';
type CabinetColorId = 'alabaster' | 'cashmere' | 'sage' | 'navy' | 'charcoal' | 'walnut';

interface CabinetColorSpec {
  id: CabinetColorId;
  hex: string;
  nameEn: string;
  nameAm: string;
}

const CABINET_COLORS: CabinetColorSpec[] = [
  { id: 'alabaster', hex: '#EAE3D5', nameEn: 'Alabaster', nameAm: 'ክሬም' },
  { id: 'cashmere', hex: '#C6BEB1', nameEn: 'Cashmere', nameAm: 'ካሽሚር' },
  { id: 'sage', hex: '#687864', nameEn: 'Sage Olive', nameAm: 'አረንጓዴ' },
  { id: 'navy', hex: '#26364A', nameEn: 'Midnight Navy', nameAm: 'ሰማያዊ' },
  { id: 'charcoal', hex: '#303236', nameEn: 'Charcoal', nameAm: 'ግራጫ' },
  { id: 'walnut', hex: '#543A2B', nameEn: 'Cocoa Walnut', nameAm: 'ቡናማ' },
];

interface ModuleSpec {
  id: string;
  titleEn: string;
  titleAm: string;
  specEn: string;
  specAm: string;
}

const MODULE_SPECS: Record<string, ModuleSpec> = {
  // Kitchen Modules
  'oven-tower': {
    id: 'oven-tower',
    titleEn: 'Tall Double-Oven & Pantry Tower',
    titleAm: 'የምድጃ እና የፓንትሪ ማማ',
    specEn: '2600mm full-height housing · Built-in oven + microwave bay · Deep lower pantry storage',
    specAm: '2600ሚሜ ሙሉ ቁመት · የምድጃ እና የማይክሮዌቭ ቦታ · የታችኛው ማከማቻ',
  },
  'oak-niche': {
    id: 'oak-niche',
    titleEn: 'Recessed Honey Oak LED Niche',
    titleAm: 'የኦክ እንጨት ኤልኢዲ መደርደሪያ',
    specEn: 'Natural Honey Oak veneer · Integrated 3000K recessed warm LED channel · Open display bay',
    specAm: 'ተፈጥሯዊ የኦክ እንጨት · 3000K ሞቅ ያለ ኤልኢዲ መብራት',
  },
  'glass-upper': {
    id: 'glass-upper',
    titleEn: 'Black-Framed Smoked Glass Uppers',
    titleAm: 'ጥቁር ፍሬም ያለው የመስታወት ካቢኔት',
    specEn: 'Anodized matte black aluminum frame · Smoked tempered glass · Internal oak shelving & LEDs',
    specAm: 'ጥቁር አሉሚኒየም ፍሬም · የጠነከረ መስታወት · የውስጥ ኦክ መደርደሪያ',
  },
  'sink-bay': {
    id: 'sink-bay',
    titleEn: 'Undermount Sink & Plumbing Clearance',
    titleAm: 'የሲንክ እና የቧንቧ ማስተካከያ',
    specEn: 'Moisture-protected carcass · Dedicated trap clearance · Matte black architectural gooseneck tap',
    specAm: 'እርጥበት መከላከያ መዋቅር · ለቧንቧ የተዘጋጀ ክፍት ቦታ',
  },
  'deep-drawers': {
    id: 'deep-drawers',
    titleEn: 'Soft-Close Deep Pot Drawers',
    titleAm: 'ጥልቅ የድስት መሳቢያዎች',
    specEn: 'Handleless Gola aluminum channel · Full-extension heavy-duty runners · Oak cutlery tray',
    specAm: 'እጀታ አልባ መክፈቻ · ሙሉ በሙሉ የሚወጡ ጠንካራ መሳቢያዎች',
  },
  'corner-carousel': {
    id: 'corner-carousel',
    titleEn: '360° Blind-Corner Carousel',
    titleAm: '360° የሚሽከረከር የማዕዘን ማከማቻ',
    specEn: 'Two-tier 360° rotating kidney/round trays · Zero wasted corner volume in L & U layouts',
    specAm: 'ባለ ሁለት ደረጃ 360° ተሽከርካሪ · በማዕዘን ላይ ምንም ቦታ አያባክንም',
  },
  // Walk-in Closet Modules
  'closet-glass-bay': {
    id: 'closet-glass-bay',
    titleEn: 'Smoked Glass Hanging Wardrobe',
    titleAm: 'የመስታወት ልብስ ማንጠልጠያ',
    specEn: 'Black aluminum frame · Integrated LED hanging rail · Full-length coat & suit storage',
    specAm: 'ጥቁር ፍሬም የመስታወት በር · ኤልኢዲ መስቀያ ዘንግ · ለሙሉ ልብሶች',
  },
  'closet-oak-niche': {
    id: 'closet-oak-niche',
    titleEn: 'Honey Oak Display & Footwear Bays',
    titleAm: 'የኦክ እንጨት ቦርሳ እና ጫማ መደርደሪያ',
    specEn: 'Warm 3000K recessed shelf lighting · Angled shoe tiers & handbag cubbies',
    specAm: '3000K ኤልኢዲ መብራት · ለቦርሳ እና ለጫማ የተዘጋጁ መደርደሪያዎች',
  },
  'closet-island': {
    id: 'closet-island',
    titleEn: 'Dressing Island & Velvet Organizers',
    titleAm: 'የመሀል አይላንድ እና የጌጣጌጥ መሳቢያ',
    specEn: 'Glass-top accessory viewing tray · Pull-out watch, tie & jewelry compartments',
    specAm: 'የመስታወት አናት · ለሰዓት እና ለጌጣጌጥ የተከፋፈሉ መሳቢያዎች',
  },
  'closet-tall-wardrobe': {
    id: 'closet-tall-wardrobe',
    titleEn: 'Ceiling-Fit Linen Wardrobes',
    titleAm: 'ሙሉ ቁመት ያለው ቁምሳጥን',
    specEn: '2600mm floor-to-ceiling joinery · Soft-close hinges · Upper luggage & bedding bays',
    specAm: '2600ሚሜ ሙሉ ቁመት · ለስላሳ የሚዘጉ በሮች · የላይኛው ማከማቻ',
  },
  // TV Unit Modules
  'tv-fluted-wall': {
    id: 'tv-fluted-wall',
    titleEn: 'Fluted Honey Oak Feature Wall',
    titleAm: 'የተቀረጸ የኦክ እንጨት ግድግዳ',
    specEn: 'Vertical precision-milled oak slats · Warm perimeter 3000K LED halo backlight',
    specAm: 'ቀጥተኛ የኦክ እንጨት ሰሌዳዎች · 3000K የጀርባ ኤልኢዲ መብራት',
  },
  'tv-console-drawers': {
    id: 'tv-console-drawers',
    titleEn: 'Floating Console & Cable Routing',
    titleAm: 'ተንሳፋፊ ኮንሶል እና የኬብል መደበቂያ',
    specEn: 'Handleless soft-close drawers · Concealed HDMI/power channels · Vented AV bays',
    specAm: 'እጀታ አልባ መሳቢያዎች · የተደበቀ የኤሌክትሪክ ገመድ ማስተላለፊያ',
  },
  'tv-glass-vitrine': {
    id: 'tv-glass-vitrine',
    titleEn: 'Illuminated Living Room Vitrine',
    titleAm: 'በብርሃን የደመቀ የሳሎን መስታወት ካቢኔት',
    specEn: 'Black-framed smoked glass tower · Honey Oak shelves with integrated display lighting',
    specAm: 'ጥቁር ፍሬም ያለው የመስታወት ካቢኔት · የኦክ እንጨት መደርደሪያ',
  },
  // Open Bar Modules
  'bar-bottle-niche': {
    id: 'bar-bottle-niche',
    titleEn: 'Illuminated Oak Bottle & Decanter Gallery',
    titleAm: 'የኦክ እንጨት የመጠጥ ማሳያ ክፍል',
    specEn: 'Recessed warm LED bottle ledges · Honey Oak architectural back wall framing',
    specAm: 'ሞቅ ያለ ኤልኢዲ መብራት ያለው የጠርሙስ እና የብርጭቆ ማሳያ',
  },
  'bar-stemware-upper': {
    id: 'bar-stemware-upper',
    titleEn: 'Black-Framed Stemware Vitrines',
    titleAm: 'የብርጭቆ መስቀያ እና የመስታወት ካቢኔት',
    specEn: 'Smoked tempered glass doors · Integrated wine-glass rails · Oak interior shelving',
    specAm: 'ጥቁር ፍሬም የመስታወት በሮች · የወይን ብርጭቆ መስቀያ ሀዲድ',
  },
  'bar-island-counter': {
    id: 'bar-island-counter',
    titleEn: 'Hosting Bar Island & Bottle Drawers',
    titleAm: 'የመስተንግዶ ባር አይላንድ እና መሳቢያ',
    specEn: '1040mm hosting height · Deep pull-out bottle dividers · Matching Honey Oak bar stools',
    specAm: '1040ሚሜ የባር ቁመት · ጥልቅ የጠርሙስ መሳቢያዎች · የኦክ ወንበሮች',
  },
};

// Pre-allocated scratch math helpers (Zero GC inside render loop)
const _targetCamPos = new THREE.Vector3();
const _targetCtrlPos = new THREE.Vector3();

function createWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#B88754';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) {
    const y = (i / 240) * 512;
    const alpha = 0.04 + (i % 7) * 0.015;
    ctx.strokeStyle = i % 2 === 0 ? `rgba(82, 52, 24, ${alpha})` : `rgba(220, 178, 130, ${alpha})`;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + Math.sin(i) * 6, 340, y - Math.cos(i) * 6, 512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createStoneTexture(dark = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = dark ? '#201F1D' : '#DFD8CC';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 22; i++) {
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(130,115,98,0.12)';
    ctx.lineWidth = 1 + (i % 2);
    ctx.beginPath();
    let x = (i * 37) % 512;
    let y = 0;
    ctx.moveTo(x, y);
    for (let s = 1; s <= 6; s++) {
      x += Math.sin(i + s * 1.4) * 45;
      y = (s / 6) * 512;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createFloorTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#EAE5DC';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(180, 172, 160, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function createTvScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 288);
  sky.addColorStop(0, '#1D2939');
  sky.addColorStop(0.48, '#7A4E3B');
  sky.addColorStop(0.75, '#D49A64');
  sky.addColorStop(1, '#26211D');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 288);

  // Minimalist highland silhouette layers
  ctx.fillStyle = 'rgba(46, 34, 28, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.quadraticCurveTo(130, 140, 260, 185);
  ctx.quadraticCurveTo(380, 220, 512, 165);
  ctx.lineTo(512, 288);
  ctx.lineTo(0, 288);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(20, 17, 15, 0.9)';
  ctx.beginPath();
  ctx.moveTo(0, 238);
  ctx.quadraticCurveTo(170, 200, 320, 232);
  ctx.quadraticCurveTo(430, 250, 512, 218);
  ctx.lineTo(512, 288);
  ctx.lineTo(0, 288);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRugTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#D9D0C1';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle woven grain
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(130, 118, 102, 0.14)' : 'rgba(255, 252, 245, 0.16)';
    ctx.fillRect(0, y, 512, 2);
  }
  // Architectural border & terracotta/charcoal accent lines
  ctx.strokeStyle = '#6E5A49';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.strokeStyle = '#A85C3A';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 440, 440);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Showroom3D: React.FC<Showroom3DProps> = ({
  category,
  layout,
  material,
  lang,
  theme = 'light',
  onCategoryChange,
  onLayoutChange,
  onMaterialChange,
  onOrderFrom3D,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [viewDim, setViewDim] = useState<ViewDimension>('3d');
  const [interiorOpen, setInteriorOpen] = useState<number>(0); // 0..100
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [selectedModule, setSelectedModule] = useState<ModuleSpec | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPreset>('hero');
  const [cabinetColor, setCabinetColor] = useState<CabinetColorId>('alabaster');
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  // Imperative Three.js refs
  const categoryRef = useRef<ProductCategory>(category);
  const layoutRef = useRef<KitchenLayout>(layout);
  const materialRef = useRef<MaterialId>(material);
  const cabinetColorRef = useRef<CabinetColorId>('alabaster');
  const themeRef = useRef<'light' | 'dark'>(theme);
  const viewDimRef = useRef<ViewDimension>('3d');
  const openTargetRef = useRef<number>(0);
  const autoSpinRef = useRef<boolean>(false);
  const cameraPresetTargetRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    ctrl: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(3.4, 2.2, 4.4),
    ctrl: new THREE.Vector3(0, 1.15, 0),
  });

  const rebuildSceneRef = useRef<(() => void) | null>(null);
  const updateMaterialsRef = useRef<(() => void) | null>(null);
  const updateStudioThemeRef = useRef<(() => void) | null>(null);
  const switchDimensionRef = useRef<((dim: ViewDimension) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  const handleDimensionSwitch = (dim: ViewDimension) => {
    setViewDim(dim);
    viewDimRef.current = dim;
    if (dim !== '3d' && autoSpin) {
      setAutoSpin(false);
      autoSpinRef.current = false;
    }
    if (dim !== 'photo') {
      switchDimensionRef.current?.(dim);
      requestRenderRef.current?.();
    }
  };

  const applyCameraPreset = (preset: CameraPreset) => {
    if (viewDimRef.current !== '3d') {
      handleDimensionSwitch('3d');
    }
    setActivePreset(preset);
    const cat = categoryRef.current;
    const l = layoutRef.current;

    if (preset === 'hero') {
      if (cat === 'kitchen') {
        _targetCamPos.set(l === 'straight' ? 2.4 : 3.5, 2.15, l === 'straight' ? 4.3 : 4.5);
        _targetCtrlPos.set(0, 1.15, l === 'straight' ? -0.3 : 0.1);
      } else if (cat === 'closet') {
        _targetCamPos.set(2.9, 2.05, 4.5);
        _targetCtrlPos.set(0, 1.15, 0.1);
      } else if (cat === 'tv-unit') {
        _targetCamPos.set(2.4, 1.75, 4.2);
        _targetCtrlPos.set(0, 1.15, -0.2);
      } else {
        _targetCamPos.set(2.8, 1.95, 4.3);
        _targetCtrlPos.set(0, 1.15, 0.1);
      }
    } else if (preset === 'front') {
      _targetCamPos.set(0, 1.45, 4.9);
      _targetCtrlPos.set(0, 1.2, -0.2);
    } else if (preset === 'top') {
      _targetCamPos.set(0.01, 5.4, 1.9);
      _targetCtrlPos.set(0, 0.8, 0.1);
    } else {
      _targetCamPos.set(1.45, 1.35, 2.35);
      _targetCtrlPos.set(0.1, 0.95, -0.3);
    }
    cameraPresetTargetRef.current.pos.copy(_targetCamPos);
    cameraPresetTargetRef.current.ctrl.copy(_targetCtrlPos);
    cameraPresetTargetRef.current.active = true;
    requestRenderRef.current?.();
  };

  useEffect(() => {
    categoryRef.current = category;
    setSelectedModule(null);
    rebuildSceneRef.current?.();
    if (viewDimRef.current === '3d') {
      applyCameraPreset('hero');
    } else {
      switchDimensionRef.current?.(viewDimRef.current);
    }
    requestRenderRef.current?.();
  }, [category]);

  useEffect(() => {
    layoutRef.current = layout;
    rebuildSceneRef.current?.();
    requestRenderRef.current?.();
  }, [layout]);

  useEffect(() => {
    materialRef.current = material;
    updateMaterialsRef.current?.();
    rebuildSceneRef.current?.();
    requestRenderRef.current?.();
  }, [material]);

  useEffect(() => {
    cabinetColorRef.current = cabinetColor;
    updateMaterialsRef.current?.();
    requestRenderRef.current?.();
  }, [cabinetColor]);

  useEffect(() => {
    openTargetRef.current = interiorOpen / 100;
    requestRenderRef.current?.();
  }, [interiorOpen]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    requestRenderRef.current?.();
  }, [autoSpin]);

  useEffect(() => {
    themeRef.current = theme;
    updateStudioThemeRef.current?.();
    requestRenderRef.current?.();
  }, [theme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 560;
    const aspect = width / height;

    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const initialBg = themeRef.current === 'dark' ? '#221914' : '#EFECE6';
    scene.background = new THREE.Color(initialBg);
    scene.fog = new THREE.Fog(initialBg, 12, 28);

    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      pmremGenerator.dispose();
    } catch {
      // Fall back to direct hemisphere + directional lights on constrained GPUs
    }

    // 1. 3D Perspective Camera + Controls
    const perspCamera = new THREE.PerspectiveCamera(42, aspect, 0.1, 60);
    perspCamera.position.set(3.2, 2.15, 4.4);

    const perspControls = new OrbitControls(perspCamera, renderer.domElement);
    perspControls.target.set(0, 1.15, 0);
    perspControls.enableDamping = !isSoftwareGl;
    perspControls.dampingFactor = 0.07;
    perspControls.minDistance = 2.0;
    perspControls.maxDistance = 9.5;
    perspControls.maxPolarAngle = Math.PI / 2 - 0.04;
    perspControls.update();

    perspControls.addEventListener('start', () => {
      cameraPresetTargetRef.current.active = false;
      if (autoSpinRef.current) {
        autoSpinRef.current = false;
        setAutoSpin(false);
      }
    });

    // 2. 2D Orthographic Camera + Controls (for true 2D CAD Plan & Front Elevation inside Three.js)
    const frustumH = 3.8;
    const orthoCamera = new THREE.OrthographicCamera(
      (-frustumH * aspect) / 2,
      (frustumH * aspect) / 2,
      frustumH / 2,
      -frustumH / 2,
      0.1,
      40
    );
    orthoCamera.position.set(0, 9, 0.001);
    orthoCamera.lookAt(0, 0, 0);

    const orthoControls = new OrbitControls(orthoCamera, renderer.domElement);
    orthoControls.enableRotate = false; // Strict 2D pan & zoom!
    orthoControls.screenSpacePanning = true;
    orthoControls.enableDamping = !isSoftwareGl;
    orthoControls.dampingFactor = 0.08;
    orthoControls.minZoom = 0.55;
    orthoControls.maxZoom = 3.2;
    orthoControls.enabled = false;

    let activeCamera: THREE.PerspectiveCamera | THREE.OrthographicCamera = perspCamera;

    // 2D Architectural Grid Helper (shown only in 2D Plan & Elevation modes)
    const cadPlanGrid = new THREE.GridHelper(8, 16, '#C49A6C', '#D6D0C5');
    cadPlanGrid.position.y = 0.004;
    cadPlanGrid.visible = false;
    scene.add(cadPlanGrid);

    const cadElevGrid = new THREE.GridHelper(8, 16, '#C49A6C', '#D6D0C5');
    cadElevGrid.rotation.x = Math.PI / 2;
    cadElevGrid.position.set(0, 1.4, -1.06);
    cadElevGrid.visible = false;
    scene.add(cadElevGrid);

    switchDimensionRef.current = (dim: ViewDimension) => {
      if (dim === 'photo') return;
      if (dim === '3d') {
        activeCamera = perspCamera;
        perspControls.enabled = true;
        orthoControls.enabled = false;
        cadPlanGrid.visible = false;
        cadElevGrid.visible = false;
        const bgHex = themeRef.current === 'dark' ? '#221914' : '#EFECE6';
        scene.fog = new THREE.Fog(bgHex, 12, 28);
      } else if (dim === '2d-plan') {
        activeCamera = orthoCamera;
        perspControls.enabled = false;
        orthoControls.enabled = true;
        orthoCamera.zoom = 0.88;
        orthoCamera.position.set(0, 10, 0.2);
        orthoControls.target.set(0, 0, 0.2);
        orthoCamera.up.set(0, 0, -1);
        orthoCamera.updateProjectionMatrix();
        orthoControls.update();
        cadPlanGrid.visible = true;
        cadElevGrid.visible = false;
        scene.fog = null;
      } else {
        // 2D Front Architectural Elevation
        activeCamera = orthoCamera;
        perspControls.enabled = false;
        orthoControls.enabled = true;
        orthoCamera.zoom = 0.96;
        orthoCamera.position.set(0.1, 1.38, 10);
        orthoControls.target.set(0.1, 1.38, 0);
        orthoCamera.up.set(0, 1, 0);
        orthoCamera.updateProjectionMatrix();
        orthoControls.update();
        cadPlanGrid.visible = false;
        cadElevGrid.visible = true;
        scene.fog = null;
      }
    };

    // Three-point warm/cool studio lighting
    const hemiLight = new THREE.HemisphereLight('#F7F5F0', '#CFC7BA', 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3E0', 1.6);
    keyLight.position.set(4.5, 6.2, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#DCE4F2', 0.55);
    rimLight.position.set(-4.5, 3.8, -4.0);
    scene.add(rimLight);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const oakTex = createWoodTexture();
    oakTex.anisotropy = maxAniso;
    const stoneLightTex = createStoneTexture(false);
    stoneLightTex.anisotropy = maxAniso;
    const stoneDarkTex = createStoneTexture(true);
    stoneDarkTex.anisotropy = maxAniso;
    const floorTex = createFloorTileTexture();
    floorTex.anisotropy = maxAniso;
    const tvScreenTex = createTvScreenTexture();
    tvScreenTex.anisotropy = maxAniso;
    const rugTex = createRugTexture();
    rugTex.anisotropy = maxAniso;

    // Grounded Showroom Floor & Architectural Ring
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: themeRef.current === 'dark' ? '#D6C8B6' : '#FFFFFF',
      roughness: 0.55,
      metalness: 0.04,
    });
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(9, 64), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const ringMat = new THREE.MeshStandardMaterial({
      color: themeRef.current === 'dark' ? '#3E3026' : '#DFD8CC',
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const stageRing = new THREE.Mesh(new THREE.RingGeometry(2.85, 2.9, 72), ringMat);
    stageRing.rotation.x = -Math.PI / 2;
    stageRing.position.y = 0.002;
    scene.add(stageRing);

    updateStudioThemeRef.current = () => {
      const isDark = themeRef.current === 'dark';
      const bgHex = isDark ? '#221914' : '#EFECE6';
      (scene.background as THREE.Color).set(bgHex);
      if (viewDimRef.current === '3d') {
        scene.fog = new THREE.Fog(bgHex, 12, 28);
      }
      ringMat.color.set(isDark ? '#3E3026' : '#DFD8CC');
      floorMat.color.set(isDark ? '#D6C8B6' : '#FFFFFF');
    };

    // Shared PBR Material Library
    const frontMat = new THREE.MeshPhysicalMaterial({
      color: '#EAE3D5',
      roughness: 0.42,
      metalness: 0.02,
      clearcoat: 0.15,
      clearcoatRoughness: 0.3,
    });
    const carcassMat = new THREE.MeshStandardMaterial({
      color: '#F5F3EE',
      roughness: 0.65,
      metalness: 0.02,
    });
    const oakMat = new THREE.MeshStandardMaterial({
      map: oakTex,
      roughness: 0.55,
      metalness: 0.02,
    });
    const counterMat = new THREE.MeshStandardMaterial({
      map: stoneDarkTex,
      roughness: 0.28,
      metalness: 0.08,
    });
    const backsplashMat = new THREE.MeshStandardMaterial({
      map: stoneLightTex,
      roughness: 0.4,
      metalness: 0.03,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: '#1C1C1C',
      roughness: 0.35,
      metalness: 0.85,
    });
    const applianceGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#1A1C1E',
      roughness: 0.12,
      metalness: 0.2,
      clearcoat: 1.0,
    });
    const displayGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#2A2520',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: isSoftwareGl ? 0.35 : 0.42,
      depthWrite: false,
    });
    const ledStripMat = new THREE.MeshStandardMaterial({
      color: '#FFE0B2',
      emissive: '#FFBE73',
      emissiveIntensity: 1.8,
      roughness: 0.3,
    });

    // Realistic Multi-Color Architectural Accents & Props
    const terracottaMat = new THREE.MeshStandardMaterial({
      color: '#B55B3B',
      roughness: 0.76,
      metalness: 0.02,
    });
    const foliageMat = new THREE.MeshStandardMaterial({
      color: '#3D5E3A',
      roughness: 0.58,
      metalness: 0.02,
    });
    const navyFabricMat = new THREE.MeshStandardMaterial({
      color: '#26384F',
      roughness: 0.86,
      metalness: 0.02,
    });
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: '#225941',
      roughness: 0.32,
      metalness: 0.06,
    });
    const amberGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#8D491B',
      roughness: 0.15,
      metalness: 0.05,
      clearcoat: 0.85,
    });
    const rubyGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#5C1822',
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.85,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#C79F62',
      roughness: 0.26,
      metalness: 0.86,
    });
    const cognacLeatherMat = new THREE.MeshStandardMaterial({
      color: '#8E4E28',
      roughness: 0.54,
      metalness: 0.04,
    });
    const citrusMat = new THREE.MeshStandardMaterial({
      color: '#D97B27',
      roughness: 0.48,
      metalness: 0.02,
    });
    const ceramicCreamMat = new THREE.MeshStandardMaterial({
      color: '#F3EFE7',
      roughness: 0.25,
      metalness: 0.03,
    });
    const velvetGreenMat = new THREE.MeshStandardMaterial({
      color: '#2B3E35',
      roughness: 0.92,
      metalness: 0.0,
    });
    const tvScreenMat = new THREE.MeshStandardMaterial({
      map: tvScreenTex,
      emissive: '#FFFFFF',
      emissiveMap: tvScreenTex,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.1,
    });
    const rugMat = new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.92,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const updateMaterialPbr = () => {
      const matId = materialRef.current;
      const colorSpec =
        CABINET_COLORS.find((c) => c.id === cabinetColorRef.current) || CABINET_COLORS[0];

      frontMat.color.set(colorSpec.hex);

      if (matId === 'uv-gloss') {
        frontMat.roughness = 0.08;
        frontMat.clearcoat = 1.0;
        frontMat.clearcoatRoughness = 0.06;
      } else if (matId === 'matt-uv') {
        frontMat.roughness = 0.84;
        frontMat.clearcoat = 0.0;
      } else {
        frontMat.roughness = 0.42;
        frontMat.clearcoat = 0.18;
        frontMat.clearcoatRoughness = 0.4;
      }
      frontMat.needsUpdate = true;
    };
    updateMaterialsRef.current = updateMaterialPbr;
    updateMaterialPbr();

    const kitchenRoot = new THREE.Group();
    scene.add(kitchenRoot);

    interface AnimatedDoor {
      pivot: THREE.Object3D;
      openAngle: number;
    }
    interface AnimatedDrawer {
      group: THREE.Object3D;
      baseZ: number;
      baseX: number;
      slideDir: [number, number];
      dist: number;
    }

    let animatedDoors: AnimatedDoor[] = [];
    let animatedDrawers: AnimatedDrawer[] = [];
    let carouselMeshes: THREE.Object3D[] = [];
    let clickableTargets: THREE.Object3D[] = [];

    const registerClickable = (obj: THREE.Object3D, moduleId: string) => {
      obj.userData.moduleId = moduleId;
      obj.layers.enable(1);
      obj.traverse((child) => {
        child.userData.moduleId = moduleId;
        child.layers.enable(1);
      });
      clickableTargets.push(obj);
    };

    const addBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
      cast = true
    ) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = cast;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    const buildCabinetBoxWithDoor = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      doorDir: 'left' | 'right' | 'glass-left' | 'glass-right',
      hasInnerShelf = true,
      moduleId?: string
    ) => {
      const unit = new THREE.Group();
      unit.position.set(x, y, z);
      parent.add(unit);

      const t = 0.022;
      addBox(unit, w, h, t, 0, 0, -d / 2 + t / 2, carcassMat);
      addBox(unit, t, h, d - t, -w / 2 + t / 2, 0, t / 2, carcassMat);
      addBox(unit, t, h, d - t, w / 2 - t / 2, 0, t / 2, carcassMat);
      addBox(unit, w - 2 * t, t, d - t, 0, h / 2 - t / 2, t / 2, carcassMat);
      addBox(unit, w - 2 * t, t, d - t, 0, -h / 2 + t / 2, t / 2, carcassMat);
      if (hasInnerShelf) {
        addBox(unit, w - 2 * t, t * 0.8, d - 0.05, 0, 0, 0, carcassMat);
      }

      const isLeft = doorDir === 'left' || doorDir === 'glass-left';
      const isGlass = doorDir === 'glass-left' || doorDir === 'glass-right';
      const pivot = new THREE.Group();
      pivot.position.set(isLeft ? -w / 2 + 0.005 : w / 2 - 0.005, 0, d / 2 + 0.01);
      unit.add(pivot);

      const doorW = w - 0.006;
      const doorH = h - 0.006;
      if (isGlass) {
        const frame = 0.024;
        const dx = isLeft ? doorW / 2 : -doorW / 2;
        addBox(pivot, doorW, frame, 0.018, dx, doorH / 2 - frame / 2, 0, darkMetalMat);
        addBox(pivot, doorW, frame, 0.018, dx, -doorH / 2 + frame / 2, 0, darkMetalMat);
        addBox(pivot, frame, doorH, 0.018, dx - doorW / 2 + frame / 2, 0, 0, darkMetalMat);
        addBox(pivot, frame, doorH, 0.018, dx + doorW / 2 - frame / 2, 0, 0, darkMetalMat);
        const glassPane = addBox(
          pivot,
          doorW - frame * 2,
          doorH - frame * 2,
          0.006,
          dx,
          0,
          0,
          displayGlassMat,
          false
        );
        glassPane.renderOrder = 5;
      } else {
        addBox(pivot, doorW, doorH, 0.018, isLeft ? doorW / 2 : -doorW / 2, 0, 0, frontMat);
      }

      animatedDoors.push({
        pivot,
        openAngle: isLeft ? -Math.PI * 0.56 : Math.PI * 0.56,
      });

      if (moduleId) registerClickable(unit, moduleId);
      return unit;
    };

    const buildDrawerBay = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      slideDir: [number, number] = [0, 1],
      moduleId = 'deep-drawers'
    ) => {
      const unit = new THREE.Group();
      unit.position.set(x, y, z);
      parent.add(unit);

      const t = 0.022;
      addBox(unit, w, h, t, 0, 0, -d / 2 + t / 2, carcassMat);
      addBox(unit, t, h, d - t, -w / 2 + t / 2, 0, t / 2, carcassMat);
      addBox(unit, t, h, d - t, w / 2 - t / 2, 0, t / 2, carcassMat);
      addBox(unit, w - 2 * t, t, d - t, 0, -h / 2 + t / 2, t / 2, carcassMat);

      const drawerH = (h - 0.03) / 2;
      [0.25, -0.25].forEach((offsetSign, idx) => {
        const dGroup = new THREE.Group();
        dGroup.position.set(0, offsetSign * h, 0);
        unit.add(dGroup);
        addBox(dGroup, w - 0.06, drawerH * 0.65, d - 0.06, 0, -0.02, 0, idx === 0 ? oakMat : carcassMat);
        addBox(dGroup, w - 0.008, drawerH - 0.008, 0.018, 0, 0, d / 2 + 0.01, frontMat);
        addBox(dGroup, w - 0.01, 0.015, 0.012, 0, drawerH / 2 - 0.008, d / 2 + 0.005, darkMetalMat);

        animatedDrawers.push({
          group: dGroup,
          baseZ: 0,
          baseX: 0,
          slideDir,
          dist: idx === 0 ? 0.34 : 0.24,
        });
      });

      registerClickable(unit, moduleId);
      return unit;
    };

    const buildClosetScene = (isMixed: boolean) => {
      // Architectural backdrop wall
      addBox(
        kitchenRoot,
        4.4,
        2.75,
        0.12,
        0,
        1.375,
        -0.98,
        new THREE.MeshStandardMaterial({ color: '#E2DDD5', roughness: 0.85 })
      );

      // Left Full-Height Cream Wardrobe Column (upper & lower hanging bays)
      buildCabinetBoxWithDoor(
        kitchenRoot,
        0.78,
        2.48,
        0.6,
        -1.52,
        1.24,
        -0.6,
        'left',
        true,
        'closet-tall-wardrobe'
      );

      // Smoked Glass Illuminated Hanging Bay (Double Doors)
      const glassBayLeft = buildCabinetBoxWithDoor(
        kitchenRoot,
        0.64,
        1.82,
        0.6,
        -0.78,
        1.57,
        -0.6,
        isMixed ? 'glass-left' : 'left',
        false,
        'closet-glass-bay'
      );
      const glassBayRight = buildCabinetBoxWithDoor(
        kitchenRoot,
        0.64,
        1.82,
        0.6,
        -0.13,
        1.57,
        -0.6,
        isMixed ? 'glass-right' : 'right',
        false,
        'closet-glass-bay'
      );
      // Add LED rail + chrome hanging bar + realistic colored garment hangers inside glass bays
      const garmentPalette = [navyFabricMat, ceramicCreamMat, terracottaMat, emeraldMat];
      [glassBayLeft, glassBayRight].forEach((bay, bi) => {
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.012, 0.56, 12),
          brassMat
        );
        rail.rotation.z = Math.PI / 2;
        rail.position.set(0, 0.65, 0);
        bay.add(rail);
        addBox(bay, 0.54, 0.012, 0.02, 0, 0.86, 0.2, ledStripMat, false);
        // Real colored tailored garments
        [-0.17, -0.06, 0.05, 0.16].forEach((gx, gi) => {
          addBox(
            bay,
            0.055,
            0.82 - (gi % 2) * 0.16,
            0.34,
            gx,
            0.22,
            0,
            garmentPalette[(gi + bi) % garmentPalette.length]
          );
        });
      });

      // Lower drawers beneath smoked glass hanging bay
      buildDrawerBay(kitchenRoot, 1.3, 0.64, 0.6, -0.455, 0.34, -0.6, [0, 1], 'closet-island');

      // Center Honey Oak Open Shelf & Footwear/Bag Niche
      const oakBay = new THREE.Group();
      oakBay.position.set(0.62, 1.24, -0.6);
      kitchenRoot.add(oakBay);
      addBox(oakBay, 0.84, 2.48, 0.58, 0, 0, -0.01, oakMat);
      const shelfProps = [navyFabricMat, cognacLeatherMat, ceramicCreamMat, emeraldMat, terracottaMat];
      let shelfIdx = 0;
      for (let sy = -0.85; sy <= 0.85; sy += 0.42) {
        addBox(oakBay, 0.8, 0.025, 0.55, 0, sy, 0.01, oakMat);
        addBox(oakBay, 0.72, 0.01, 0.018, 0, sy - 0.016, 0.25, ledStripMat, false);
        // Colored folded cashmere, leather bags & shoes
        addBox(
          oakBay,
          0.26,
          0.12,
          0.28,
          -0.18,
          sy + 0.08,
          0.04,
          shelfProps[shelfIdx % shelfProps.length]
        );
        addBox(
          oakBay,
          0.2,
          0.14,
          0.22,
          0.2,
          sy + 0.09,
          0.05,
          shelfProps[(shelfIdx + 1) % shelfProps.length]
        );
        shelfIdx++;
      }
      registerClickable(oakBay, 'closet-oak-niche');

      // Right Double Cream Wardrobe Tower
      buildCabinetBoxWithDoor(
        kitchenRoot,
        0.78,
        2.48,
        0.6,
        1.48,
        1.24,
        -0.6,
        'right',
        true,
        'closet-tall-wardrobe'
      );

      // Woven dressing room area rug beneath island
      const closetRug = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.2), rugMat);
      closetRug.rotation.x = -Math.PI / 2;
      closetRug.position.set(-0.05, 0.012, 0.55);
      closetRug.receiveShadow = true;
      kitchenRoot.add(closetRug);

      // Foreground Center Dressing Island with Glass Top & Velvet Pull-Out Drawers
      const island = new THREE.Group();
      island.position.set(-0.05, 0.45, 0.68);
      kitchenRoot.add(island);
      addBox(island, 1.56, 0.88, 0.72, 0, 0, 0, carcassMat);
      addBox(island, 1.6, 0.03, 0.76, 0, 0.455, 0, oakMat);
      // Deep velvet jewelry organizer visible under glass top
      addBox(island, 1.38, 0.014, 0.54, 0, 0.468, 0, velvetGreenMat);
      addBox(island, 0.14, 0.02, 0.14, -0.35, 0.478, 0, cognacLeatherMat);
      addBox(island, 0.18, 0.02, 0.14, 0.15, 0.478, 0, brassMat);
      const glassTop = addBox(island, 1.46, 0.012, 0.62, 0, 0.488, 0, displayGlassMat, false);
      glassTop.renderOrder = 5;
      buildDrawerBay(kitchenRoot, 0.74, 0.78, 0.72, -0.43, 0.43, 0.68, [0, 1], 'closet-island');
      buildDrawerBay(kitchenRoot, 0.74, 0.78, 0.72, 0.33, 0.43, 0.68, [0, 1], 'closet-island');
      registerClickable(island, 'closet-island');
    };

    const buildTvUnitScene = (isMixed: boolean) => {
      // Wall Backdrop
      addBox(
        kitchenRoot,
        4.4,
        2.75,
        0.12,
        0,
        1.375,
        -0.98,
        new THREE.MeshStandardMaterial({ color: '#E2DDD5', roughness: 0.85 })
      );

      // Left Tall Cabinet Column
      buildCabinetBoxWithDoor(
        kitchenRoot,
        0.62,
        2.44,
        0.46,
        -1.68,
        1.22,
        -0.68,
        'left',
        true,
        'tv-console-drawers'
      );

      // Center Fluted Honey Oak Vertical Slats Feature Wall
      const flutedWall = new THREE.Group();
      flutedWall.position.set(-0.18, 1.38, -0.87);
      kitchenRoot.add(flutedWall);
      addBox(flutedWall, 2.34, 2.4, 0.03, 0, 0, -0.02, oakMat);
      for (let i = -24; i <= 24; i++) {
        addBox(flutedWall, 0.026, 2.38, 0.028, i * 0.047, 0, 0.01, oakMat);
      }
      // Vertical warm LED perimeter channels
      addBox(flutedWall, 0.015, 2.36, 0.02, -1.16, 0, 0.02, ledStripMat, false);
      addBox(flutedWall, 0.015, 2.36, 0.02, 1.16, 0, 0.02, ledStripMat, false);
      registerClickable(flutedWall, 'tv-fluted-wall');

      // Mounted Architectural OLED TV Screen with Real Highland Artwork Display
      addBox(kitchenRoot, 1.56, 0.9, 0.04, -0.18, 1.38, -0.8, darkMetalMat);
      addBox(kitchenRoot, 1.5, 0.84, 0.015, -0.18, 1.38, -0.775, tvScreenMat, false);

      // Floating Console with Animated Cable/AV Drawers
      addBox(kitchenRoot, 2.38, 0.025, 0.48, -0.18, 0.63, -0.66, oakMat);
      addBox(kitchenRoot, 2.32, 0.012, 0.02, -0.18, 0.25, -0.62, ledStripMat, false);
      buildDrawerBay(kitchenRoot, 0.78, 0.36, 0.46, -0.97, 0.44, -0.66, [0, 1], 'tv-console-drawers');
      buildDrawerBay(kitchenRoot, 0.78, 0.36, 0.46, -0.18, 0.44, -0.66, [0, 1], 'tv-console-drawers');
      buildDrawerBay(kitchenRoot, 0.78, 0.36, 0.46, 0.61, 0.44, -0.66, [0, 1], 'tv-console-drawers');

      // Decorative terracotta vase & green bonsai/plant on console
      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.2, 16), terracottaMat);
      vase.position.set(-1.12, 0.74, -0.65);
      kitchenRoot.add(vase);

      // Right Black-Framed Smoked Glass Display Vitrine with Colored Art Books & Vessels
      const vitrine = buildCabinetBoxWithDoor(
        kitchenRoot,
        0.82,
        2.44,
        0.46,
        1.46,
        1.22,
        -0.68,
        isMixed ? 'glass-right' : 'right',
        true,
        'tv-glass-vitrine'
      );
      addBox(vitrine, 0.74, 2.38, 0.02, 0, 0, -0.2, oakMat);
      [-0.6, 0, 0.6].forEach((sy, idx) => {
        addBox(vitrine, 0.7, 0.012, 0.02, 0, sy - 0.02, 0.14, ledStripMat, false);
        addBox(
          vitrine,
          0.14,
          0.18,
          0.2,
          -0.16,
          sy + 0.1,
          -0.02,
          idx % 2 === 0 ? navyFabricMat : terracottaMat
        );
        const vessel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.07, 0.18, 16),
          idx === 1 ? brassMat : emeraldMat
        );
        vessel.position.set(0.16, sy + 0.1, -0.02);
        vitrine.add(vessel);
      });

      // Sculptural Potted Fiddle-Leaf Plant beside Console
      const planter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.14, 0.34, 20),
        terracottaMat
      );
      planter.position.set(-1.95, 0.17, -0.25);
      planter.castShadow = true;
      kitchenRoot.add(planter);
      const plantStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.024, 0.72, 10),
        oakMat
      );
      plantStem.position.set(-1.95, 0.56, -0.25);
      kitchenRoot.add(plantStem);
      [
        [0, 0.92, 0, 0.24],
        [-0.14, 0.78, 0.1, 0.18],
        [0.14, 0.84, -0.08, 0.19],
        [0.05, 0.68, 0.14, 0.16],
      ].forEach(([lx, ly, lz, r]) => {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), foliageMat);
        leaf.scale.set(1.2, 0.45, 0.9);
        leaf.position.set(-1.95 + lx, ly, -0.25 + lz);
        leaf.castShadow = true;
        kitchenRoot.add(leaf);
      });

      // Living room area rug + Foreground Coffee Table with art book & ceramic bowl
      const livingRug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.9), rugMat);
      livingRug.rotation.x = -Math.PI / 2;
      livingRug.position.set(-0.1, 0.012, 0.72);
      livingRug.receiveShadow = true;
      kitchenRoot.add(livingRug);

      addBox(kitchenRoot, 1.36, 0.06, 0.76, -0.1, 0.34, 0.78, backsplashMat);
      addBox(kitchenRoot, 1.18, 0.28, 0.58, -0.1, 0.16, 0.78, oakMat);
      addBox(kitchenRoot, 0.32, 0.035, 0.24, -0.34, 0.39, 0.78, navyFabricMat);
      addBox(kitchenRoot, 0.28, 0.03, 0.2, -0.34, 0.422, 0.78, terracottaMat);
      const tableBowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.06, 0.07, 18),
        ceramicCreamMat
      );
      tableBowl.position.set(0.24, 0.405, 0.76);
      kitchenRoot.add(tableBowl);
    };

    const buildOpenBarScene = (isMixed: boolean) => {
      // Wall Backdrop
      addBox(
        kitchenRoot,
        4.2,
        2.75,
        0.12,
        0,
        1.375,
        -0.98,
        new THREE.MeshStandardMaterial({ color: '#E2DDD5', roughness: 0.85 })
      );

      // Center Honey Oak Bottle & Decanter Back Display Niche
      const bottleBay = new THREE.Group();
      bottleBay.position.set(0, 1.56, -0.74);
      kitchenRoot.add(bottleBay);
      addBox(bottleBay, 1.58, 1.36, 0.36, 0, 0, -0.01, oakMat);
      const bottleMats = [emeraldMat, amberGlassMat, rubyGlassMat, brassMat, emeraldMat];
      [-0.4, 0.05, 0.46].forEach((sy, rowIdx) => {
        addBox(bottleBay, 1.5, 0.026, 0.34, 0, sy, 0.01, oakMat);
        addBox(bottleBay, 1.44, 0.012, 0.02, 0, sy - 0.02, 0.15, ledStripMat, false);
        // Real colored glass wine/whiskey bottles & brass barware on oak ledges
        [-0.5, -0.25, 0, 0.28, 0.52].forEach((bx, bi) => {
          const bMat = bottleMats[(bi + rowIdx) % bottleMats.length];
          const bottle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.032, 0.036, 0.22 + (bi % 2) * 0.04, 14),
            bMat
          );
          bottle.position.set(bx, sy + 0.13, 0.03);
          bottleBay.add(bottle);
          // Bottle neck
          const neck = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.016, 0.07, 10),
            bMat
          );
          neck.position.set(bx, sy + 0.26 + (bi % 2) * 0.02, 0.03);
          bottleBay.add(neck);
        });
      });
      registerClickable(bottleBay, 'bar-bottle-niche');

      // Left & Right Black-Framed Smoked Glass Stemware Cabinets
      buildCabinetBoxWithDoor(
        kitchenRoot,
        0.74,
        1.36,
        0.38,
        -1.2,
        1.56,
        -0.74,
        isMixed ? 'glass-left' : 'left',
        true,
        'bar-stemware-upper'
      );
      buildCabinetBoxWithDoor(
        kitchenRoot,
        0.74,
        1.36,
        0.38,
        1.2,
        1.56,
        -0.74,
        isMixed ? 'glass-right' : 'right',
        true,
        'bar-stemware-upper'
      );

      // Back Credenza Base Cabinets + Under-Counter Illuminated Wine Chiller
      addBox(kitchenRoot, 3.16, 0.04, 0.58, 0, 0.88, -0.66, counterMat);
      buildDrawerBay(kitchenRoot, 0.92, 0.78, 0.56, -1.1, 0.47, -0.66, [0, 1], 'bar-island-counter');
      addBox(kitchenRoot, 0.96, 0.78, 0.56, 0, 0.47, -0.66, applianceGlassMat);
      // Warm glowing interior wine rack strips
      [-0.18, 0, 0.18].forEach((wy) => {
        addBox(kitchenRoot, 0.84, 0.015, 0.02, 0, 0.47 + wy, -0.37, ledStripMat, false);
      });
      buildDrawerBay(kitchenRoot, 0.92, 0.78, 0.56, 1.1, 0.47, -0.66, [0, 1], 'bar-island-counter');

      // Foreground Hosting Bar Island + Stone Slab Overhang + Brass Ice Bucket + Drawers
      const barIsland = new THREE.Group();
      barIsland.position.set(0, 0.52, 0.55);
      kitchenRoot.add(barIsland);
      addBox(barIsland, 2.48, 0.05, 0.82, 0, 0.5, 0, counterMat);
      addBox(barIsland, 2.42, 0.012, 0.02, 0, 0.465, 0.37, ledStripMat, false);
      const iceBucket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.075, 0.16, 16),
        brassMat
      );
      iceBucket.position.set(0.65, 0.605, 0.04);
      barIsland.add(iceBucket);
      const barDecanter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.06, 0.22, 16),
        amberGlassMat
      );
      barDecanter.position.set(0.42, 0.635, 0.04);
      barIsland.add(barDecanter);
      registerClickable(barIsland, 'bar-island-counter');

      // Island storage bays facing bar interior (-Z or front-access drawers)
      buildDrawerBay(kitchenRoot, 1.14, 0.88, 0.52, -0.59, 0.5, 0.44, [0, -1], 'bar-island-counter');
      buildDrawerBay(kitchenRoot, 1.14, 0.88, 0.52, 0.59, 0.5, 0.44, [0, -1], 'bar-island-counter');

      // Two Honey Oak + Rich Cognac Leather Bar Stools
      [-0.62, 0.62].forEach((sx) => {
        const stool = new THREE.Group();
        stool.position.set(sx, 0, 1.08);
        kitchenRoot.add(stool);
        addBox(stool, 0.38, 0.06, 0.36, 0, 0.72, 0, cognacLeatherMat);
        addBox(stool, 0.36, 0.18, 0.04, 0, 0.83, 0.16, cognacLeatherMat);
        [
          [-0.14, -0.13],
          [0.14, -0.13],
          [-0.14, 0.13],
          [0.14, 0.13],
        ].forEach(([lx, lz]) => {
          addBox(stool, 0.035, 0.7, 0.035, lx, 0.35, lz, oakMat);
        });
      });
    };

    const buildShowroomScene = () => {
      while (kitchenRoot.children.length > 0) {
        kitchenRoot.remove(kitchenRoot.children[0]);
      }
      animatedDoors = [];
      animatedDrawers = [];
      carouselMeshes = [];
      clickableTargets = [];

      const cat = categoryRef.current;
      const isMixed = materialRef.current === 'mixed';

      if (cat === 'closet') {
        buildClosetScene(isMixed);
        return;
      }
      if (cat === 'tv-unit') {
        buildTvUnitScene(isMixed);
        return;
      }
      if (cat === 'open-bar') {
        buildOpenBarScene(isMixed);
        return;
      }

      const l = layoutRef.current;

      const backSpan = l === 'straight' ? 4.4 : 4.2;
      addBox(
        kitchenRoot,
        backSpan,
        2.75,
        0.12,
        0,
        1.375,
        -0.98,
        new THREE.MeshStandardMaterial({ color: '#E2DDD5', roughness: 0.85 })
      );

      // Left Tall Zone
      const leftX = -1.75;
      buildCabinetBoxWithDoor(kitchenRoot, 0.52, 2.48, 0.6, leftX - 0.15, 1.24, -0.6, 'left', true);

      const nicheGroup = new THREE.Group();
      nicheGroup.position.set(leftX + 0.22, 1.24, -0.6);
      kitchenRoot.add(nicheGroup);
      addBox(nicheGroup, 0.22, 2.48, 0.58, 0, 0, 0, oakMat);
      for (let sy = -0.9; sy <= 0.9; sy += 0.45) {
        addBox(nicheGroup, 0.2, 0.022, 0.56, 0, sy, 0.01, oakMat);
        addBox(nicheGroup, 0.16, 0.01, 0.02, 0, sy - 0.016, 0.24, ledStripMat, false);
      }
      addBox(nicheGroup, 0.015, 2.4, 0.015, -0.09, 0, 0.26, ledStripMat, false);
      registerClickable(nicheGroup, 'oak-niche');

      const ovenX = leftX + 0.65;
      const ovenGroup = new THREE.Group();
      ovenGroup.position.set(ovenX, 1.24, -0.6);
      kitchenRoot.add(ovenGroup);
      addBox(ovenGroup, 0.62, 2.48, 0.6, 0, 0, 0, carcassMat);
      addBox(ovenGroup, 0.61, 0.62, 0.02, 0, -0.92, 0.31, frontMat);
      addBox(ovenGroup, 0.61, 0.68, 0.02, 0, 0.89, 0.31, frontMat);
      addBox(ovenGroup, 0.59, 0.54, 0.03, 0, -0.25, 0.31, applianceGlassMat);
      addBox(ovenGroup, 0.59, 0.42, 0.03, 0, 0.28, 0.31, applianceGlassMat);
      addBox(ovenGroup, 0.52, 0.02, 0.04, 0, -0.02, 0.33, darkMetalMat);
      addBox(ovenGroup, 0.52, 0.02, 0.04, 0, 0.44, 0.33, darkMetalMat);
      registerClickable(ovenGroup, 'oven-tower');

      // Main Back Run
      addBox(kitchenRoot, 2.42, 0.1, 0.56, 0.45, 0.05, -0.6, frontMat);
      const sinkUnit = buildCabinetBoxWithDoor(
        kitchenRoot,
        0.78,
        0.78,
        0.58,
        -0.35,
        0.49,
        -0.6,
        'left',
        false,
        'sink-bay'
      );
      addBox(sinkUnit, 0.3, 0.18, 0.36, -0.17, 0.29, 0, darkMetalMat);
      addBox(sinkUnit, 0.3, 0.18, 0.36, 0.17, 0.29, 0, darkMetalMat);
      buildCabinetBoxWithDoor(kitchenRoot, 0.56, 0.78, 0.58, 0.33, 0.49, -0.6, 'right', true);
      buildDrawerBay(kitchenRoot, 0.92, 0.78, 0.58, 1.08, 0.49, -0.6, [0, 1]);

      const counterLen = l === 'straight' ? 2.38 : 2.68;
      const counterCenterX = l === 'straight' ? 0.44 : 0.59;
      addBox(kitchenRoot, counterLen, 0.04, 0.62, counterCenterX, 0.9, -0.6, counterMat);
      addBox(kitchenRoot, counterLen, 0.64, 0.025, counterCenterX, 1.24, -0.9, backsplashMat);

      const faucetGroup = new THREE.Group();
      faucetGroup.position.set(-0.35, 0.92, -0.78);
      kitchenRoot.add(faucetGroup);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.26, 16), darkMetalMat);
      stem.position.y = 0.13;
      faucetGroup.add(stem);
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.075, 0.013, 12, 24, Math.PI),
        darkMetalMat
      );
      arch.position.set(0, 0.26, 0.075);
      arch.rotation.y = Math.PI / 2;
      faucetGroup.add(arch);

      addBox(kitchenRoot, 0.74, 0.02, 0.46, 1.08, 0.93, -0.6, applianceGlassMat);
      [-0.2, 0.2].forEach((bx) => {
        const burner = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.08, 0.02, 18),
          darkMetalMat
        );
        burner.position.set(1.08 + bx, 0.945, -0.6);
        kitchenRoot.add(burner);
      });

      addBox(kitchenRoot, counterLen - 0.1, 0.28, 0.32, counterCenterX, 1.72, -0.74, oakMat);
      addBox(
        kitchenRoot,
        counterLen - 0.14,
        0.012,
        0.02,
        counterCenterX,
        1.585,
        -0.61,
        ledStripMat,
        false
      );
      addBox(kitchenRoot, 0.82, 0.12, 0.36, 1.08, 1.63, -0.68, darkMetalMat);

      // Warm woven kitchen runner rug + Ceramic fruit bowl with oranges & brass kettle
      const kitchenRug = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.9), rugMat);
      kitchenRug.rotation.x = -Math.PI / 2;
      kitchenRug.position.set(0.35, 0.012, 0.25);
      kitchenRug.receiveShadow = true;
      kitchenRoot.add(kitchenRug);

      const fruitBowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.08, 0.07, 18),
        ceramicCreamMat
      );
      fruitBowl.position.set(0.35, 0.955, -0.6);
      kitchenRoot.add(fruitBowl);
      [
        [-0.04, 0.03, 0.02],
        [0.04, 0.035, -0.02],
        [0, 0.05, 0.03],
      ].forEach(([ox, oy, oz]) => {
        const citrus = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), citrusMat);
        citrus.position.set(0.35 + ox, 0.96 + oy, -0.6 + oz);
        kitchenRoot.add(citrus);
      });
      const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 16), brassMat);
      kettle.position.set(1.52, 1.0, -0.64);
      kitchenRoot.add(kettle);

      const glassUpperLeft = buildCabinetBoxWithDoor(
        kitchenRoot,
        0.74,
        0.62,
        0.36,
        -0.37,
        2.17,
        -0.72,
        isMixed ? 'glass-left' : 'left',
        true,
        isMixed ? 'glass-upper' : undefined
      );
      const glassUpperRight = buildCabinetBoxWithDoor(
        kitchenRoot,
        0.74,
        0.62,
        0.36,
        0.38,
        2.17,
        -0.72,
        isMixed ? 'glass-right' : 'right',
        true,
        isMixed ? 'glass-upper' : undefined
      );
      // Colored ceramic canisters & bowls inside upper cabinets
      [glassUpperLeft, glassUpperRight].forEach((cab, ci) => {
        const canister = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14),
          ci === 0 ? emeraldMat : terracottaMat
        );
        canister.position.set(-0.14, -0.18, 0);
        cab.add(canister);
        const plates = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16),
          ceramicCreamMat
        );
        plates.position.set(0.12, -0.2, 0);
        cab.add(plates);
      });
      buildCabinetBoxWithDoor(kitchenRoot, 0.78, 0.62, 0.36, 1.15, 2.17, -0.72, 'right', true);

      if (l === 'straight') {
        const fridgeX = 1.92;
        addBox(kitchenRoot, 0.76, 1.94, 0.64, fridgeX, 0.97, -0.6, applianceGlassMat);
        buildCabinetBoxWithDoor(kitchenRoot, 0.76, 0.52, 0.64, fridgeX, 2.22, -0.6, 'left', false);
      }

      if (l === 'l-shaped' || l === 'u-shaped') {
        const wingX = 1.64;
        const cornerGroup = new THREE.Group();
        cornerGroup.position.set(wingX, 0.49, -0.6);
        kitchenRoot.add(cornerGroup);
        addBox(cornerGroup, 0.58, 0.78, 0.58, 0, 0, 0, carcassMat);
        const carousel = new THREE.Group();
        cornerGroup.add(carousel);
        [0.16, -0.18].forEach((ty) => {
          const tray = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.22, 0.02, 28),
            new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.3, metalness: 0.1 })
          );
          tray.position.y = ty;
          carousel.add(tray);
        });
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.68, 12), darkMetalMat);
        carousel.add(pole);
        carouselMeshes.push(carousel);
        registerClickable(cornerGroup, 'corner-carousel');

        const wingLen = 1.48;
        addBox(kitchenRoot, 0.62, 0.04, wingLen, wingX, 0.9, 0.43, counterMat);
        addBox(kitchenRoot, 0.56, 0.1, wingLen - 0.04, wingX, 0.05, 0.43, frontMat);
        buildDrawerBay(kitchenRoot, 0.58, 0.78, 0.7, wingX, 0.49, 0.05, [-1, 0]);
        buildDrawerBay(kitchenRoot, 0.58, 0.78, 0.7, wingX, 0.49, 0.78, [-1, 0]);

        buildCabinetBoxWithDoor(kitchenRoot, 0.36, 0.62, 0.66, wingX + 0.12, 2.17, 0.05, 'left', true);
        buildCabinetBoxWithDoor(kitchenRoot, 0.36, 0.62, 0.66, wingX + 0.12, 2.17, 0.74, 'right', true);
        addBox(kitchenRoot, 0.68, 2.02, 0.7, wingX, 1.01, 1.52, applianceGlassMat);
        buildCabinetBoxWithDoor(kitchenRoot, 0.68, 0.46, 0.7, wingX, 2.25, 1.52, 'left', false);
      }

      if (l === 'u-shaped') {
        const leftWingX = -1.64;
        const leftWingLen = 1.38;
        addBox(kitchenRoot, 0.62, 0.04, leftWingLen, leftWingX, 0.9, 0.46, counterMat);
        addBox(kitchenRoot, 0.56, 0.1, leftWingLen - 0.04, leftWingX, 0.05, 0.46, frontMat);
        buildDrawerBay(kitchenRoot, 0.58, 0.78, 0.68, leftWingX, 0.49, 0.12, [1, 0]);
        buildDrawerBay(kitchenRoot, 0.58, 0.78, 0.68, leftWingX, 0.49, 0.82, [1, 0]);
        buildCabinetBoxWithDoor(kitchenRoot, 0.36, 0.62, 0.68, leftWingX - 0.12, 2.17, 0.12, 'left', true);
        buildCabinetBoxWithDoor(kitchenRoot, 0.36, 0.62, 0.68, leftWingX - 0.12, 2.17, 0.82, 'right', true);
      }
    };

    rebuildSceneRef.current = buildShowroomScene;
    buildShowroomScene();

    if (!isSoftwareGl) {
      renderer.compile(scene, perspCamera);
    }

    // Raycaster supports BOTH 2D Orthographic & 3D Perspective cameras
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, activeCamera);
      const hits = raycaster.intersectObjects(clickableTargets, true);
      if (hits.length > 0) {
        const modId = hits[0].object.userData.moduleId as string | undefined;
        if (modId && MODULE_SPECS[modId]) {
          setSelectedModule(MODULE_SPECS[modId]);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    let currentOpen = 0;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const delta = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        let needsMore = false;

        const targetOpen = openTargetRef.current;
        if (Math.abs(currentOpen - targetOpen) > 0.002) {
          currentOpen = THREE.MathUtils.damp(currentOpen, targetOpen, 7, delta);
          needsMore = true;
        } else {
          currentOpen = targetOpen;
        }

        for (let i = 0; i < animatedDoors.length; i++) {
          animatedDoors[i].pivot.rotation.y = animatedDoors[i].openAngle * currentOpen;
        }
        for (let i = 0; i < animatedDrawers.length; i++) {
          const dr = animatedDrawers[i];
          dr.group.position.x = dr.baseX + dr.slideDir[0] * dr.dist * currentOpen;
          dr.group.position.z = dr.baseZ + dr.slideDir[1] * dr.dist * currentOpen;
        }
        for (let i = 0; i < carouselMeshes.length; i++) {
          carouselMeshes[i].rotation.y = currentOpen * Math.PI * 0.75;
        }

        if (viewDimRef.current === '3d') {
          if (cameraPresetTargetRef.current.active) {
            perspCamera.position.x = THREE.MathUtils.damp(
              perspCamera.position.x,
              cameraPresetTargetRef.current.pos.x,
              6,
              delta
            );
            perspCamera.position.y = THREE.MathUtils.damp(
              perspCamera.position.y,
              cameraPresetTargetRef.current.pos.y,
              6,
              delta
            );
            perspCamera.position.z = THREE.MathUtils.damp(
              perspCamera.position.z,
              cameraPresetTargetRef.current.pos.z,
              6,
              delta
            );
            perspControls.target.x = THREE.MathUtils.damp(
              perspControls.target.x,
              cameraPresetTargetRef.current.ctrl.x,
              6,
              delta
            );
            perspControls.target.y = THREE.MathUtils.damp(
              perspControls.target.y,
              cameraPresetTargetRef.current.ctrl.y,
              6,
              delta
            );
            perspControls.target.z = THREE.MathUtils.damp(
              perspControls.target.z,
              cameraPresetTargetRef.current.ctrl.z,
              6,
              delta
            );
            if (perspCamera.position.distanceTo(cameraPresetTargetRef.current.pos) < 0.02) {
              cameraPresetTargetRef.current.active = false;
            } else {
              needsMore = true;
            }
          }

          if (autoSpinRef.current && !isSoftwareGl) {
            perspControls.autoRotate = true;
            perspControls.autoRotateSpeed = 1.6;
            needsMore = true;
          } else {
            perspControls.autoRotate = false;
          }

          const ctrlMoving = perspControls.update();
          if (ctrlMoving && !isSoftwareGl) {
            needsMore = true;
          }
        } else {
          const ctrlMoving = orthoControls.update();
          if (ctrlMoving && !isSoftwareGl) {
            needsMore = true;
          }
        }

        renderer.render(scene, activeCamera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;
    perspControls.addEventListener('change', requestRender);
    orthoControls.addEventListener('change', requestRender);
    requestRender();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      const asp = w / h;
      perspCamera.aspect = asp;
      perspCamera.updateProjectionMatrix();

      orthoCamera.left = (-frustumH * asp) / 2;
      orthoCamera.right = (frustumH * asp) / 2;
      orthoCamera.top = frustumH / 2;
      orthoCamera.bottom = -frustumH / 2;
      orthoCamera.updateProjectionMatrix();

      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      perspControls.dispose();
      orthoControls.dispose();
      oakTex.dispose();
      stoneLightTex.dispose();
      stoneDarkTex.dispose();
      floorTex.dispose();
      tvScreenTex.dispose();
      rugTex.dispose();
      renderer.dispose();
    };
  }, []);

  const matInfo = MATERIALS[material];
  const catInfo = CATEGORY_INFO[category];
  const activeColorSpec =
    CABINET_COLORS.find((c) => c.id === cabinetColor) || CABINET_COLORS[0];
  const matchedRealProduct =
    (category === 'kitchen'
      ? CATALOG_PRODUCTS.find(
          (p) => p.category === 'kitchen' && p.layout === layout && p.material === material
        )
      : CATALOG_PRODUCTS.find((p) => p.category === category)) || CATALOG_PRODUCTS[0];
  const isRoomTransform = category === 'tv-unit' || category === 'open-bar';
  const realPhotoSrc =
    interiorOpen >= 50
      ? isRoomTransform
        ? matchedRealProduct.exteriorImage
        : matchedRealProduct.interiorImage
      : isRoomTransform
        ? matchedRealProduct.interiorImage
        : matchedRealProduct.exteriorImage;

  return (
    <div className="relative w-full h-[500px] sm:h-[640px] lg:h-[700px] border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#221914] overflow-hidden transition-colors">
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className={`w-full h-full ${
          viewDim === '3d' ? 'cursor-grab active:cursor-grabbing' : 'cursor-move'
        }`}
      />

      {/* Real Studio Photo Overlay Mode */}
      {viewDim === 'photo' && (
        <div className="absolute inset-0 bg-[#1B1410]">
          <img
            src={realPhotoSrc}
            alt={matchedRealProduct.titleEn}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />
        </div>
      )}

      {webglUnavailable && viewDim !== 'photo' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#EFECE6] dark:bg-[#221914] p-8 text-center">
          <img
            src={realPhotoSrc}
            alt={`${catInfo.nameEn} Studio Preview`}
            referrerPolicy="no-referrer"
            className="max-h-96 object-contain border border-[#E2DDD5] dark:border-[#3E3026]"
          />
          <p className="mt-4 text-sm text-[#66625C] dark:text-[#C5B6A2]">
            Showing architectural studio photograph.
          </p>
        </div>
      )}

      {/* Top Specification Header */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto bg-[#F7F5F0]/92 dark:bg-[#1B1410]/94 border border-[#E2DDD5] dark:border-[#3E3026] px-4 py-2.5 max-w-md transition-colors">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2]">
            <span>
              {viewDim === '3d'
                ? '3D STUDIO'
                : viewDim === '2d-plan'
                  ? '2D PLAN'
                  : viewDim === '2d-elevation'
                    ? '2D ELEVATION'
                    : 'REAL PHOTO'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {lang === 'en' ? catInfo.nameEn : catInfo.nameAm}
              {category === 'kitchen' ? ` (${layout.toUpperCase()})` : ''}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-2 font-serif text-lg font-medium text-[#181818] dark:text-[#F4EDE2]">
            {viewDim !== 'photo' && (
              <span
                className="inline-block w-3.5 h-3.5 border border-[#181818]/30 dark:border-[#F4EDE2]/30 shrink-0"
                style={{ backgroundColor: activeColorSpec.hex }}
                aria-hidden="true"
              />
            )}
            <span>
              {lang === 'en' ? matInfo.nameEn : matInfo.nameAm}
              {viewDim !== 'photo'
                ? ` · ${lang === 'en' ? activeColorSpec.nameEn : activeColorSpec.nameAm}`
                : ''}
            </span>
            <span className="font-mono text-sm tabular-nums text-[#66625C] dark:text-[#C5B6A2]">
              {matInfo.priceExclVat.toLocaleString()} ETB/m²
            </span>
          </div>
          <p className="hidden sm:block mt-0.5 text-[11px] text-[#66625C] dark:text-[#C5B6A2]">
            {viewDim === '3d'
              ? lang === 'en'
                ? 'Drag to orbit 360° · Click any module for details'
                : 'በ360° ለማዞር ይጎትቱ · የክፍሉን ዝርዝር ለማየት ይጫኑ'
              : viewDim === 'photo'
                ? lang === 'en'
                  ? 'Slide the bar below to toggle Exterior / Interior photo'
                  : 'የውጭ እና የውስጥ ፎቶውን ለመቀየር መንሸራተቻውን ይጠቀሙ'
                : lang === 'en'
                  ? 'Drag to pan · Scroll to zoom · Open slider for door swings'
                  : 'ለማንቀሳቀስ ይጎትቱ · በሮችን ለመክፈት መንሸራተቻውን ይጠቀሙ'}
          </p>
        </div>

        {/* Selected Module Specification Callout */}
        {selectedModule && (
          <div className="pointer-events-auto bg-[#181818] dark:bg-[#241C16] text-[#F7F5F0] border border-[#333] dark:border-[#C49A6C]/50 px-4 py-3 max-w-sm shadow-lg">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#C49A6C]">
                {lang === 'en' ? 'Module Specification' : 'የክፍል ዝርዝር'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedModule(null)}
                className="text-xs text-[#A8A298] hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="mt-1 font-serif text-base sm:text-lg text-[#F7F5F0]">
              {lang === 'en' ? selectedModule.titleEn : selectedModule.titleAm}
            </div>
            <p className="hidden sm:block mt-1 text-xs text-[#D6D0C5] leading-relaxed">
              {lang === 'en' ? selectedModule.specEn : selectedModule.specAm}
            </p>
          </div>
        )}
      </div>

      {/* Collapsible Bottom Control Dock */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 transition-transform duration-200 ease-out w-[min(1040px,95vw)] ${
          dockCollapsed ? 'bottom-0 translate-y-[calc(100%-36px)]' : 'bottom-4 translate-y-0'
        }`}
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="inline-flex items-center gap-1.5 bg-[#181818] dark:bg-[#2D221B] text-[#F7F5F0] dark:text-[#F4EDE2] px-4 py-1.5 text-[11px] font-medium tracking-wider uppercase border border-b-0 border-[#333] dark:border-[#4E3E31] cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                {lang === 'en' ? 'Show 2D / 3D Controls' : 'መቆጣጠሪያዎችን አሳይ'}
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                {lang === 'en' ? 'Hide Controls (Zen View)' : 'መቆጣጠሪያዎችን ደብቅ'}
              </>
            )}
          </button>
        </div>

        <div className="bg-[#F7F5F0]/95 dark:bg-[#1B1410]/95 border border-[#181818]/20 dark:border-[#423328] p-3.5 shadow-xl space-y-2.5 transition-colors">
          {/* Row 1: Category Selector + True Three.js 2D / 3D Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E2DDD5] dark:border-[#3E3026]">
            <div className="flex flex-wrap items-center border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#241C16] p-0.5">
              {(
                [
                  { id: 'kitchen', labelEn: 'Kitchen', labelAm: 'ኪችን' },
                  { id: 'closet', labelEn: 'Walk-in Closet', labelAm: 'የልብስ ማስቀመጫ' },
                  { id: 'tv-unit', labelEn: 'TV Unit', labelAm: 'ቲቪ ዩኒት' },
                  { id: 'open-bar', labelEn: 'Open Bar', labelAm: 'ክፍት ባር' },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onCategoryChange(c.id)}
                  className={`px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    category === c.id
                      ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                      : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                  }`}
                >
                  {lang === 'en' ? c.labelEn : c.labelAm}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center border border-[#181818] dark:border-[#C49A6C] bg-[#EFECE6] dark:bg-[#241C16] p-0.5">
              {(
                [
                  { id: '3d', label: lang === 'en' ? '3D Orbit (360°)' : '3D 360°' },
                  { id: '2d-plan', label: lang === 'en' ? '2D Plan' : '2D ፕላን' },
                  { id: '2d-elevation', label: lang === 'en' ? '2D Elevation' : '2D የፊት ዕይታ' },
                  { id: 'photo', label: lang === 'en' ? 'Real Photo' : 'እውነተኛ ፎቶ' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleDimensionSwitch(m.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    viewDim === m.id
                      ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                      : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                  }`}
                >
                  {m.id === 'photo' && <Camera className="w-3 h-3" />}
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Row 2: Kitchen Shape (when kitchen) + Material + Interior Slider + Camera Presets + Order */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2DDD5] dark:border-[#3E3026]">
            <div className="flex flex-wrap items-center gap-2">
              {category === 'kitchen' && (
                <div className="flex items-center border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#241C16] p-0.5">
                  {(['straight', 'l-shaped', 'u-shaped'] as KitchenLayout[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => onLayoutChange(l)}
                      className={`px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        layout === l
                          ? 'bg-[#181818] text-[#F7F5F0] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                          : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                      }`}
                    >
                      {l === 'straight' ? 'Straight' : l === 'l-shaped' ? 'L-Shaped' : 'U-Shaped'}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#241C16] p-0.5">
                {(['mixed', 'uv-gloss', 'matt-uv'] as MaterialId[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onMaterialChange(m)}
                    className={`px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      material === m
                        ? 'bg-[#C49A6C] text-[#181818]'
                        : 'text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                    }`}
                  >
                    {m === 'mixed' ? 'Mixed' : m === 'uv-gloss' ? 'UV Gloss' : 'Matt UV'}
                  </button>
                ))}
              </div>

              <div
                className="flex items-center gap-1.5 border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6] dark:bg-[#241C16] px-2 py-1"
                role="group"
                aria-label={lang === 'en' ? 'Cabinetry Color' : 'የካቢኔት ቀለም'}
              >
                <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2] pr-0.5">
                  {lang === 'en' ? 'Color' : 'ቀለም'}
                </span>
                {CABINET_COLORS.map((col) => {
                  const isActive = cabinetColor === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => setCabinetColor(col.id)}
                      title={lang === 'en' ? col.nameEn : col.nameAm}
                      aria-label={lang === 'en' ? col.nameEn : col.nameAm}
                      aria-pressed={isActive}
                      className={`w-5 h-5 border transition-transform cursor-pointer ${
                        isActive
                          ? 'border-[#181818] ring-1 ring-[#181818] dark:border-[#F4EDE2] dark:ring-[#F4EDE2] scale-110'
                          : 'border-[#181818]/25 dark:border-[#F4EDE2]/25 hover:scale-105'
                      }`}
                      style={{ backgroundColor: col.hex }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['hero', 'front', 'top', 'detail'] as CameraPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => applyCameraPreset(p)}
                  className={`hidden sm:inline-flex px-2 py-1 text-[11px] font-medium border transition-colors uppercase cursor-pointer ${
                    viewDim === '3d' && activePreset === p
                      ? 'border-[#181818] bg-[#181818] text-[#F7F5F0] dark:border-[#C49A6C] dark:bg-[#C49A6C] dark:text-[#1B1410]'
                      : 'border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#241C16] text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  if (viewDim !== '3d') handleDimensionSwitch('3d');
                  setAutoSpin((s) => !s);
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                  autoSpin && viewDim === '3d'
                    ? 'border-[#C49A6C] bg-[#C49A6C] text-[#181818]'
                    : 'border-[#E2DDD5] dark:border-[#3E3026] bg-white dark:bg-[#241C16] text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]'
                }`}
                title="Toggle 360° rotation"
              >
                <RotateCw className="w-3 h-3" />
                360°
              </button>
              <button
                type="button"
                onClick={() => onOrderFrom3D(category, layout, material)}
                className="px-3 py-1 text-[11px] font-semibold bg-[#181818] dark:bg-[#C49A6C] text-[#F7F5F0] dark:text-[#1B1410] hover:bg-[#C49A6C] hover:text-[#181818] dark:hover:bg-[#F4EDE2] transition-colors whitespace-nowrap cursor-pointer"
              >
                {lang === 'en' ? 'Order' : 'ይዘዙ'}
              </button>
            </div>
          </div>

          {/* Row 3: Full-width Interior Reveal Slider */}
          <div className="flex flex-col gap-1 px-1">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#181818] dark:text-[#F4EDE2]">
              <span className="inline-flex items-center gap-1">
                {interiorOpen < 50 ? <Eye className="w-3 h-3" /> : <Layers className="w-3 h-3" />}
                <span>
                  {lang === 'en' ? 'Interior Reveal' : 'የውስጥ መክፈቻ'}
                  <span className="hidden sm:inline">
                    {lang === 'en' ? ' (Open Doors & Drawers)' : ' (በሮች እና መሳቢያዎች)'}
                  </span>
                </span>
              </span>
              <span className="font-mono tabular-nums">{interiorOpen}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={interiorOpen}
              onChange={(e) => setInteriorOpen(Number(e.target.value))}
              className="masho-slider w-full"
              aria-label="Open cabinet doors and drawers"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
