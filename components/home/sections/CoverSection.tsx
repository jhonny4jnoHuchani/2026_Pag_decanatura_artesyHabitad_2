"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { ChevronDown, Landmark, Palette, RotateCcw, type LucideIcon } from "lucide-react";
import { api, resolveInstitutionLogo, type DescripcionInstitucion, type Portada } from "@/lib/api";
import { cleanPlainText } from "@/lib/utils";

const disciplines: {
  label: string;
  Icon: LucideIcon;
  model: string;
  modelAlt: string;
  baseTheta: number;
  basePhi: number;
  radius: string;
  cameraOrbit: string;
  cameraTarget: string;
}[] = [
  {
    label: "Arquitectura",
    Icon: Landmark,
    model: "/models/iglesia_barroca_master.glb",
    modelAlt: "Modelo tridimensional completo de una iglesia barroca",
    baseTheta: 0,
    basePhi: 68,
    radius: "122%",
    cameraOrbit: "0deg 68deg 122%",
    cameraTarget: "auto auto auto",
  },
  {
    label: "Artes Plásticas",
    Icon: Palette,
    model: "/models/Caballete_Artistico_Pintura.glb",
    modelAlt: "Caballete artístico de madera con un lienzo pintado",
    baseTheta: -8,
    basePhi: 76,
    radius: "82%",
    cameraOrbit: "-8deg 76deg 82%",
    cameraTarget: "auto auto auto",
  },
];

type ModelViewerElement = HTMLElement & {
  cameraOrbit: string;
  getCameraOrbit?: () => { theta: number; phi: number; radius: number };
};

type ModelViewerProps = {
  ref?: (el: ModelViewerElement | null) => void;
  src: string;
  alt: string;
  className: string;
  "camera-controls": boolean;
  "disable-zoom": boolean;
  "disable-pan": boolean;
  "disable-tap": boolean;
  "interpolation-decay": string;
  "min-camera-orbit": string;
  "max-camera-orbit": string;
  "shadow-intensity": string;
  "environment-image": string;
  "camera-orbit": string;
  "camera-target": string;
  "interaction-prompt": string;
  loading: "eager" | "lazy";
  onPointerDown?: () => void;
};

const ModelViewer = "model-viewer" as unknown as ComponentType<ModelViewerProps>;

function DisciplineModelPreview({
  src,
  alt,
  baseTheta,
  basePhi,
  radius,
  cameraOrbit,
  cameraTarget,
  active,
  coverRef,
}: {
  src: string;
  alt: string;
  baseTheta: number;
  basePhi: number;
  radius: string;
  cameraOrbit: string;
  cameraTarget: string;
  active: boolean;
  coverRef: RefObject<HTMLElement | null>;
}) {
  const [registered, setRegistered] = useState(false);
  const viewerRef = useRef<ModelViewerElement | null>(null);
  const activeRef = useRef(active);
  const draggingRef = useRef(false);
  const orbitRef = useRef({
    currentTheta: baseTheta,
    targetTheta: baseTheta,
    currentPhi: basePhi,
    targetPhi: basePhi,
    lastMouseX: null as number | null,
    lastMoveAt: 0,
  });

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    let mounted = true;
    import("@google/model-viewer")
      .then(() => {
        if (mounted) setRegistered(true);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!registered) return;
    const coverEl = coverRef.current;
    if (!coverEl) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const handlePointerMove = (event: PointerEvent) => {
      if (draggingRef.current) return;
      const state = orbitRef.current;
      const rect = coverEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const rawDx = state.lastMouseX === null ? 0 : event.clientX - state.lastMouseX;
      const dx = Math.max(-55, Math.min(55, rawDx));
      state.lastMouseX = event.clientX;
      state.lastMoveAt = performance.now();

      // Seguimiento continuo del mouse: da todas las vueltas necesarias al desplazar el cursor
      const sensitivity = activeRef.current ? 0.92 : 0.44;
      state.targetTheta -= dx * sensitivity;

      // Inclinación vertical suave siguiendo la altura del cursor
      const normY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      state.targetPhi = Math.max(38, Math.min(96, basePhi + normY * 22));
    };

    const handlePointerLeave = () => {
      orbitRef.current.lastMouseX = null;
    };

    const handleGlobalPointerUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      const viewer = viewerRef.current;
      if (viewer?.getCameraOrbit) {
        const orb = viewer.getCameraOrbit();
        const thetaDeg = (orb.theta * 180) / Math.PI;
        const phiDeg = (orb.phi * 180) / Math.PI;
        if (Number.isFinite(thetaDeg) && Number.isFinite(phiDeg)) {
          orbitRef.current.currentTheta = thetaDeg;
          orbitRef.current.targetTheta = thetaDeg;
          orbitRef.current.currentPhi = phiDeg;
          orbitRef.current.targetPhi = phiDeg;
        }
      }
      orbitRef.current.lastMouseX = null;
      orbitRef.current.lastMoveAt = performance.now();
    };

    coverEl.addEventListener("pointermove", handlePointerMove, { passive: true });
    coverEl.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("pointerup", handleGlobalPointerUp, { passive: true });
    window.addEventListener("pointercancel", handleGlobalPointerUp, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const viewer = viewerRef.current;
      const state = orbitRef.current;

      if (viewer && !draggingRef.current) {
        const idleMs = now - state.lastMoveAt;
        if (!reducedMotion && (state.lastMoveAt === 0 || idleMs > 2400)) {
          // Giro suave automático cuando el mouse está quieto o fuera de la portada
          state.targetTheta -= 16 * dt;
          state.targetPhi += (basePhi - state.targetPhi) * Math.min(1, dt * 2);
        }

        const smooth = 1 - Math.exp(-9 * dt);
        state.currentTheta += (state.targetTheta - state.currentTheta) * smooth;
        state.currentPhi += (state.targetPhi - state.currentPhi) * smooth;

        viewer.cameraOrbit = `${state.currentTheta.toFixed(2)}deg ${state.currentPhi.toFixed(2)}deg ${radius}`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      coverEl.removeEventListener("pointermove", handlePointerMove);
      coverEl.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("pointerup", handleGlobalPointerUp);
      window.removeEventListener("pointercancel", handleGlobalPointerUp);
    };
  }, [registered, coverRef, basePhi, radius]);

  return (
    <div className={`cover-model-preview${active ? " is-active" : ""}`}>
      {registered ? (
        <ModelViewer
          ref={(el) => {
            viewerRef.current = el;
          }}
          src={src}
          alt={alt}
          className="cover-model-canvas"
          camera-controls
          disable-zoom
          disable-pan
          disable-tap
          interpolation-decay="55"
          min-camera-orbit="auto 35deg auto"
          max-camera-orbit="auto 100deg auto"
          shadow-intensity=".45"
          environment-image="neutral"
          camera-orbit={cameraOrbit}
          camera-target={cameraTarget}
          interaction-prompt="none"
          loading="eager"
          onPointerDown={() => {
            draggingRef.current = true;
          }}
        />
      ) : (
        <div className="cover-model-loading">
          <span />
        </div>
      )}
    </div>
  );
}

const PLACEHOLDER_CAPTION_RE =
  /^(\d+|portada\s*\d*|por\d*|prueba.*|portadasprue\d*|banner\s*\d*|imagen\s*\d*|foto\s*\d*|sin\s*t[ií]tulo|test|ejemplo)$/i;

function getCoverHeadingParts(rawName?: string | null) {
  const clean = (rawName || "Área de Ciencias y Artes del Hábitat").trim();
  const normalized = clean
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (normalized.includes("ciencias y artes del habitat")) {
    return {
      prefix: "DECANATO DE",
      lead: "CIENCIAS Y ARTES",
      mid: "DEL",
      emphasis: "HÁBITAT",
    };
  }

  const stripped = clean
    .replace(/^(decanatura\s+del?\s+|decanato\s+del?\s+|área\s+de\s+|area\s+de\s+|carrera\s+de\s+)/i, "")
    .trim();
  const isArea = /decanat|[áa]rea/i.test(clean);
  const words = stripped.split(/\s+/).filter(Boolean);

  if (words.length <= 1) {
    return {
      prefix: isArea ? "DECANATO DE" : "CARRERA DE",
      lead: "",
      mid: "",
      emphasis: stripped.toUpperCase(),
    };
  }

  const emphasis = words[words.length - 1].toUpperCase();
  const rest = words.slice(0, -1).join(" ").toUpperCase();
  return {
    prefix: isArea ? "DECANATO DE" : "CARRERA DE",
    lead: rest,
    mid: "",
    emphasis,
  };
}

function getSummaryExcerpt(institution: DescripcionInstitucion): { headline: string; body: string } {
  const source = cleanPlainText(
    institution.institucion_sobre_ins ||
      institution.institucion_mision ||
      institution.institucion_historia
  );
  if (!source) {
    return {
      headline: "El Alto se piensa y se construye desde su gente.",
      body: "Formamos profesionales que transforman el territorio con creatividad, memoria y compromiso.",
    };
  }

  const sentences = source.split(/(?<=[.!?])\s+/).filter(Boolean);
  const first = sentences[0] || source;
  const second = sentences[1] || "";

  const headline = first.length > 110 ? `${first.slice(0, 107).trimEnd()}...` : first;
  const bodyRaw =
    second ||
    (first.length > 110 ? source.slice(107).trim() : cleanPlainText(institution.institucion_mision));
  const body = bodyRaw.length > 140 ? `${bodyRaw.slice(0, 137).trimEnd()}...` : bodyRaw;

  return { headline, body };
}

interface CoverStoryItem {
  id: number | string;
  src: string;
  alt: string;
}

interface PhysicsBody {
  x: number;
  y: number;
  baseX: number;
  targetY: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  angle: number;
  targetAngle: number;
  va: number;
  tiltX: number;
  tiltY: number;
  phase: number;
  swayFreq: number;
  swayAmp: number;
  w: number;
  h: number;
  releaseAt: number;
  zIndex: number;
  dragging: boolean;
  landed: boolean;
}

interface DragState {
  index: number;
  pointerId: number;
  offsetX: number;
  offsetY: number;
  startClientX: number;
  startClientY: number;
  lastClientX: number;
  lastClientY: number;
  lastTime: number;
  vx: number;
  vy: number;
  moved: number;
}

function CoverPhysicsStage({
  stories,
  activeIndex,
  onSelect,
  onImageError,
}: {
  stories: CoverStoryItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onImageError: (src: string) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const surfaceRippleRef = useRef<HTMLSpanElement>(null);
  const bodiesRef = useRef<PhysicsBody[]>([]);
  const dragRef = useRef<DragState | null>(null);
  const zCounterRef = useRef(10);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);

  const storiesSignature = stories.map((s) => `${s.id}:${s.src}`).join("|");
  const storiesCountRef = useRef(stories.length);
  storiesCountRef.current = stories.length;

  const triggerSurfaceImpact = useCallback((impactX: number, impactY: number, strength: number) => {
    const ripple = surfaceRippleRef.current;
    if (!ripple) return;

    const clampedStrength = Math.min(1, Math.max(0.3, strength));
    ripple.style.left = `${impactX}px`;
    ripple.style.top = `${impactY}px`;
    ripple.style.setProperty("--impact-scale", String(0.85 + clampedStrength * 0.65));
    ripple.classList.remove("is-pulsing");
    void ripple.offsetWidth;
    ripple.classList.add("is-pulsing");
  }, []);

  const applyBodyTransform = useCallback((index: number, body: PhysicsBody, now: number) => {
    const el = cardRefs.current[index];
    if (!el) return;

    if (!body.dragging && now < body.releaseAt) {
      el.style.opacity = "0";
      el.style.pointerEvents = "none";
      return;
    }

    const heightRatio = Math.max(0, Math.min(1, body.z / 420));
    const scale = 1 + heightRatio * 0.82;
    const opacity = body.z > 320 ? Math.max(0.15, 1 - (body.z - 320) / 115) : 1;

    el.style.opacity = opacity.toFixed(3);
    el.style.pointerEvents = "auto";
    el.style.width = `${body.w}px`;
    el.style.height = `${body.h}px`;
    el.style.zIndex = String(body.zIndex);
    el.style.transform = `translate3d(${body.x.toFixed(1)}px, ${body.y.toFixed(1)}px, 0) perspective(900px) rotateX(${body.tiltX.toFixed(1)}deg) rotateY(${body.tiltY.toFixed(1)}deg) rotate(${body.angle.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

    const shadowY = Math.round(10 + heightRatio * 48);
    const shadowBlur = Math.round(22 + heightRatio * 46);
    const shadowAlpha = (0.34 - heightRatio * 0.14).toFixed(2);
    el.style.boxShadow = `0 ${shadowY}px ${shadowBlur}px rgba(24, 18, 15, ${shadowAlpha}), 0 2px 8px rgba(24, 18, 15, 0.18)`;
  }, []);

  const spawnDrop = useCallback(
    (stagger = true) => {
      const stage = stageRef.current;
      const count = storiesCountRef.current;
      if (!stage || count === 0) return;

      const rect = stage.getBoundingClientRect();
      const stageW = Math.max(rect.width, 280);
      const stageH = Math.max(rect.height, 360);
      // Tamaño grande y legible manteniendo buena separación en la portada
      const cardW = Math.round(Math.min(Math.max(stageW * 0.45, 134), 192));
      const cardH = Math.round(cardW * 1.18);
      const now = performance.now();

      const availW = Math.max(16, stageW - cardW - 16);
      const availH = Math.max(16, stageH - cardH - 20);

      // Posiciones bien separadas en cuadrícula orgánica (nunca encimadas)
      const landingSpots = [
        { fx: 0.03, fy: 0.04, rot: -5 },
        { fx: 0.97, fy: 0.12, rot: 6 },
        { fx: 0.06, fy: 0.88, rot: 4 },
        { fx: 0.95, fy: 0.94, rot: -5 },
        { fx: 0.5, fy: 0.5, rot: 2 },
      ];

      const bodies: PhysicsBody[] = Array.from({ length: count }, (_, idx) => {
        const spot = landingSpots[idx % landingSpots.length];
        const landX = Math.max(8, Math.min(stageW - cardW - 8, 8 + availW * spot.fx));
        const landY = Math.max(8, Math.min(stageH - cardH - 12, 8 + availH * spot.fy));

        return {
          x: landX,
          y: Math.max(-cardH * 0.6, landY - 120),
          baseX: landX,
          targetY: landY,
          vx: 0,
          vy: 0,
          z: 360,
          vz: -115,
          angle: spot.rot,
          targetAngle: spot.rot,
          va: 0,
          tiltX: 22,
          tiltY: 0,
          phase: idx * 1.65,
          swayFreq: 2.3 + (idx % 3) * 0.35,
          swayAmp: 34 + (idx % 2) * 14,
          w: cardW,
          h: cardH,
          // Caída pausada UNA POR UNA como hojas de otoño (cada ~1.4s)
          releaseAt: stagger ? now + 300 + idx * 1400 : now + idx * 750,
          zIndex: 10 + idx,
          dragging: false,
          landed: false,
        };
      });

      zCounterRef.current = 10 + count + 2;
      bodiesRef.current = bodies;
      bodies.forEach((b, idx) => applyBodyTransform(idx, b, now));
    },
    [applyBodyTransform]
  );

  const dropSingleFromHand = useCallback(
    (index: number) => {
      const stage = stageRef.current;
      const body = bodiesRef.current[index];
      if (!stage || !body || body.dragging) return;

      const rect = stage.getBoundingClientRect();
      const stageW = Math.max(rect.width, 280);
      const stageH = Math.max(rect.height, 360);
      const availW = Math.max(16, stageW - body.w - 16);
      const availH = Math.max(16, stageH - body.h - 20);

      const landingSpots = [
        { fx: 0.04, fy: 0.06, rot: -5 },
        { fx: 0.96, fy: 0.14, rot: 6 },
        { fx: 0.08, fy: 0.86, rot: 4 },
        { fx: 0.94, fy: 0.92, rot: -5 },
        { fx: 0.5, fy: 0.5, rot: 2 },
      ];
      const spot = landingSpots[index % landingSpots.length];
      const jitterX = (Math.random() - 0.5) * 10;
      const jitterY = (Math.random() - 0.5) * 10;
      const landX = Math.max(8, Math.min(stageW - body.w - 8, 8 + availW * spot.fx + jitterX));
      const landY = Math.max(8, Math.min(stageH - body.h - 12, 8 + availH * spot.fy + jitterY));

      zCounterRef.current += 1;
      body.zIndex = zCounterRef.current;
      body.baseX = landX;
      body.targetY = landY;
      body.x = landX;
      body.y = Math.max(-body.h * 0.6, landY - 120);
      body.vx = 0;
      body.vy = 0;
      body.z = 360;
      body.vz = -115;
      body.targetAngle = spot.rot + (Math.random() - 0.5) * 4;
      body.angle = body.targetAngle;
      body.va = 0;
      body.tiltX = 22;
      body.tiltY = 0;
      body.phase = Math.random() * Math.PI * 2;
      body.releaseAt = performance.now();
      body.landed = false;

      applyBodyTransform(index, body, performance.now());
    },
    [applyBodyTransform]
  );

  useEffect(() => {
    if (stories.length === 0) return;
    spawnDrop(true);

    let rafId = 0;
    let lastTime = performance.now();
    let nextAutoIdx = 0;
    // Después de la cascada inicial, sigue cayendo suavemente una hoja/foto cada ~3.4s
    let nextAutoDropAt = performance.now() + 300 + stories.length * 1400 + 3000;

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;

      const stage = stageRef.current;
      const bodies = bodiesRef.current;

      if (!dragRef.current && bodies.length > 0 && now >= nextAutoDropAt) {
        dropSingleFromHand(nextAutoIdx % bodies.length);
        nextAutoIdx = (nextAutoIdx + 1) % bodies.length;
        nextAutoDropAt = now + 3400;
      }
      if (stage && bodies.length > 0 && dt > 0) {
        const rect = stage.getBoundingClientRect();
        const stageW = Math.max(rect.width, 280);
        const stageH = Math.max(rect.height, 360);

        for (let i = 0; i < bodies.length; i++) {
          const b = bodies[i];
          if (b.dragging) {
            b.z += (80 - b.z) * Math.min(1, dt * 14);
            b.tiltX += (6 - b.tiltX) * Math.min(1, dt * 10);
            b.tiltY += (0 - b.tiltY) * Math.min(1, dt * 10);
            applyBodyTransform(i, b, now);
            continue;
          }

          if (now < b.releaseAt) {
            applyBodyTransform(i, b, now);
            continue;
          }

          if (!b.landed && b.z > 0) {
            // Caída suave tipo hoja de otoño: velocidad terminal lenta + vaivén pendular lateral + balanceo 3D
            b.phase += dt * b.swayFreq;
            const progress = Math.max(0, Math.min(1, b.z / 360));

            // Descenso flotante con ligera pausa en los extremos del vaivén (como una hoja real)
            const flutterLift = Math.abs(Math.cos(b.phase)) * 34;
            const fallSpeed = Math.max(82, 165 - flutterLift);
            b.z = Math.max(0, b.z - fallSpeed * dt);

            // Vaivén horizontal que se amortigua suavemente al acercarse a la superficie
            const swayOffset = Math.sin(b.phase) * b.swayAmp * progress;
            b.x = b.baseX + swayOffset;
            b.y = b.targetY - 115 * progress;

            // Rotación e inclinación 3D sincronizadas con el vaivén del aire
            b.angle = b.targetAngle + Math.cos(b.phase) * 18 * progress;
            b.tiltX = (14 + Math.sin(b.phase * 1.4) * 12) * progress;
            b.tiltY = Math.cos(b.phase) * 26 * progress;

            // Aterrizaje delicado sobre la superficie
            if (b.z <= 0.5) {
              b.z = 0;
              b.vz = 0;
              b.x = b.baseX;
              b.y = b.targetY;
              b.angle = b.targetAngle;
              b.tiltX = 0;
              b.tiltY = 0;
              b.landed = true;
              triggerSurfaceImpact(b.x + b.w * 0.5, b.y + b.h * 0.5, 0.55);
            }
          } else if (b.z > 0 || b.vz !== 0) {
            // Caída después de que el usuario soltó/lanzó manualmente una foto
            b.vz -= 1250 * dt;
            b.z += b.vz * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.angle += b.va * dt;
            b.vx *= Math.pow(0.94, dt * 60);
            b.vy *= Math.pow(0.94, dt * 60);
            b.va *= Math.pow(0.93, dt * 60);
            b.tiltX += (0 - b.tiltX) * Math.min(1, dt * 6);
            b.tiltY += (0 - b.tiltY) * Math.min(1, dt * 6);

            if (b.z <= 0) {
              b.z = 0;
              b.vz = 0;
              b.tiltX = 0;
              b.tiltY = 0;
              triggerSurfaceImpact(b.x + b.w * 0.5, b.y + b.h * 0.5, 0.65);
            }
          } else {
            // Deslizamiento suave con fricción al reposar
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.angle += b.va * dt;
            const tableFriction = Math.pow(0.84, dt * 60);
            b.vx *= tableFriction;
            b.vy *= tableFriction;
            b.va *= tableFriction;
            if (Math.abs(b.vx) < 3) b.vx = 0;
            if (Math.abs(b.vy) < 3) b.vy = 0;
            if (Math.abs(b.va) < 0.8) b.va = 0;
          }

          // Límites del área de portada
          if (b.x < 6) {
            b.x = 6;
            if (b.vx < 0) b.vx = -b.vx * 0.35;
          } else if (b.x + b.w > stageW - 6) {
            b.x = stageW - 6 - b.w;
            if (b.vx > 0) b.vx = -b.vx * 0.35;
          }
          if (b.y < 6) {
            b.y = 6;
            if (b.vy < 0) b.vy = -b.vy * 0.35;
          } else if (b.y + b.h > stageH - 10) {
            b.y = stageH - 10 - b.h;
            if (b.vy > 0) b.vy = -b.vy * 0.35;
          }

          applyBodyTransform(i, b, now);
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    const resizeObserver = new ResizeObserver(() => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const stageW = Math.max(rect.width, 280);
      const stageH = Math.max(rect.height, 360);
      const cardW = Math.round(Math.min(Math.max(stageW * 0.45, 134), 192));
      const cardH = Math.round(cardW * 1.18);
      const now = performance.now();

      bodiesRef.current.forEach((b, idx) => {
        b.w = cardW;
        b.h = cardH;
        b.baseX = Math.max(8, Math.min(stageW - cardW - 8, b.baseX));
        b.targetY = Math.max(8, Math.min(stageH - cardH - 12, b.targetY));
        b.x = Math.max(6, Math.min(stageW - cardW - 6, b.x));
        b.y = Math.max(6, Math.min(stageH - cardH - 10, b.y));
        applyBodyTransform(idx, b, now);
      });
    });

    if (stageRef.current) resizeObserver.observe(stageRef.current);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [storiesSignature, stories.length, spawnDrop, dropSingleFromHand, triggerSurfaceImpact, applyBodyTransform]);

  const handlePointerDown = (index: number, event: ReactPointerEvent<HTMLElement>) => {
    const stage = stageRef.current;
    const body = bodiesRef.current[index];
    if (!stage || !body) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const stageRect = stage.getBoundingClientRect();
    const pointerX = event.clientX - stageRect.left;
    const pointerY = event.clientY - stageRect.top;

    zCounterRef.current += 1;
    body.zIndex = zCounterRef.current;
    body.dragging = true;
    body.landed = true;
    body.vx = 0;
    body.vy = 0;
    body.vz = 0;
    body.va = 0;

    dragRef.current = {
      index,
      pointerId: event.pointerId,
      offsetX: pointerX - body.x,
      offsetY: pointerY - body.y,
      startClientX: event.clientX,
      startClientY: event.clientY,
      lastClientX: event.clientX,
      lastClientY: event.clientY,
      lastTime: performance.now(),
      vx: 0,
      vy: 0,
      moved: 0,
    };

    setDraggingIdx(index);
    applyBodyTransform(index, body, performance.now());
  };

  const handlePointerMove = (index: number, event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const stage = stageRef.current;
    const body = bodiesRef.current[index];
    if (!drag || drag.index !== index || drag.pointerId !== event.pointerId || !stage || !body) {
      return;
    }

    const now = performance.now();
    const dt = Math.max((now - drag.lastTime) / 1000, 0.004);
    const dx = event.clientX - drag.lastClientX;
    const dy = event.clientY - drag.lastClientY;

    drag.moved += Math.hypot(dx, dy);
    const instantVx = dx / dt;
    const instantVy = dy / dt;
    drag.vx = drag.vx * 0.55 + instantVx * 0.45;
    drag.vy = drag.vy * 0.55 + instantVy * 0.45;
    drag.lastClientX = event.clientX;
    drag.lastClientY = event.clientY;
    drag.lastTime = now;

    const stageRect = stage.getBoundingClientRect();
    const nextX = event.clientX - stageRect.left - drag.offsetX;
    const nextY = event.clientY - stageRect.top - drag.offsetY;

    body.x = Math.max(-16, Math.min(stageRect.width - body.w + 16, nextX));
    body.y = Math.max(-16, Math.min(stageRect.height - body.h + 16, nextY));
    body.angle = Math.max(-22, Math.min(22, drag.vx * 0.015));

    applyBodyTransform(index, body, now);
  };

  const finishDrag = (index: number, event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const body = bodiesRef.current[index];
    if (!drag || drag.index !== index || drag.pointerId !== event.pointerId || !body) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    body.dragging = false;
    setDraggingIdx(null);
    dragRef.current = null;

    if (drag.moved < 8) {
      // Clic rápido: activa la portada de fondo y deja caer la foto suavemente sobre la pantalla
      onSelect(index);
      body.z = Math.max(body.z, 95);
      body.vz = -160;
      body.va = (index % 2 === 0 ? -1 : 1) * 18;
    } else {
      // Lanzamiento físico sobre la superficie al soltar desde la mano
      body.vx = Math.max(-1200, Math.min(1200, drag.vx * 0.65));
      body.vy = Math.max(-1200, Math.min(1200, drag.vy * 0.65));
      body.vz = -180;
      body.va = Math.max(-140, Math.min(140, drag.vx * 0.1));
    }

    applyBodyTransform(index, body, performance.now());
  };

  if (stories.length === 0) return null;

  return (
    <aside className="cover-physics-stage" aria-label="Portadas interactivas">
      <div className="cover-physics-bar">
        <span className="cover-physics-note">
          Portadas <b>01—{String(stories.length).padStart(2, "0")}</b>
        </span>
        <button
          type="button"
          className="cover-physics-replay"
          onClick={() => spawnDrop(true)}
          title="Soltar las fotos desde arriba nuevamente"
        >
          <RotateCcw size={11} aria-hidden="true" />
          <span>Soltar</span>
        </button>
      </div>

      <div className="cover-physics-arena" ref={stageRef}>
        {stories.map((story, index) => (
          <figure
            key={story.id}
            ref={(el) => {
              cardRefs.current[index] = el;
            }}
            className={`cover-physics-card${index === activeIndex ? " is-current" : ""}${
              draggingIdx === index ? " is-dragging" : ""
            }`}
            role="button"
            tabIndex={0}
            aria-label={`Portada ${index + 1}: ${story.alt}. Arrastra para lanzar o haz clic para mostrar de fondo.`}
            onPointerDown={(e) => handlePointerDown(index, e)}
            onPointerMove={(e) => handlePointerMove(index, e)}
            onPointerUp={(e) => finishDrag(index, e)}
            onPointerCancel={(e) => finishDrag(index, e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(index);
                const body = bodiesRef.current[index];
                if (body) {
                  body.z = 95;
                  body.vz = -160;
                  body.va = 22;
                }
              }
            }}
          >
            <div className="cover-physics-photo">
              <img
                src={story.src}
                alt={story.alt}
                draggable={false}
                loading="eager"
                decoding="async"
                onError={() => onImageError(story.src)}
              />
            </div>
            <figcaption className="cover-physics-caption">
              <span>{story.alt}</span>
              <b>{String(index + 1).padStart(2, "0")}</b>
            </figcaption>
          </figure>
        ))}

        {/* Onda de impacto justo donde cada foto cae sobre la pantalla */}
        <span className="cover-surface-ripple" ref={surfaceRippleRef} aria-hidden="true" />
      </div>

      <p className="cover-physics-hint" aria-hidden="true">
        Toca para ver de fondo · arrastra o suelta de nuevo
      </p>
    </aside>
  );
}

export function CoverSection({
  institution,
  portadas,
}: {
  institution: DescripcionInstitucion;
  portadas: Portada[];
}) {
  const coverRef = useRef<HTMLElement>(null);
  const [activeDiscipline, setActiveDiscipline] = useState<string | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [logoFailed, setLogoFailed] = useState(false);

  const validPortadas: CoverStoryItem[] = portadas
    .map((item, idx) => {
      const src = item.portada_imagen ? api.utils.buildImageUrl(item.portada_imagen) : "";
      const rawTitle = (item.portada_titulo || "").trim();
      const label =
        rawTitle && !PLACEHOLDER_CAPTION_RE.test(rawTitle)
          ? rawTitle
          : `${institution.institucion_nombre || "Portada"} · ${String(idx + 1).padStart(2, "0")}`;
      return {
        id: item.portada_id || idx,
        src,
        alt: label,
      };
    })
    .filter((item) => item.src && !failedImages[item.src]);

  const coverStories = validPortadas.slice(0, 5);
  const safeSlideIndex = validPortadas.length > 0 ? activeSlide % validPortadas.length : 0;

  useEffect(() => {
    setLogoFailed(false);
  }, [institution.institucion_logo]);

  useEffect(() => {
    if (validPortadas.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % validPortadas.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [validPortadas.length]);

  const handleImageError = useCallback((src: string) => {
    setFailedImages((prev) => ({ ...prev, [src]: true }));
  }, []);

  const activateDiscipline = (label: string) => setActiveDiscipline(label);
  const heading = getCoverHeadingParts(institution.institucion_nombre);
  const excerpt = getSummaryExcerpt(institution);
  const logoUrl = !logoFailed ? resolveInstitutionLogo(institution.institucion_logo) : null;
  const initials = (institution.institucion_iniciales || "UPEA").slice(0, 5).toUpperCase();

  return (
    <section ref={coverRef} className="reels-intro cover-landing" aria-labelledby="cover-title">
      {validPortadas.length > 0 ? (
        validPortadas.map((slide, index) => (
          <img
            key={slide.id}
            className="cover-backdrop"
            src={slide.src}
            alt={slide.alt}
            style={{
              opacity: index === safeSlideIndex ? 1 : 0,
              transition: "opacity 900ms ease",
            }}
            onError={() => handleImageError(slide.src)}
          />
        ))
      ) : (
        <img
          className="cover-backdrop"
          src="/images/portada.png"
          alt={institution.institucion_nombre || "Portada institucional"}
        />
      )}
      <div className="cover-wash" aria-hidden="true" />

      <style>{`
        /* Composición principal con logo institucional protagónico */
        .cover-landing .cover-center{left:5.5%;top:11%;width:min(55%,730px);max-width:730px}
        .cover-brand-hero{display:flex;align-items:center;gap:clamp(18px,2.2vw,30px)}
        .cover-brand-titles{min-width:0;flex:1}
        .cover-institution-seal{position:relative;flex:0 0 auto;width:clamp(124px,13vw,184px);height:clamp(124px,13vw,184px);display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 32% 28%,#fffffffa,#f6f0e6f0 72%,#ebe1d3ea);border:2px solid rgba(255,255,255,.92);box-shadow:0 22px 48px rgba(27,20,17,.26),0 6px 16px color-mix(in srgb,var(--brand-primary) 24%,transparent),inset 0 1px 0 #fff;transition:transform .4s cubic-bezier(.2,.8,.2,1),box-shadow .4s}
        .cover-institution-seal:before{content:"";position:absolute;inset:-9px;border-radius:50%;border:1.5px dashed color-mix(in srgb,var(--brand-primary) 65%,transparent);animation:cover-seal-orbit 34s linear infinite;pointer-events:none}
        .cover-institution-seal:after{content:"";position:absolute;inset:7px;border-radius:50%;border:1px solid color-mix(in srgb,var(--brand-secondary) 35%,transparent);pointer-events:none}
        .cover-institution-seal:hover{transform:translateY(-3px) scale(1.035);box-shadow:0 28px 56px rgba(27,20,17,.32),0 8px 22px color-mix(in srgb,var(--brand-primary) 34%,transparent)}
        .cover-institution-seal img{display:block;width:82%;height:82%;object-fit:contain;object-position:center;filter:drop-shadow(0 5px 10px rgba(32,24,20,.14))}
        .cover-institution-monogram{color:var(--brand-secondary);font:800 clamp(28px,3vw,42px)/1 var(--architect);letter-spacing:.04em}
        @keyframes cover-seal-orbit{to{transform:rotate(360deg)}}

        /* Zona interactiva de caída y rebote de fotos de portada */
        .cover-physics-stage{position:absolute;z-index:4;top:4%;right:2.4%;bottom:11%;width:clamp(300px,35vw,470px);display:flex;flex-direction:column;pointer-events:none}
        .cover-physics-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 6px 8px;pointer-events:auto}
        .cover-physics-note{display:flex;align-items:center;gap:9px;color:#322d2a;font:700 9px/1 var(--mono);letter-spacing:.16em;text-transform:uppercase;text-shadow:0 1px 8px rgba(246,241,234,.9)}
        .cover-physics-note:before{content:"";width:22px;height:1px;background:var(--brand-primary)}
        .cover-physics-note b{color:var(--brand-secondary);font-weight:700}
        .cover-physics-replay{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border:1px solid color-mix(in srgb,var(--brand-primary) 50%,transparent);border-radius:999px;background:rgba(248,243,235,.88);backdrop-filter:blur(8px);color:var(--brand-secondary);font:700 9px/1 var(--mono);letter-spacing:.1em;text-transform:uppercase;cursor:pointer;transition:background .2s,color .2s,transform .2s}
        .cover-physics-replay:hover{background:var(--brand-primary);color:var(--brand-on-primary);transform:translateY(-1px)}
        .cover-physics-replay:active{transform:scale(.95)}
        .cover-physics-arena{position:relative;flex:1;min-height:0;overflow:visible;pointer-events:none}
        .cover-physics-card{position:absolute;top:0;left:0;margin:0;padding:7px 7px 30px;border-radius:4px;background:#f7f2ea;color:#2c2927;opacity:0;transform:translate3d(0,-140vh,0);box-shadow:0 18px 34px rgba(28,22,19,.32),0 2px 6px rgba(28,22,19,.18);pointer-events:auto;cursor:grab;user-select:none;-webkit-user-select:none;touch-action:none;will-change:transform;transform-origin:50% 50%;transition:box-shadow .2s ease}
        .cover-physics-card:before{position:absolute;z-index:2;top:12px;left:12px;width:12px;height:12px;border-top:1.5px solid rgba(255,255,255,.88);border-left:1.5px solid rgba(255,255,255,.88);content:"";pointer-events:none}
        .cover-physics-card.is-current{outline:2px solid var(--brand-primary);box-shadow:0 22px 44px color-mix(in srgb,var(--brand-primary) 35%,transparent),0 6px 14px rgba(28,22,19,.24)}
        .cover-physics-card.is-dragging{cursor:grabbing;box-shadow:0 32px 58px rgba(24,18,16,.44),0 8px 18px color-mix(in srgb,var(--brand-primary) 30%,transparent)}
        .cover-physics-card:focus-visible{outline:3px solid var(--brand-primary);outline-offset:4px}
        .cover-physics-photo{position:relative;width:100%;height:100%;overflow:hidden;border-radius:2px;background:#d6cec4}
        .cover-physics-photo img{display:block;width:100%;height:100%;object-fit:cover;object-position:center;pointer-events:none;filter:saturate(.9) contrast(1.03)}
        .cover-physics-card.is-current .cover-physics-photo img,.cover-physics-card:hover .cover-physics-photo img{filter:saturate(1.06) contrast(1.05)}
        .cover-physics-caption{position:absolute;left:9px;right:9px;bottom:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;pointer-events:none}
        .cover-physics-caption span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#393330;font:italic 600 10px/1.1 var(--serif)}
        .cover-physics-caption b{flex:0 0 auto;color:var(--brand-secondary);font:700 8px/1 var(--mono);letter-spacing:.08em}

        /* Onda de impacto al aterrizar cada foto sobre la pantalla */
        .cover-surface-ripple{position:absolute;z-index:1;top:50%;left:50%;width:150px;height:150px;border-radius:50%;border:2px solid color-mix(in srgb,var(--brand-primary) 55%,transparent);background:radial-gradient(circle,color-mix(in srgb,var(--brand-primary) 26%,transparent),color-mix(in srgb,var(--brand-secondary) 10%,transparent) 55%,transparent 75%);transform:translate(-50%,-50%) scale(.2);opacity:0;pointer-events:none}
        .cover-surface-ripple.is-pulsing{animation:cover-impact-flash .52s cubic-bezier(.15,.8,.25,1) forwards}
        @keyframes cover-impact-flash{0%{opacity:.9;transform:translate(-50%,-50%) scale(.25)}55%{opacity:.45;transform:translate(-50%,-50%) scale(var(--impact-scale,1.15))}100%{opacity:0;transform:translate(-50%,-50%) scale(calc(var(--impact-scale,1.15) * 1.45))}}
        .cover-physics-hint{margin:4px 6px 0;text-align:right;color:#3d3632;font:600 9px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;opacity:.78;text-shadow:0 1px 6px rgba(246,241,234,.9)}

        /* Selector compacto para móvil donde la columna lateral se oculta */
        .cover-mobile-thumbs{display:none}

        @media(prefers-reduced-motion:reduce){.cover-institution-seal:before,.cover-surface-ripple{animation:none!important}}
        @media(max-width:1180px){
          .cover-landing .cover-center{left:4%;top:9%;width:min(55%,620px)}
          .cover-institution-seal{width:clamp(102px,11.5vw,144px);height:clamp(102px,11.5vw,144px)}
          .cover-physics-stage{right:1.6%;top:4%;bottom:16%;width:clamp(260px,36vw,380px)}
        }
        @media(max-width:960px){
          .cover-landing{min-height:740px}
          .cover-landing .cover-center{left:4.5%;top:7%;width:min(56%,470px)}
          .cover-brand-hero{flex-direction:column;align-items:flex-start;gap:12px}
          .cover-institution-seal{width:104px;height:104px}
          .cover-physics-stage{top:4%;bottom:28%;right:2%;width:clamp(220px,36vw,310px)}
          .cover-physics-hint{font-size:8px}
        }
        @media(max-width:680px){
          .cover-landing{display:flex!important;flex-direction:column;justify-content:space-between;align-items:center;height:auto!important;min-height:calc(100svh - 70px)!important;max-height:none!important;padding:24px 5vw 20px!important;gap:16px}
          .cover-landing .cover-center{position:relative!important;left:auto!important;top:auto!important;width:100%!important;max-width:540px;transform:none!important}
          .cover-brand-hero{flex-direction:row;align-items:center;gap:14px}
          .cover-institution-seal{width:88px;height:88px}
          .cover-institution-seal:before{inset:-6px}
          .cover-physics-stage{display:none}
          .cover-mobile-thumbs{position:relative;z-index:4;display:flex;align-items:center;gap:8px;margin-top:14px;overflow-x:auto;padding:2px 2px 4px;-webkit-overflow-scrolling:touch}
          .cover-mobile-thumb{flex:0 0 68px;height:48px;padding:2px;border:2px solid rgba(255,255,255,.85);border-radius:7px;background:#f4eee6;overflow:hidden;cursor:pointer;box-shadow:0 6px 14px rgba(25,20,18,.26);transition:transform .2s,border-color .2s}
          .cover-mobile-thumb.is-current{border-color:var(--brand-primary);transform:translateY(-2px)}
          .cover-mobile-thumb img{display:block;width:100%;height:100%;object-fit:cover;border-radius:4px}
        }
        @media(max-width:420px){
          .cover-landing{padding:18px 4.5vw 16px!important}
          .cover-brand-hero{gap:11px}
          .cover-institution-seal{width:74px;height:74px}
          .cover-institution-seal:before{inset:-5px}
          .cover-landing .cover-center h1{font-size:clamp(30px,9.4vw,42px)!important}
          .cover-landing .cover-prefix{font-size:18px!important}
          .cover-landing .cover-script{font-size:17px!important;margin-bottom:8px!important}
        }
      `}</style>

      <style>{`
        .cover-disciplines .cover-discipline{position:relative;display:flex;min-width:0;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:3px 12px;color:#fff;text-align:center;font:500 12px var(--sans);cursor:default;transition:color .2s,background .2s}
        .cover-disciplines .cover-discipline+.cover-discipline:before{position:absolute;top:8px;bottom:8px;left:0;width:1px;background:#ffffff48;content:""}
        .cover-disciplines .cover-discipline>svg{width:26px;height:26px;stroke-width:1.5;transition:transform .25s,color .25s}
        .cover-disciplines .cover-discipline:hover,.cover-disciplines .cover-discipline:focus-visible,.cover-disciplines .cover-discipline.is-active{color:var(--brand-primary-light)}
        .cover-disciplines .cover-discipline:hover>svg,.cover-disciplines .cover-discipline:focus-visible>svg,.cover-disciplines .cover-discipline.is-active>svg{transform:translateY(-2px) scale(1.08)}
        .cover-disciplines .cover-discipline:focus-visible{outline:1px solid #ffffffa0;outline-offset:-5px}
        .cover-disciplines{width:min(520px,72vw);grid-template-columns:repeat(2,minmax(0,1fr))}
        .cover-model-preview{position:absolute;z-index:20;left:50%;bottom:calc(100% + 8px);display:grid;width:194px;height:234px;place-items:center;overflow:visible;transform:translateX(-50%);transform-origin:50% 100%;background:transparent;pointer-events:auto;cursor:grab;transition:transform .35s cubic-bezier(.2,.7,.2,1);filter:drop-shadow(0 10px 10px #17131342)}
        .cover-model-preview:active{cursor:grabbing}
        .cover-discipline.is-active .cover-model-preview{transform:translate(-50%,-3px) scale(1.1);filter:drop-shadow(0 15px 13px #17131358)}
        .cover-model-canvas{position:absolute;inset:0;display:block;width:100%;height:100%;--poster-color:transparent;background:transparent!important;--progress-bar-color:transparent;--progress-bar-height:0px}
        .cover-model-loading{position:absolute;inset:0;display:grid;place-items:center}
        .cover-model-loading span{width:20px;height:20px;border:1px solid #98291f;border-top-color:transparent;border-radius:50%;animation:cover-model-spin .8s linear infinite}
        @keyframes cover-model-spin{to{transform:rotate(360deg)}}
        @media(prefers-reduced-motion:reduce){.cover-discipline>svg,.cover-model-loading span{animation:none;transition:none}}
        @media(max-width:960px){.cover-disciplines{bottom:7%;width:min(440px,78vw);min-height:70px}.cover-model-preview{width:146px;height:176px}}
        @media(max-width:680px){.cover-landing .cover-disciplines{position:relative!important;left:auto!important;bottom:auto!important;transform:none!important;width:min(100%,440px);min-height:76px;margin:148px auto 0;padding:8px 8px;border-radius:28px;grid-template-columns:repeat(2,minmax(0,1fr))}.cover-disciplines .cover-discipline{gap:4px;padding:4px 6px;font-size:11px}.cover-disciplines .cover-discipline>svg{width:20px;height:20px}.cover-model-preview{bottom:calc(100% + 6px);width:124px;height:142px}.cover-discipline.is-active .cover-model-preview{transform:translate(-50%,-2px) scale(1.06)}.cover-landing .cover-scroll{position:relative!important;left:auto!important;bottom:auto!important;transform:none!important;width:min(280px,72%);margin-top:2px}}
        @media(max-width:420px){.cover-landing .cover-disciplines{margin-top:132px;min-height:70px}.cover-model-preview{width:110px;height:126px}.cover-disciplines .cover-discipline{font-size:10px}}
      `}</style>

      <style>{`
        .cover-campus-note{display:flex;flex-direction:column;align-items:flex-start;gap:12px;width:min(480px,100%);margin:clamp(16px,2.2vw,26px) 0 0;padding:0;border:0;color:#282624;text-align:left}
        .cover-campus-signature{position:relative;display:flex;align-items:center;gap:12px;width:100%;padding-top:11px;border-top:1px solid #302b3652}
        .cover-campus-signature:before{position:absolute;top:-1px;left:0;width:64px;height:2px;background:var(--brand-primary);content:""}
        .cover-campus-signature b{color:#302b36;font:700 10px/1.35 var(--sans);letter-spacing:.18em}
        .cover-campus-note figcaption{display:flex;flex-direction:column;gap:5px;min-width:0}
        .cover-campus-note strong{max-width:450px;color:#29252a;font:italic 600 clamp(15px,1.35vw,19px)/1.16 var(--serif);letter-spacing:-.025em}
        .cover-campus-note figcaption span{max-width:420px;color:#504944;font:500 clamp(10px,.85vw,12px)/1.45 var(--sans);letter-spacing:.015em}
        @media(max-width:850px){.cover-campus-note{width:min(360px,100%);gap:9px;margin-top:13px}.cover-campus-note strong{font-size:13px}.cover-campus-note figcaption span{font-size:10px}}
        @media(max-width:600px){.cover-campus-note{width:min(340px,96%);gap:8px;margin-top:12px}.cover-campus-signature{gap:8px;padding-top:8px}.cover-campus-signature:before{width:44px}.cover-campus-signature b{font-size:8px;letter-spacing:.13em}.cover-campus-note figcaption{gap:3px}.cover-campus-note strong{font-size:13px}.cover-campus-note figcaption span{font-size:9px;line-height:1.35}}
      `}</style>

      <CoverPhysicsStage
        stories={coverStories}
        activeIndex={safeSlideIndex}
        onSelect={setActiveSlide}
        onImageError={handleImageError}
      />

      <div className="cover-center">
        <div className="cover-brand-hero">
          <div className="cover-institution-seal" aria-label={`Logo oficial de ${institution.institucion_nombre}`}>
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`Logo oficial de ${institution.institucion_nombre}`}
                loading="eager"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <span className="cover-institution-monogram">{initials}</span>
            )}
          </div>

          <div className="cover-brand-titles">
            <p className="cover-script">Diseñamos, construimos y creamos...</p>
            <span className="cover-rule" aria-hidden="true" />
            <p className="cover-prefix">{heading.prefix}</p>
            <h1 id="cover-title">
              {heading.lead && (
                <>
                  {heading.lead}
                  <br />
                </>
              )}
              {heading.mid ? `${heading.mid} ` : ""}
              <em>{heading.emphasis}</em>
            </h1>
          </div>
        </div>

        <figure className="cover-campus-note">
          <figcaption>
            <strong>{excerpt.headline}</strong>
            {excerpt.body && <span>{excerpt.body}</span>}
          </figcaption>
          <div className="cover-campus-signature">
            <b>UNIVERSIDAD PÚBLICA DE EL ALTO · {initials}</b>
          </div>
        </figure>

        {coverStories.length > 1 && (
          <div className="cover-mobile-thumbs" aria-label="Seleccionar portada">
            {coverStories.map((story, idx) => (
              <button
                key={story.id}
                type="button"
                className={`cover-mobile-thumb${idx === safeSlideIndex ? " is-current" : ""}`}
                aria-label={`Ver portada ${idx + 1}`}
                onClick={() => setActiveSlide(idx)}
              >
                <img src={story.src} alt={story.alt} />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="cover-disciplines" role="group" aria-label="Campos de estudio">
        {disciplines.map(({ label, Icon, model, modelAlt, baseTheta, basePhi, radius, cameraOrbit, cameraTarget }) => {
          const active = activeDiscipline === label;
          const slug = label === "Arquitectura" ? "architecture" : "arts";
          return (
            <div
              className={`cover-discipline cover-discipline-${slug}${active ? " is-active" : ""}`}
              key={label}
              tabIndex={0}
              role="group"
              aria-label={`${label}, modelo 3D interactivo que sigue el cursor`}
              onPointerEnter={() => activateDiscipline(label)}
              onPointerLeave={() =>
                setActiveDiscipline((current) => (current === label ? null : current))
              }
              onFocus={() => activateDiscipline(label)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setActiveDiscipline((current) => (current === label ? null : current));
                }
              }}
              onClick={() => {
                if (window.matchMedia("(hover: none)").matches) {
                  activateDiscipline(label);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setActiveDiscipline(null);
                if (event.key === "Enter" || event.key === " ") activateDiscipline(label);
              }}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
              <DisciplineModelPreview
                src={model}
                alt={modelAlt}
                baseTheta={baseTheta}
                basePhi={basePhi}
                radius={radius}
                cameraOrbit={cameraOrbit}
                cameraTarget={cameraTarget}
                active={active}
                coverRef={coverRef}
              />
            </div>
          );
        })}
      </div>

      <a
        className="cover-scroll"
        href="#comunicados-eventos"
        aria-label="Desplazarse a comunicados y eventos"
      >
        <span />
        <ChevronDown aria-hidden="true" />
        <span />
      </a>
    </section>
  );
}
