import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { useGame } from "../contexts/useGame";
import { useMultiplayer } from "../hooks/useMultiplayer";
import { VirtualJoystick, type JoystickInput } from "./VirtualJoystick";
import { GuestbookModal } from "./GuestbookModal";

/* -------------------------------------------------------------------------- */
/*  게더타운 스타일 2D 웨딩홀                                                    */
/*  - 캔버스 기반 탑다운 렌더링 (추가 의존성 없음)                                */
/*  - Colyseus 멀티플레이 좌표(x, z)를 2D 픽셀 좌표로 그대로 재사용               */
/*  - WASD/방향키 + 모바일 가상 조이스틱 이동, 벽 충돌                            */
/*  - 방명록 스탠드/신랑신부 제단 근처에서 상호작용                              */
/* -------------------------------------------------------------------------- */

const TILE = 40;

// 웨딩홀 맵. 각 행은 정확히 같은 길이여야 함(19칸).
//  #  벽(충돌)        .  마룻바닥        =  버진로드 카펫
//  A  제단(신랑신부)   H  아치(충돌)      o  하객석 의자(충돌)
//  *  화분(충돌)       G  방명록 스탠드    p  포토존 액자(충돌 · 장식)
const MAP: string[] = [
  "###################",
  "#........H........#",
  "#.......HAH.......#",
  "#.......=A=.......#",
  "#.......===.......#",
  "#.ooooo.===.ooooo.#",
  "#.ooooo.===.ooooo.#",
  "#.......===.......#",
  "#.ooooo.===.ooooo.#",
  "#.ooooo.===.ooooo.#",
  "#.*.....===.....*.#",
  "#.......===.......#",
  "#..G....===....p..#",
  "#.......===.......#",
  "###################",
];

const MAP_W = MAP[0].length;
const MAP_H = MAP.length;
const WORLD_W = MAP_W * TILE;
const WORLD_H = MAP_H * TILE;

const SOLID = new Set(["#", "o", "H", "*", "G", "p"]);

const tileAt = (col: number, row: number): string => {
  if (row < 0 || row >= MAP_H || col < 0 || col >= MAP_W) return "#";
  return MAP[row][col];
};

const isSolidPx = (px: number, py: number): boolean =>
  SOLID.has(tileAt(Math.floor(px / TILE), Math.floor(py / TILE)));

const centerOfTile = (col: number, row: number) => ({
  x: col * TILE + TILE / 2,
  y: row * TILE + TILE / 2,
});

// 특수 타일 위치 스캔
function findTiles(ch: string): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let r = 0; r < MAP_H; r++) {
    for (let c = 0; c < MAP_W; c++) {
      if (MAP[r][c] === ch) out.push(centerOfTile(c, r));
    }
  }
  return out;
}

const GUESTBOOK_POS = findTiles("G")[0] ?? centerOfTile(3, 12);
const PHOTO_POS = findTiles("p")[0] ?? centerOfTile(15, 12);
// 신랑신부 제단: 'A' 타일들의 평균 위치
const COUPLE_POS = (() => {
  const a = findTiles("A");
  if (!a.length) return centerOfTile(9, 3);
  const x = a.reduce((s, t) => s + t.x, 0) / a.length;
  const y = a.reduce((s, t) => s + t.y, 0) / a.length;
  return { x, y };
})();

const SPAWN = centerOfTile(9, 13); // 버진로드 입구

type InteractType = "guestbook" | "couple" | "photo";
interface Interaction {
  type: InteractType;
  x: number;
  y: number;
  radius: number;
  label: string;
}
const INTERACTIONS: Interaction[] = [
  { type: "guestbook", ...GUESTBOOK_POS, radius: 46, label: "📖 방명록 남기기" },
  { type: "couple", ...COUPLE_POS, radius: 58, label: "💐 신랑신부에게 축하 인사" },
  { type: "photo", ...PHOTO_POS, radius: 46, label: "📸 포토존에서 인증샷" },
];

// 캐릭터 아바타(멀티플레이 character 인덱스와 매칭)
const AVATARS = [
  { emoji: "🐶", ring: "#e8a87c" },
  { emoji: "🦊", ring: "#e07a5f" },
  { emoji: "🐱", ring: "#d8b48c" },
  { emoji: "🐧", ring: "#7c9cbf" },
  { emoji: "🦌", ring: "#c69c6d" },
  { emoji: "🐯", ring: "#e6b450" },
  { emoji: "🐹", ring: "#dda0a0" },
];
const avatarOf = (i: number) => AVATARS[((i % AVATARS.length) + AVATARS.length) % AVATARS.length];

const PLAYER_RADIUS = 12;
const SPEED = 2.6; // px / frame

interface Heart {
  x: number;
  y: number;
  vy: number;
  life: number;
}

/* --------------------------------- styles -------------------------------- */

const Screen = styled.div`
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: #2b2438;
  touch-action: none;
`;

const Canvas = styled.canvas`
  display: block;
  width: 100%;
  height: 100%;
`;

const HelpCard = styled.div`
  position: absolute;
  left: 20px;
  bottom: 20px;
  z-index: 10;
  max-width: 300px;
  padding: 14px 18px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(16px);
  box-shadow: 0 16px 40px rgba(30, 20, 45, 0.28);
  color: #4a3d2f;
  font-family: "Cafe24Ssurround", sans-serif;

  @media (max-width: 768px) {
    left: 14px;
    right: 14px;
    bottom: 14px;
    max-width: none;
  }
`;

const HelpTitle = styled.h2`
  margin: 0 0 6px;
  font-size: 18px;
  font-weight: 800;
`;

const HelpText = styled.p`
  margin: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: rgba(74, 61, 47, 0.82);
`;

const Status = styled.div<{ $on: boolean }>`
  position: absolute;
  top: 18px;
  left: 18px;
  z-index: 10;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(10px);
  font-family: "Cafe24Ssurround", sans-serif;
  font-size: 12px;
  font-weight: 700;
  color: #4a3d2f;

  &::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${({ $on }) => ($on ? "#4caf7d" : "#c0392b")};
    box-shadow: 0 0 0 3px
      ${({ $on }) => ($on ? "rgba(76,175,125,0.25)" : "rgba(192,57,43,0.25)")};
  }
`;

const ActionButton = styled.button`
  position: absolute;
  left: 50%;
  bottom: 40px;
  transform: translateX(-50%);
  z-index: 20;
  border: none;
  border-radius: 999px;
  padding: 14px 26px;
  font-size: 15px;
  font-weight: 800;
  font-family: "Cafe24Ssurround", sans-serif;
  color: #fff;
  cursor: pointer;
  background: linear-gradient(135deg, #c98e57, #a26a3a);
  box-shadow: 0 12px 30px rgba(120, 70, 30, 0.4);
  animation: pop 0.25s ease;

  @keyframes pop {
    from {
      transform: translateX(-50%) scale(0.85);
      opacity: 0;
    }
    to {
      transform: translateX(-50%) scale(1);
      opacity: 1;
    }
  }
`;

const Toast = styled.div`
  position: absolute;
  top: 24%;
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  padding: 12px 22px;
  border-radius: 999px;
  background: rgba(43, 36, 56, 0.9);
  color: #fff;
  font-family: "Cafe24Ssurround", sans-serif;
  font-size: 14px;
  font-weight: 700;
  white-space: nowrap;
  animation: fadein 0.2s ease;

  @keyframes fadein {
    from {
      opacity: 0;
      transform: translate(-50%, -6px);
    }
    to {
      opacity: 1;
      transform: translate(-50%, 0);
    }
  }
`;

/* ------------------------------- component -------------------------------- */

export function GatherWorldScreen() {
  const { player } = useGame();
  const characterIndex = useMemo(
    () => Math.floor(Math.random() * AVATARS.length),
    [],
  );
  const { remotePlayers, connected, sendPosition } = useMultiplayer(
    player?.nickname,
    characterIndex,
  );

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showGuestbook, setShowGuestbook] = useState(false);
  const [promptLabel, setPromptLabel] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // rAF 루프에서 참조할 최신 값들을 ref에 미러링
  const posRef = useRef({ ...SPAWN });
  const facingRef = useRef(1); // 1: 오른쪽, -1: 왼쪽
  const keysRef = useRef<Set<string>>(new Set());
  const joyRef = useRef<JoystickInput>({ x: 0, z: 0 });
  const remoteRef = useRef(remotePlayers);
  const displayRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const heartsRef = useRef<Heart[]>([]);
  const currentInteractionRef = useRef<Interaction | null>(null);
  const showGuestbookRef = useRef(showGuestbook);
  const cameraRef = useRef({ x: 0, y: 0 });
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    remoteRef.current = remotePlayers;
  }, [remotePlayers]);
  useEffect(() => {
    showGuestbookRef.current = showGuestbook;
    if (showGuestbook) keysRef.current.clear();
  }, [showGuestbook]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1800);
  }, []);

  const triggerInteract = useCallback(() => {
    const it = currentInteractionRef.current;
    if (!it) return;
    if (it.type === "guestbook") {
      setShowGuestbook(true);
    } else if (it.type === "couple") {
      // 하트 파티클 발사
      for (let i = 0; i < 14; i++) {
        heartsRef.current.push({
          x: COUPLE_POS.x + (Math.random() - 0.5) * 40,
          y: COUPLE_POS.y + 10,
          vy: 0.6 + Math.random() * 0.8,
          life: 1,
        });
      }
      showToast("💐 축하 인사를 전했어요!");
    } else if (it.type === "photo") {
      showToast("📸 찰칵! 멋진 하객이네요");
    }
  }, [showToast]);

  const triggerInteractRef = useRef(triggerInteract);
  useEffect(() => {
    triggerInteractRef.current = triggerInteract;
  }, [triggerInteract]);

  const handleJoystick = useCallback((input: JoystickInput) => {
    joyRef.current = input;
  }, []);

  // 키보드 입력
  useEffect(() => {
    const isTextField = () => {
      const el = document.activeElement;
      return (
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        (el instanceof HTMLElement && el.isContentEditable)
      );
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (showGuestbookRef.current || isTextField()) return;
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
        e.preventDefault();
      }
      if (k === " " || k === "enter") {
        triggerInteractRef.current();
        return;
      }
      keysRef.current.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    const clear = () => keysRef.current.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clear);
    };
  }, []);

  // 렌더 루프
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let dpr = 1;
    let viewW = 0;
    let viewH = 0;
    let lastSent = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = canvas.clientWidth;
      viewH = canvas.clientHeight;
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    const moveAxis = (nx: number, ny: number) => {
      const pos = posRef.current;
      // X축
      const tryX = pos.x + nx;
      if (
        !isSolidPx(tryX - PLAYER_RADIUS, pos.y) &&
        !isSolidPx(tryX + PLAYER_RADIUS, pos.y) &&
        !isSolidPx(tryX - PLAYER_RADIUS, pos.y - PLAYER_RADIUS) &&
        !isSolidPx(tryX + PLAYER_RADIUS, pos.y - PLAYER_RADIUS)
      ) {
        pos.x = tryX;
      }
      // Y축
      const tryY = pos.y + ny;
      if (
        !isSolidPx(pos.x - PLAYER_RADIUS, tryY) &&
        !isSolidPx(pos.x + PLAYER_RADIUS, tryY) &&
        !isSolidPx(pos.x - PLAYER_RADIUS, tryY - PLAYER_RADIUS) &&
        !isSolidPx(pos.x + PLAYER_RADIUS, tryY - PLAYER_RADIUS)
      ) {
        pos.y = tryY;
      }
    };

    const clampCam = (target: number, view: number, world: number) => {
      if (world <= view) return (world - view) / 2; // 맵이 화면보다 작으면 가운데
      return Math.max(0, Math.min(target, world - view));
    };

    const drawFloor = () => {
      for (let r = 0; r < MAP_H; r++) {
        for (let c = 0; c < MAP_W; c++) {
          const ch = MAP[r][c];
          const x = c * TILE;
          const y = r * TILE;
          if (ch === "#") {
            ctx.fillStyle = "#6f5b7e";
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = "#8a739b";
            ctx.fillRect(x, y, TILE, 6);
          } else if (ch === "=") {
            ctx.fillStyle = "#b5455a";
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = "rgba(255,255,255,0.08)";
            ctx.fillRect(x + 4, y, 2, TILE);
            ctx.fillRect(x + TILE - 6, y, 2, TILE);
          } else if (ch === "A") {
            ctx.fillStyle = "#efe2c4";
            ctx.fillRect(x, y, TILE, TILE);
          } else {
            // 마룻바닥 체커
            ctx.fillStyle = (r + c) % 2 === 0 ? "#efe6d6" : "#e7dcc7";
            ctx.fillRect(x, y, TILE, TILE);
          }
        }
      }
    };

    const drawDecor = () => {
      for (let r = 0; r < MAP_H; r++) {
        for (let c = 0; c < MAP_W; c++) {
          const ch = MAP[r][c];
          const cx = c * TILE + TILE / 2;
          const cy = r * TILE + TILE / 2;
          if (ch === "o") {
            // 하객석 의자
            ctx.fillStyle = "#a9805a";
            roundRect(ctx, cx - 12, cy - 8, 24, 16, 4);
            ctx.fill();
            ctx.fillStyle = "#8a6543";
            roundRect(ctx, cx - 12, cy - 12, 24, 6, 3);
            ctx.fill();
          } else if (ch === "H") {
            // 아치 기둥
            ctx.fillStyle = "#d9c7a0";
            roundRect(ctx, cx - 7, cy - 16, 14, 34, 6);
            ctx.fill();
            ctx.font = "18px serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("🌸", cx, cy - 12);
          } else if (ch === "*") {
            emoji(ctx, "🪴", cx, cy, 26);
          } else if (ch === "p") {
            emoji(ctx, "🖼️", cx, cy, 26);
          } else if (ch === "G") {
            // 방명록 이젤
            ctx.fillStyle = "#7a5a3a";
            ctx.fillRect(cx - 2, cy - 4, 4, 20);
            emoji(ctx, "📖", cx, cy - 6, 24);
          }
        }
      }
    };

    const drawInteractionGlow = () => {
      const it = currentInteractionRef.current;
      if (!it) return;
      const t = (Date.now() % 1200) / 1200;
      const pulse = 0.5 + 0.5 * Math.sin(t * Math.PI * 2);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 214, 120, ${0.35 + pulse * 0.4})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(it.x, it.y, it.radius - 6 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    const drawCouple = () => {
      emoji(ctx, "🤵", COUPLE_POS.x - 12, COUPLE_POS.y, 30);
      emoji(ctx, "👰", COUPLE_POS.x + 12, COUPLE_POS.y, 30);
      const bob = Math.sin(Date.now() / 400) * 2;
      emoji(ctx, "💍", COUPLE_POS.x, COUPLE_POS.y - 26 + bob, 18);
    };

    const drawHearts = () => {
      const hearts = heartsRef.current;
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i];
        h.y -= h.vy;
        h.life -= 0.012;
        if (h.life <= 0) {
          hearts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, h.life);
        emoji(ctx, "❤️", h.x, h.y, 16);
        ctx.restore();
      }
    };

    const drawAvatar = (
      x: number,
      y: number,
      idx: number,
      name: string,
      isSelf: boolean,
      facing: number,
    ) => {
      // 그림자
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath();
      ctx.ellipse(x, y + 12, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const av = avatarOf(idx);
      // 몸통 링
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.fillStyle = av.ring;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = isSelf ? "#fff" : "rgba(255,255,255,0.7)";
      ctx.stroke();

      // 캐릭터 이모지 (바라보는 방향으로 좌우 반전)
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facing, 1);
      emoji(ctx, av.emoji, 0, 0, 20);
      ctx.restore();

      // 이름표
      ctx.font =
        "700 11px 'Cafe24Ssurround', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const w = ctx.measureText(name).width + 14;
      ctx.fillStyle = isSelf ? "rgba(162,106,58,0.95)" : "rgba(43,36,56,0.82)";
      roundRect(ctx, x - w / 2, y - 34, w, 17, 8);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText(name, x, y - 25);
    };

    const loop = () => {
      // ----- 입력 -> 이동 -----
      let dx = 0;
      let dy = 0;
      const keys = keysRef.current;
      if (keys.has("w") || keys.has("arrowup")) dy -= 1;
      if (keys.has("s") || keys.has("arrowdown")) dy += 1;
      if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
      if (keys.has("d") || keys.has("arrowright")) dx += 1;
      dx += joyRef.current.x;
      dy += joyRef.current.z;

      const mag = Math.hypot(dx, dy);
      let moving = false;
      if (mag > 0.15 && !showGuestbookRef.current) {
        dx /= mag || 1;
        dy /= mag || 1;
        moveAxis(dx * SPEED, dy * SPEED);
        moving = true;
        if (dx > 0.1) facingRef.current = 1;
        else if (dx < -0.1) facingRef.current = -1;
      }

      const pos = posRef.current;

      // ----- 상호작용 감지 -----
      let nearest: Interaction | null = null;
      let nearestD = Infinity;
      for (const it of INTERACTIONS) {
        const d = Math.hypot(pos.x - it.x, pos.y - it.y);
        if (d < it.radius && d < nearestD) {
          nearest = it;
          nearestD = d;
        }
      }
      if (nearest !== currentInteractionRef.current) {
        currentInteractionRef.current = nearest;
        setPromptLabel(nearest ? nearest.label : null);
      }

      // ----- 위치 전송 (throttle) -----
      const now = Date.now();
      if (now - lastSent > 90) {
        lastSent = now;
        sendPosition(pos.x, 0, pos.y, 0, moving ? "walk" : "idle");
      }

      // ----- 카메라 -----
      const cam = cameraRef.current;
      cam.x = clampCam(pos.x - viewW / 2, viewW, WORLD_W);
      cam.y = clampCam(pos.y - viewH / 2, viewH, WORLD_H);

      // ----- 렌더 -----
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewW, viewH);
      ctx.save();
      ctx.translate(-cam.x, -cam.y);

      drawFloor();
      drawInteractionGlow();
      drawDecor();
      drawCouple();

      // 원격 플레이어 (부드러운 보간)
      const remotes = remoteRef.current;
      const seen = new Set<string>();
      remotes.forEach((rp, key) => {
        seen.add(key);
        const tx = Math.max(TILE, Math.min(rp.x, WORLD_W - TILE));
        const ty = Math.max(TILE, Math.min(rp.z, WORLD_H - TILE));
        let disp = displayRef.current.get(key);
        if (!disp) {
          disp = { x: tx, y: ty };
          displayRef.current.set(key, disp);
        }
        disp.x += (tx - disp.x) * 0.25;
        disp.y += (ty - disp.y) * 0.25;
        drawAvatar(disp.x, disp.y, rp.character, rp.nickname || "손님", false, 1);
      });
      for (const key of [...displayRef.current.keys()]) {
        if (!seen.has(key)) displayRef.current.delete(key);
      }

      // 내 캐릭터
      drawAvatar(
        pos.x,
        pos.y,
        characterIndex,
        player?.nickname ?? "나",
        true,
        facingRef.current,
      );

      drawHearts();
      ctx.restore();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [characterIndex, player?.nickname, sendPosition]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  return (
    <Screen>
      <Canvas ref={canvasRef} />

      <Status $on={connected}>{connected ? "실시간 접속됨" : "연결 중…"}</Status>

      <HelpCard>
        <HelpTitle>💒 웨딩홀에 오신 걸 환영해요</HelpTitle>
        <HelpText>
          방향키 / WASD 또는 조이스틱으로 이동하세요. 신랑신부 제단, 방명록,
          포토존에 다가가면 상호작용할 수 있어요.
        </HelpText>
      </HelpCard>

      {promptLabel && (
        <ActionButton type="button" onClick={triggerInteract}>
          {promptLabel}
        </ActionButton>
      )}

      {toast && <Toast>{toast}</Toast>}

      <VirtualJoystick onMove={handleJoystick} />

      {showGuestbook && <GuestbookModal onClose={() => setShowGuestbook(false)} />}
    </Screen>
  );
}

/* ------------------------------- helpers --------------------------------- */

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function emoji(
  ctx: CanvasRenderingContext2D,
  ch: string,
  x: number,
  y: number,
  size: number,
) {
  ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(ch, x, y);
}
