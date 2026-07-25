import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useNavigate } from "react-router-dom";
import { createGlobalStyle } from "styled-components";
import { useGame } from "../contexts/useGame";
import { getGuestbook, createGuestbook } from "../api/guestbook";
import { listGuestPhotos, uploadGuestPhoto, deleteGuestPhoto } from "../api/guestPhotos";
import { getWedding } from "../api/wedding";
import type { WeddingInfo } from "../types/wedding";
import type { GuestPhoto } from "../types/guestPhoto";

import groomUrl from "../assets/characters/pixel/char-groom.png";
import brideUrl from "../assets/characters/pixel/char-bride.png";
import guest1Url from "../assets/characters/pixel/char-guest1.png";
import guest2Url from "../assets/characters/pixel/char-guest2.png";
import guest3Url from "../assets/characters/pixel/char-guest3.png";
import guest4Url from "../assets/characters/pixel/char-guest4.png";
import guest5Url from "../assets/characters/pixel/char-guest5.png";
import guest6Url from "../assets/characters/pixel/char-guest6.png";
import guest7Url from "../assets/characters/pixel/char-guest7.png";
import guest8Url from "../assets/characters/pixel/char-guest8.png";

/* ==========================================================================
 *  WEDDING ARCADE — 게더타운 스타일 픽셀 미니게임
 *  디자인 핸드오프(design_handoff_wedding_game)를 타깃 코드베이스에 맞춰 재구현.
 *  - 월드 640×1480px 카메라 스크롤, 탭 이동(SP=7px/frame)
 *  - 하트 8개 수집 → 보상 3종(♥3/6/8) 해금
 *  - 방명록: 기존 로그인 방명록 API 재사용(공개 읽기 + 로그인 작성)
 *  - 갤러리/히든 포토: wedding.gallery 실제 사진 연동
 *  성능: 카메라/플레이어는 rAF에서 ref로 직접 갱신(60fps 재렌더 방지),
 *        하트 수집·근접·모달 등 이산 이벤트만 React state.
 * ======================================================================== */

const W = 640;
const H = 1480;
const SP = 7;
const KEY = "kjw-lhw-game-v2";
const DESK = { x: 16, y: 90 };
// 신랑신부(무대) 위치 — 근처에서 대화 가능
const COUPLE = { x: 50, y: 5 };

// 신랑신부 랜덤 대화 대사 (자유롭게 교체/추가하세요)
interface Line { who: "groom" | "bride"; text: string }
const DIALOGUES: Line[] = [
  { who: "groom", text: "와주셔서 정말 고마워요! 오늘 하루 즐겁게 놀다 가세요 😊" },
  { who: "bride", text: "하트 많이 모으면 좋은 선물이 있대요. 힌트! 🎁" },
  { who: "groom", text: "저희 8년 연애 끝에 드디어 결혼합니다. 믿기지가 않네요!" },
  { who: "bride", text: "방명록에 한마디 남겨주시면 두고두고 볼게요 ✎" },
  { who: "groom", text: "가든홀 구석구석 예쁜 곳 많아요. 사진 많이 찍어주세요 📸" },
  { who: "bride", text: "오늘 제 드레스 어때요? 한 달을 골랐답니다 👰" },
  { who: "groom", text: "긴장돼서 아침부터 아무것도 못 먹었어요… 응원해주세요!" },
  { who: "bride", text: "우리 신랑, 사실 엄청 다정한 사람이에요 ♥" },
  { who: "groom", text: "하객분들 덕분에 이 날이 더 특별해졌어요. 진심으로 감사합니다." },
  { who: "bride", text: "이따 부케 던질 때 잘 받아주실 분~? 🌸" },
  { who: "groom", text: "행복하게 잘 살겠습니다. 오래오래 지켜봐 주세요!" },
  { who: "bride", text: "맛있는 것도 많이 드시고, 천천히 즐기다 가세요 🍽️" },
];

const HEARTS = [
  { id: "h1", x: 30, y: 16 },
  { id: "h2", x: 70, y: 22 },
  { id: "h3", x: 18, y: 31 },
  { id: "h4", x: 82, y: 39 },
  { id: "h5", x: 50, y: 45 },
  { id: "h6", x: 24, y: 57 },
  { id: "h7", x: 76, y: 64 },
  { id: "h8", x: 50, y: 76 },
];

// index 0=신랑, 1=신부 는 하객이 선택할 수 없음(잠금). 순서는 디자인 그대로.
const AVATARS = [
  groomUrl,
  brideUrl,
  guest1Url,
  guest3Url,
  guest2Url,
  guest4Url,
  guest5Url,
  guest6Url,
  guest7Url,
  guest8Url,
];
const GUEST_SPRITES = AVATARS.slice(2);
const LOCKED: Record<number, string> = { 0: "신랑", 1: "신부" };

interface Reward {
  at: number;
  type: "story" | "photo" | "card";
  kicker: string;
  title: string;
  icon: string;
  iconBg: string;
  iconColor: string;
}
const REWARDS: Reward[] = [
  { at: 3, type: "story", kicker: "REWARD 01", title: "러브스토리 해금", icon: "✎", iconBg: "#2a2246", iconColor: "#ff9ec0" },
  { at: 6, type: "photo", kicker: "REWARD 02", title: "히든 포토 해금", icon: "★", iconBg: "#2a2450", iconColor: "#c9beff" },
  { at: 8, type: "card", kicker: "REWARD 03", title: "감사 포토카드", icon: "♥", iconBg: "#3a2f14", iconColor: "#ffe08a" },
];

const tablesP = [
  { l: "14%", t: "22%" }, { l: "14%", t: "40%" }, { l: "14%", t: "58%" }, { l: "14%", t: "76%" },
  { l: "86%", t: "28%" }, { l: "86%", t: "46%" }, { l: "86%", t: "64%" }, { l: "86%", t: "82%" },
];
const ceremonyP: { l: string; t: string }[] = [];
[12, 15.5, 19].forEach((t) => [41, 50, 59].forEach((l) => ceremonyP.push({ l: l + "%", t: t + "%" })));
const treesP = [
  { l: "4%", t: "14%", s: "30px" }, { l: "96%", t: "14%", s: "34px" },
  { l: "5%", t: "50%", s: "32px" }, { l: "96%", t: "52%", s: "30px" },
  { l: "50%", t: "86%", s: "28px" }, { l: "6%", t: "92%", s: "34px" }, { l: "95%", t: "94%", s: "32px" },
];
const chandP = [
  { l: "40%", t: "13%" }, { l: "62%", t: "20%" }, { l: "30%", t: "34%" }, { l: "70%", t: "48%" }, { l: "46%", t: "66%" },
];

interface Entry {
  id: string;
  name: string;
  msg: string;
  src: string;
}

const avatarForId = (id: string): string => {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return GUEST_SPRITES[sum % GUEST_SPRITES.length];
};

type Screen = "intro" | "name" | "select" | "play";
type Modal = "none" | "guestbook" | "gallery" | "rewards" | "reward" | "talk";

/* ------------------------------ global css ------------------------------- */

const GameGlobalStyle = createGlobalStyle`
  @keyframes wa-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
  @keyframes wa-ring{0%{transform:translate(-50%,-50%) scale(.5);opacity:.9}100%{transform:translate(-50%,-50%) scale(1.5);opacity:0}}
  @keyframes wa-blink{0%,49%{opacity:1}50%,100%{opacity:0}}
  @keyframes wa-floaty{0%,100%{transform:translate(-50%,-50%)}50%{transform:translate(-50%,-64%)}}
  @keyframes wa-pop{0%{transform:scale(.7);opacity:0}60%{transform:scale(1.05)}100%{transform:scale(1);opacity:1}}
  @keyframes wa-fadeup{0%{opacity:0;transform:translateY(12px)}100%{opacity:1;transform:translateY(0)}}
  @keyframes wa-sparkle{0%,100%{opacity:.5}50%{opacity:1}}
  @keyframes wa-titlepulse{0%,100%{text-shadow:0 0 12px rgba(255,224,138,.5)}50%{text-shadow:0 0 22px rgba(255,224,138,.9)}}
`;

const PIXEL = "'Press Start 2P', monospace";
const KOR = "'Galmuri11', monospace";
const pixelImg: CSSProperties = { imageRendering: "pixelated" };

const scanline: CSSProperties = {
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  background: "repeating-linear-gradient(0deg,rgba(0,0,0,.10) 0 1px,transparent 1px 3px)",
};
const screenBase: CSSProperties = {
  position: "absolute",
  inset: 0,
  zIndex: 50,
  background: "#1a1430",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  padding: "40px 26px",
  fontFamily: KOR,
};
const primaryBtn: CSSProperties = {
  cursor: "pointer",
  width: "100%",
  maxWidth: 300,
  background: "#6b5cff",
  border: "3px solid #4a3ecc",
  borderRadius: 10,
  padding: 15,
  textAlign: "center",
  fontFamily: PIXEL,
  fontSize: 12,
  color: "#fff",
  boxShadow: "0 5px 0 #3a2fb0",
};
const backLink: CSSProperties = {
  position: "absolute",
  left: 18,
  top: 20,
  zIndex: 2,
  cursor: "pointer",
  color: "#8a80a0",
  fontSize: 13,
};

/* ------------------------------- component -------------------------------- */

export function GatherWorldScreen() {
  const navigate = useNavigate();
  const { player } = useGame();

  // ----- 이산 상태(React) -----
  const [screen, setScreen] = useState<Screen>("intro");
  const [playing, setPlaying] = useState(false);
  const [avatar, setAvatar] = useState(2);
  const [name, setName] = useState("");
  const [modal, setModal] = useState<Modal>("none");
  const [reward, setReward] = useState<Reward | null>(null);
  const [collected, setCollected] = useState<Record<string, boolean>>({});
  const [shownRewards, setShownRewards] = useState<Record<number, boolean>>({});
  const [nearDesk, setNearDesk] = useState(false);
  const [nearCouple, setNearCouple] = useState(false);
  const [dialogue, setDialogue] = useState<Line | null>(null);
  const [hasMoved, setHasMoved] = useState(false);

  const [entries, setEntries] = useState<Entry[]>([]);
  const [wedding, setWedding] = useState<WeddingInfo | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // 갤러리(우리의 순간 / 하객 사진 업로드)
  const [galleryTab, setGalleryTab] = useState<"ours" | "guests">("ours");
  const [guestPhotos, setGuestPhotos] = useState<GuestPhoto[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  // ----- 연속 상태(ref) -----
  const posRef = useRef({ x: 50, y: 84 });
  const targetRef = useRef({ x: 50, y: 84 });
  const faceRef = useRef(1);
  const vwRef = useRef(430);
  const vhRef = useRef(800);

  const viewportRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const nameTagRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const msgRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const rafRef = useRef(0);

  // step 루프가 읽는 미러 refs
  const screenRef = useRef(screen);
  const modalRef = useRef(modal);
  const collectedRef = useRef(collected);
  const nearDeskRef = useRef(nearDesk);
  const nearCoupleRef = useRef(nearCouple);
  const shownRewardsRef = useRef(shownRewards);
  useEffect(() => { screenRef.current = screen; }, [screen]);
  useEffect(() => { modalRef.current = modal; }, [modal]);
  useEffect(() => { collectedRef.current = collected; }, [collected]);
  useEffect(() => { nearDeskRef.current = nearDesk; }, [nearDesk]);
  useEffect(() => { nearCoupleRef.current = nearCouple; }, [nearCouple]);
  useEffect(() => { shownRewardsRef.current = shownRewards; }, [shownRewards]);

  const collectedCount = Object.keys(collected).filter((k) => collected[k]).length;
  const unlockedCount = REWARDS.filter((r) => collectedCount >= r.at).length;

  const camera = useCallback((pos: { x: number; y: number }, vw: number, vh: number) => {
    const pxX = (pos.x / 100) * W;
    const pxY = (pos.y / 100) * H;
    let camX = vw / 2 - pxX;
    camX = Math.min(0, Math.max(vw - W, camX));
    let camY = vh / 2 - pxY;
    camY = Math.min(0, Math.max(vh - H, camY));
    return { camX, camY };
  }, []);

  const persist = useCallback(() => {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({
          avatar,
          name,
          collected: collectedRef.current,
          playing: true,
          shownRewards: shownRewardsRef.current,
        }),
      );
    } catch { /* ignore */ }
  }, [avatar, name]);

  const measure = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width && r.height) { vwRef.current = r.width; vhRef.current = r.height; }
  }, []);

  // ----- 초기 로드(localStorage + 서버) -----
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (s) {
        setAvatar(s.avatar ?? 2);
        setName(s.name || "");
        setCollected(s.collected || {});
        collectedRef.current = s.collected || {};
        setShownRewards(s.shownRewards || {});
        shownRewardsRef.current = s.shownRewards || {};
        if (s.playing) { setScreen("play"); setPlaying(true); }
      }
    } catch { /* ignore */ }
    setLoaded(true);
  }, []);

  // 로그인 상태인데 이름이 비어 있으면 닉네임으로 프리필
  useEffect(() => {
    if (loaded && !name && player?.nickname) setName(player.nickname);
  }, [loaded, name, player?.nickname]);

  const loadEntries = useCallback(() => {
    getGuestbook()
      .then((rows) =>
        setEntries(
          rows.map((r) => ({ id: r.id, name: r.authorNickname, msg: r.content, src: avatarForId(r.authorId) })),
        ),
      )
      .catch(() => { /* 네트워크 실패 시 빈 목록 유지 */ });
  }, []);

  const loadGuestPhotos = useCallback(() => {
    listGuestPhotos().then(setGuestPhotos).catch(() => { /* ignore */ });
  }, []);

  useEffect(() => {
    loadEntries();
    loadGuestPhotos();
    getWedding().then(setWedding).catch(() => { /* ignore */ });
  }, [loadEntries, loadGuestPhotos]);

  const onPickFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!file) return;
    if (!/^image\//.test(file.type)) { setUploadErr("이미지 파일만 올릴 수 있어요"); return; }
    if (file.size > 10 * 1024 * 1024) { setUploadErr("10MB 이하 사진만 올릴 수 있어요"); return; }
    setUploadErr(null);
    setUploading(true);
    try {
      await uploadGuestPhoto(file);
      loadGuestPhotos();
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : "업로드에 실패했어요");
    } finally {
      setUploading(false);
    }
  }, [loadGuestPhotos]);

  const onDeletePhoto = useCallback(async (id: string) => {
    try { await deleteGuestPhoto(id); loadGuestPhotos(); } catch { /* ignore */ }
  }, [loadGuestPhotos]);

  // ----- rAF 루프 -----
  useEffect(() => {
    measure();
    const onResize = () => measure();
    window.addEventListener("resize", onResize);

    const updateTransforms = () => {
      const { camX, camY } = camera(posRef.current, vwRef.current, vhRef.current);
      if (worldRef.current) worldRef.current.style.transform = `translate(${camX}px,${camY}px)`;
      const p = playerRef.current;
      if (p) {
        p.style.left = posRef.current.x + "%";
        p.style.top = posRef.current.y + "%";
        p.style.transform = `translate(-50%,-72%) scaleX(${faceRef.current})`;
      }
      const nt = nameTagRef.current;
      if (nt) {
        nt.style.left = posRef.current.x + "%";
        nt.style.top = posRef.current.y + 3 + "%";
      }
    };

    const step = () => {
      if (screenRef.current === "play" && modalRef.current === "none") {
        const pos = posRef.current;
        const tgt = targetRef.current;
        const pxX = (pos.x / 100) * W, pxY = (pos.y / 100) * H;
        const tpxX = (tgt.x / 100) * W, tpxY = (tgt.y / 100) * H;
        const dx = tpxX - pxX, dy = tpxY - pxY;
        const d = Math.hypot(dx, dy);
        if (d > 3) {
          pos.x = (pxX + (dx / d) * SP) / W * 100;
          pos.y = (pyStep(pxY, dy, d)) / H * 100;
          if (dx < -2) faceRef.current = -1;
          else if (dx > 2) faceRef.current = 1;
        }

        // 하트 수집
        const npx = (pos.x / 100) * W, npy = (pos.y / 100) * H;
        let changed = false;
        HEARTS.forEach((h) => {
          if (!collectedRef.current[h.id] &&
            Math.hypot(npx - (h.x / 100) * W, npy - (h.y / 100) * H) < 26) {
            collectedRef.current[h.id] = true;
            changed = true;
          }
        });
        if (changed) {
          const nc = { ...collectedRef.current };
          setCollected(nc);
          const count = Object.keys(nc).filter((k) => nc[k]).length;
          const due = REWARDS.find((r) => count >= r.at && !shownRewardsRef.current[r.at]);
          if (due) {
            const sr = { ...shownRewardsRef.current, [due.at]: true };
            shownRewardsRef.current = sr;
            setShownRewards(sr);
            setReward(due);
            setModal("reward");
            modalRef.current = "reward";
          }
          persist();
        }

        // 방명록 데스크 근접
        const nd = Math.hypot(npx - (DESK.x / 100) * W, npy - (DESK.y / 100) * H) < 90;
        if (nd !== nearDeskRef.current) { nearDeskRef.current = nd; setNearDesk(nd); }

        // 신랑신부 근접
        const ncp = Math.hypot(npx - (COUPLE.x / 100) * W, npy - (COUPLE.y / 100) * H) < 110;
        if (ncp !== nearCoupleRef.current) { nearCoupleRef.current = ncp; setNearCouple(ncp); }

        updateTransforms();
      }
      rafRef.current = requestAnimationFrame(step);
    };

    updateTransforms();
    rafRef.current = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", onResize);
    };
  }, [camera, measure, persist]);

  // ----- 핸들러 -----
  const onTap = useCallback((e: React.MouseEvent) => {
    if (screenRef.current !== "play" || modalRef.current !== "none") return;
    const el = viewportRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const { camX, camY } = camera(posRef.current, vwRef.current, vhRef.current);
    const worldPxX = e.clientX - r.left - camX;
    const worldPxY = e.clientY - r.top - camY;
    targetRef.current = {
      x: Math.max(4, Math.min(96, (worldPxX / W) * 100)),
      y: Math.max(4, Math.min(96, (worldPxY / H) * 100)),
    };
    if (!hasMoved) setHasMoved(true);
  }, [camera, hasMoved]);

  const goSelect = useCallback(() => {
    const nm = (nameInputRef.current?.value || "").trim();
    setName(nm);
    setScreen("select");
  }, []);

  const pickAvatar = useCallback((i: number) => {
    if (LOCKED[i]) return;
    setAvatar(i);
  }, []);

  const startGame = useCallback(() => {
    setScreen("play");
    setPlaying(true);
    setTimeout(() => { measure(); persist(); }, 0);
  }, [measure, persist]);

  const submitEntry = useCallback(async () => {
    const msg = (msgRef.current?.value || "").trim();
    if (!msg) return;
    if (!player) { navigate("/login"); return; }
    setSubmitting(true);
    try {
      await createGuestbook(msg);
      if (msgRef.current) msgRef.current.value = "";
      loadEntries();
    } catch { /* ignore */ }
    finally { setSubmitting(false); }
  }, [player, navigate, loadEntries]);

  const stop = useCallback((e: React.MouseEvent) => e.stopPropagation(), []);

  const talkToCouple = useCallback(() => {
    setDialogue((prev) => {
      if (DIALOGUES.length <= 1) return DIALOGUES[0] ?? null;
      let next = DIALOGUES[Math.floor(Math.random() * DIALOGUES.length)];
      // 직전과 같은 대사면 한 번 더 뽑아 반복을 줄임
      if (prev && next.text === prev.text) {
        next = DIALOGUES[(DIALOGUES.indexOf(next) + 1) % DIALOGUES.length];
      }
      return next;
    });
    setModal("talk");
    modalRef.current = "talk";
  }, []);

  // ----- 파생 표시값 -----
  const groom = wedding?.groomName || "김주용";
  const bride = wedding?.brideName || "이혜원";
  const gallery = wedding?.gallery ?? [];
  const dateVenue = useMemo(() => {
    let dateStr = "2027.04.11";
    if (wedding?.weddingDate) {
      const d = new Date(wedding.weddingDate);
      if (!isNaN(d.getTime())) {
        const p = new Intl.DateTimeFormat("en-CA", {
          timeZone: wedding.timezone || "Asia/Seoul",
          year: "numeric", month: "2-digit", day: "2-digit",
        }).formatToParts(d);
        const get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
        dateStr = `${get("year")}.${get("month")}.${get("day")}`;
      }
    }
    const venue = (wedding?.venue?.name || "THE BERG").toUpperCase();
    return { dateStr, venue };
  }, [wedding]);

  const { camX: initCamX, camY: initCamY } = camera(posRef.current, vwRef.current, vhRef.current);
  const playerSrc = AVATARS[avatar];
  const hiddenPhoto = gallery.length ? gallery[gallery.length - 1].url : null;

  return (
    <div style={{ width: "100%", height: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "radial-gradient(circle at 50% 0%,#1a1430,#0d0a16)", fontFamily: KOR }}>
      <GameGlobalStyle />
      <div ref={viewportRef} style={{ position: "relative", width: "min(100vw,430px)", height: "100dvh", maxHeight: "min(100dvh,932px)", overflow: "hidden", background: "#16121f", boxShadow: "0 0 60px rgba(0,0,0,.6)" }}>

        {/* ===== GAME WORLD ===== */}
        <div onClick={onTap} style={{ position: "absolute", inset: 0, overflow: "hidden", cursor: "pointer", background: "#0d0a16" }}>
          <div ref={worldRef} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `translate(${initCamX}px,${initCamY}px)`, background: "#ece7df", backgroundImage: "repeating-linear-gradient(45deg,rgba(255,255,255,.5) 0 2px,transparent 2px 15px),repeating-linear-gradient(-45deg,rgba(180,168,150,.16) 0 2px,transparent 2px 15px)" }}>

            {/* stage */}
            <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "9%", background: "linear-gradient(#f7f5f0,#e9e4da)", borderBottom: "3px solid #d5ccbc" }} />
            <div style={{ position: "absolute", left: 8, top: "calc(9% - 8px)", width: "100%", height: 12, background: "radial-gradient(circle at 22px 6px,#7fae6a 6px,transparent 7px),radial-gradient(circle at 80px 3px,#5f9247 7px,transparent 8px),radial-gradient(circle at 150px 6px,#8fbf6e 6px,transparent 7px),radial-gradient(circle at 230px 3px,#6ba055 7px,transparent 8px),radial-gradient(circle at 320px 6px,#7fae6a 6px,transparent 7px),radial-gradient(circle at 420px 4px,#5f9247 7px,transparent 8px),radial-gradient(circle at 520px 6px,#8fbf6e 6px,transparent 7px),radial-gradient(circle at 600px 4px,#6ba055 7px,transparent 8px)" }} />
            <div style={{ position: "absolute", left: "calc(50% - 58px)", top: 16, width: 36, height: 44, background: "linear-gradient(#fff,#f0ede6)", border: "3px solid #d5ccbc", borderBottom: "none", borderRadius: "18px 18px 0 0" }} />
            <div style={{ position: "absolute", left: "calc(50% - 18px)", top: 10, width: 36, height: 50, background: "linear-gradient(#fff,#f0ede6)", border: "3px solid #d5ccbc", borderBottom: "none", borderRadius: "18px 18px 0 0" }} />
            <div style={{ position: "absolute", left: "calc(50% + 22px)", top: 16, width: 36, height: 44, background: "linear-gradient(#fff,#f0ede6)", border: "3px solid #d5ccbc", borderBottom: "none", borderRadius: "18px 18px 0 0" }} />
            <div style={{ position: "absolute", left: 26, top: 24, width: 58, height: 46, border: "3px solid #fff", borderRadius: 4, background: "linear-gradient(#cfe6c4,#a9d29a)", boxShadow: "0 2px 6px rgba(90,110,80,.3)", overflow: "hidden" }}>
              <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: 15, background: "#8fbf6e" }} />
              <div style={{ position: "absolute", left: 18, top: 9, color: "#fff", fontSize: 14 }}>♥</div>
            </div>
            <div style={{ position: "absolute", left: "calc(50% - 9px)", top: 72, width: 18, height: 22, background: "linear-gradient(#fff,#e6e0d4)", border: "2px solid #ccc3b2", borderRadius: 3 }} />
            <img src={groomUrl} alt="" style={{ position: "absolute", left: "calc(50% - 34px)", top: 48, width: 38, animation: "wa-bob 2.6s ease-in-out infinite", ...pixelImg }} />
            <img src={brideUrl} alt="" style={{ position: "absolute", left: "calc(50% + 2px)", top: 48, width: 38, animation: "wa-bob 2.6s ease-in-out infinite .4s", ...pixelImg }} />

            {/* aisle */}
            <div style={{ position: "absolute", left: "50%", top: "9%", transform: "translateX(-50%)", width: "24%", height: "91%", background: "linear-gradient(#fdfcfa,#f3f0ea)", borderRadius: "44px 44px 0 0", boxShadow: "0 0 0 2px rgba(255,255,255,.6)" }} />
            <div style={{ position: "absolute", left: "calc(50% - 14%)", top: "9%", width: 8, height: "86%", borderRadius: 6, background: "repeating-linear-gradient(0deg,#ffffff 0 5px,#bcd7a4 5px 9px,#ffffff 9px 13px,#7fae6a 13px 17px)" }} />
            <div style={{ position: "absolute", left: "calc(50% + 14%)", top: "9%", width: 8, height: "86%", borderRadius: 6, background: "repeating-linear-gradient(0deg,#7fae6a 0 4px,#ffffff 4px 8px,#bcd7a4 8px 12px,#ffffff 12px 16px)" }} />

            {/* banquet tables */}
            {tablesP.map((t, i) => (
              <div key={"tb" + i} style={{ position: "absolute", left: t.l, top: t.t, transform: "translate(-50%,-50%)" }}>
                <div style={{ position: "absolute", left: -7, top: 16, width: 11, height: 15, borderRadius: 4, background: "rgba(206,218,230,.6)", border: "1px solid #ced7e0" }} />
                <div style={{ position: "absolute", left: 46, top: 16, width: 11, height: 15, borderRadius: 4, background: "rgba(206,218,230,.6)", border: "1px solid #ced7e0" }} />
                <div style={{ position: "absolute", left: 19, top: -6, width: 15, height: 11, borderRadius: 4, background: "rgba(206,218,230,.6)", border: "1px solid #ced7e0" }} />
                <div style={{ position: "absolute", left: 19, top: 45, width: 15, height: 11, borderRadius: 4, background: "rgba(206,218,230,.6)", border: "1px solid #ced7e0" }} />
                <div style={{ width: 50, height: 50, borderRadius: "50%", background: "radial-gradient(circle at 38% 32%,#fdfcf9,#d7d0c5)", border: "2px solid #c2bbaf", boxShadow: "0 0 0 3px rgba(255,255,255,.45)" }} />
                <div style={{ position: "absolute", left: 18, top: 15, width: 14, height: 14, borderRadius: "50%", background: "#fff", boxShadow: "0 0 0 3px #cfe3c2,4px -3px 0 #eafae0,-3px 3px 0 #dff2d2" }} />
              </div>
            ))}

            {/* ceremony chairs */}
            {ceremonyP.map((c, i) => (
              <div key={"ch" + i} style={{ position: "absolute", left: c.l, top: c.t, transform: "translate(-50%,-50%)", width: 14, height: 16, borderRadius: "5px 5px 3px 3px", background: "rgba(214,224,234,.55)", border: "1px solid #cdd6df" }} />
            ))}

            {/* photo wall */}
            <div style={{ position: "absolute", left: "84%", top: "88%", transform: "translate(-50%,-50%)", width: 64, height: 52, background: "#f6f3ec", border: "3px solid #cfc6b4", borderRadius: 6, display: "flex", gap: 3, padding: 5 }}>
              <div style={{ flex: 1, background: "linear-gradient(#cfe6c4,#a9d29a)", borderRadius: 3 }} />
              <div style={{ flex: 1, background: "linear-gradient(#f0d0dc,#e5a9bd)", borderRadius: 3 }} />
            </div>

            {/* trees */}
            {treesP.map((g, i) => (
              <div key={"tr" + i} style={{ position: "absolute", left: g.l, top: g.t, transform: "translate(-50%,-50%)", width: g.s, height: g.s, borderRadius: "50%", background: "radial-gradient(circle at 38% 32%,#a6d488,#6ba055 60%,#4f8038)", boxShadow: "inset -3px -4px 0 rgba(40,70,30,.3),0 3px 6px rgba(60,90,50,.25)" }} />
            ))}

            {/* chandeliers */}
            {chandP.map((h, i) => (
              <div key={"cd" + i} style={{ position: "absolute", left: h.l, top: h.t, transform: "translate(-50%,-50%)", pointerEvents: "none", opacity: 0.6, animation: "wa-sparkle 3s ease-in-out infinite" }}>
                <div style={{ width: 14, height: 14, transform: "rotate(45deg)", background: "linear-gradient(135deg,#fff,#cfe0ef)", border: "1px solid rgba(255,255,255,.9)", boxShadow: "0 0 10px rgba(210,232,250,.9)" }} />
              </div>
            ))}

            {/* waterfalls */}
            <div style={{ position: "absolute", right: 0, top: "9%", width: 14, height: "82%", background: "linear-gradient(90deg,#cfe6f0,#eaf7fb)", backgroundImage: "repeating-linear-gradient(0deg,rgba(255,255,255,.6) 0 3px,transparent 3px 8px)" }} />
            <div style={{ position: "absolute", left: 0, top: "9%", width: 14, height: "82%", background: "linear-gradient(90deg,#eaf7fb,#cfe6f0)", backgroundImage: "repeating-linear-gradient(0deg,rgba(255,255,255,.6) 0 3px,transparent 3px 8px)" }} />

            {/* guestbook desk */}
            <div style={{ position: "absolute", left: "16%", top: "90%", transform: "translate(-50%,-50%)", pointerEvents: "none" }}>
              <div style={{ position: "absolute", left: -33, top: -2, width: 66, height: 30, background: "linear-gradient(#f6f3ec,#e4ddd0)", border: "3px solid #cfc6b4", borderRadius: 5 }} />
              <div style={{ position: "absolute", left: -19, top: -26, width: 38, height: 24, background: "#fffdf7", border: "3px solid #cfc6b4", borderRadius: 3 }} />
              <div style={{ position: "absolute", left: -2, top: -26, width: 6, height: 24, background: "#ff7fae" }} />
              <div style={{ position: "absolute", left: -48, top: -6, width: 50, height: 50, borderRadius: "50%", border: "3px solid #ffe08a", animation: "wa-ring 1.6s ease-out infinite" }} />
            </div>

            {/* collectible hearts */}
            {HEARTS.map((h) => (!collected[h.id] && (
              <div key={h.id} style={{ position: "absolute", left: h.x + "%", top: h.y + "%", transform: "translate(-50%,-50%)", color: "#ff5c8a", fontSize: 26, textShadow: "0 0 10px rgba(255,92,138,.5)", animation: "wa-floaty 2s ease-in-out infinite", pointerEvents: "none", zIndex: 14 }}>♥</div>
            )))}

            {/* player */}
            <div ref={playerRef} style={{ position: "absolute", left: "50%", top: "84%", transform: "translate(-50%,-72%) scaleX(1)", zIndex: 20, width: 46, pointerEvents: "none" }}>
              <div style={{ position: "absolute", left: "50%", top: "64%", transform: "translate(-50%,-50%)", width: 44, height: 44, borderRadius: "50%", border: "3px solid rgba(107,92,255,.7)", animation: "wa-ring 1.5s ease-out infinite" }} />
              <img src={playerSrc} alt="" style={{ width: "100%", position: "relative", animation: "wa-bob 1s steps(2) infinite", ...pixelImg }} />
            </div>
            <div ref={nameTagRef} style={{ position: "absolute", left: "50%", top: "87%", transform: "translate(-50%,0)", zIndex: 21, background: "#6b5cff", color: "#fff", fontSize: 10, padding: "2px 7px", borderRadius: 5, whiteSpace: "nowrap", pointerEvents: "none" }}>{name || "나"}</div>
          </div>
        </div>

        {/* ===== HUD ===== */}
        <div style={{ position: "absolute", left: 0, top: 0, width: "100%", padding: "14px 12px 26px", background: "linear-gradient(#16121f,rgba(22,18,31,.55),transparent)", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, zIndex: 30, pointerEvents: "none" }}>
          <div onClick={() => navigate("/")} title="청첩장으로" style={{ display: "flex", flexDirection: "column", gap: 3, pointerEvents: "auto", cursor: "pointer" }}>
            <span style={{ fontSize: 13, color: "#f4ecd8" }}>{groom} <span style={{ color: "#ff7fae" }}>♥</span> {bride}</span>
            <span style={{ fontFamily: PIXEL, fontSize: 7, color: "#b7aecb" }}>{dateVenue.dateStr} {dateVenue.venue}</span>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center", pointerEvents: "auto" }}>
            <span style={{ fontFamily: PIXEL, fontSize: 9, color: "#ffe08a", background: "rgba(22,18,31,.7)", padding: "7px 7px", borderRadius: 6, border: "2px solid #3a2f5e" }}>♥{collectedCount}/{HEARTS.length}</span>
            <div onClick={(e) => { stop(e); setModal("rewards"); }} style={{ cursor: "pointer", background: "#221a3a", border: "2px solid #6b5cff", color: "#c9beff", fontSize: 11, padding: "7px 8px", borderRadius: 6, boxShadow: "0 3px 0 #2a2246" }}>보상 {unlockedCount}/{REWARDS.length}</div>
            <div onClick={(e) => { stop(e); setModal("gallery"); }} style={{ cursor: "pointer", background: "#6b5cff", border: "2px solid #4a3ecc", color: "#fff", fontSize: 11, padding: "7px 8px", borderRadius: 6, boxShadow: "0 3px 0 #3a2fb0" }}>갤러리</div>
          </div>
        </div>

        {/* desk action button */}
        {playing && nearDesk && modal === "none" && (
          <div onClick={(e) => { stop(e); setModal("guestbook"); }} style={{ position: "absolute", left: "50%", bottom: 32, transform: "translateX(-50%)", zIndex: 30, cursor: "pointer", background: "#ffe08a", border: "3px solid #d9b84a", color: "#3a2a12", fontFamily: PIXEL, fontSize: 11, padding: "13px 18px", borderRadius: 10, boxShadow: "0 5px 0 #c9a63a", animation: "wa-pop .3s ease-out" }}>✎ 방명록 남기기</div>
        )}

        {/* 신랑신부 대화 버튼 */}
        {playing && nearCouple && !nearDesk && modal === "none" && (
          <div onClick={(e) => { stop(e); talkToCouple(); }} style={{ position: "absolute", left: "50%", bottom: 32, transform: "translateX(-50%)", zIndex: 30, cursor: "pointer", background: "#ff7fae", border: "3px solid #d9527f", color: "#fff", fontFamily: PIXEL, fontSize: 11, padding: "13px 18px", borderRadius: 10, boxShadow: "0 5px 0 #c14b73", animation: "wa-pop .3s ease-out" }}>💬 신랑신부와 대화</div>
        )}

        {/* move hint */}
        {playing && !hasMoved && modal === "none" && (
          <div style={{ position: "absolute", left: "50%", bottom: 34, transform: "translateX(-50%)", zIndex: 25, background: "rgba(22,18,31,.85)", color: "#f4ecd8", fontSize: 12, padding: "9px 14px", borderRadius: 8, pointerEvents: "none", animation: "wa-blink 1.4s steps(1) infinite" }}>▶ 화면을 탭해서 이동하세요</div>
        )}

        {/* ===== INTRO ===== */}
        {screen === "intro" && (
          <div style={{ ...screenBase, overflowY: "auto" }}>
            <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 22%,rgba(107,92,255,.28),transparent 60%)", pointerEvents: "none" }} />
            <div style={scanline} />
            <div onClick={() => navigate("/")} style={{ ...backLink }}>‹ 청첩장</div>
            <div style={{ fontFamily: PIXEL, fontSize: 8, color: "#6b5cff", letterSpacing: 2, zIndex: 1 }}>{dateVenue.dateStr}</div>
            <div style={{ fontFamily: PIXEL, fontSize: 20, color: "#ffe08a", textAlign: "center", lineHeight: 1.7, marginTop: 16, zIndex: 1, animation: "wa-titlepulse 2.4s ease-in-out infinite" }}>WEDDING<br />ARCADE</div>
            <p style={{ color: "#f4ecd8", fontSize: 16, marginTop: 20, textAlign: "center", zIndex: 1, lineHeight: 1.6 }}>{groom} <span style={{ color: "#ff7fae" }}>♥</span> {bride}</p>
            <div style={{ display: "flex", gap: 6, marginTop: 22, zIndex: 1, animation: "wa-pop .5s ease-out" }}>
              <img src={groomUrl} alt="" style={{ width: 52, animation: "wa-bob 1.1s steps(2) infinite", ...pixelImg }} />
              <img src={brideUrl} alt="" style={{ width: 52, animation: "wa-bob 1.1s steps(2) infinite .3s", ...pixelImg }} />
            </div>
            <div style={{ marginTop: 24, zIndex: 1, background: "rgba(34,26,58,.7)", border: "2px solid #3a2f5e", borderRadius: 12, padding: "14px 16px", maxWidth: 300, display: "flex", flexDirection: "column", gap: 9 }}>
              <div style={{ display: "flex", gap: 9, alignItems: "center" }}><span style={{ color: "#ff5c8a", fontSize: 15 }}>♥</span><span style={{ color: "#c8bfe0", fontSize: 12 }}>가든홀을 돌아다니며 하트를 모아요</span></div>
              <div style={{ display: "flex", gap: 9, alignItems: "center" }}><span style={{ color: "#ffe08a", fontSize: 15 }}>✎</span><span style={{ color: "#c8bfe0", fontSize: 12 }}>방명록에 축하 메시지를 남겨요</span></div>
              <div style={{ display: "flex", gap: 9, alignItems: "center" }}><span style={{ color: "#8fbf6e", fontSize: 15 }}>★</span><span style={{ color: "#c8bfe0", fontSize: 12 }}>하트를 모으면 특별한 보상이 열려요</span></div>
            </div>
            <div onClick={() => setScreen("name")} style={{ ...primaryBtn, marginTop: 26, zIndex: 1, padding: 16 }}>▶ 입장하기</div>
            <div style={{ marginTop: 14, zIndex: 1, fontFamily: PIXEL, fontSize: 8, color: "#8a80a0", animation: "wa-blink 1.4s steps(1) infinite" }}>PRESS TO START</div>
          </div>
        )}

        {/* ===== NAME ===== */}
        {screen === "name" && (
          <div style={screenBase}>
            <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 30%,rgba(107,92,255,.22),transparent 60%)", pointerEvents: "none" }} />
            <div style={scanline} />
            <div onClick={() => setScreen("intro")} style={backLink}>‹ 뒤로</div>
            <div style={{ fontFamily: PIXEL, fontSize: 12, color: "#ffe08a", zIndex: 1, textAlign: "center", lineHeight: 1.8 }}>ENTER<br />YOUR NAME</div>
            <p style={{ color: "#c8bfe0", fontSize: 14, marginTop: 18, textAlign: "center", zIndex: 1, lineHeight: 1.6 }}>신랑신부에게 보일<br />닉네임을 입력해 주세요</p>
            <div style={{ position: "relative", marginTop: 26, zIndex: 1, animation: "wa-pop .4s ease-out" }}>
              <img src={AVATARS[avatar]} alt="" style={{ width: 72, display: "block", animation: "wa-bob 1s steps(2) infinite", ...pixelImg }} />
            </div>
            <input ref={nameInputRef} defaultValue={name} placeholder="예: 김철수, 신부친구 지은" maxLength={10} style={{ marginTop: 26, zIndex: 1, width: "100%", maxWidth: 300, background: "#221a3a", border: "2px solid #3a2f5e", borderRadius: 10, padding: 14, color: "#fff", fontSize: 15, textAlign: "center", outline: "none", fontFamily: KOR }} />
            <div onClick={goSelect} style={{ ...primaryBtn, marginTop: 16, zIndex: 1 }}>▶ 다음</div>
          </div>
        )}

        {/* ===== AVATAR SELECT ===== */}
        {screen === "select" && (
          <div style={{ ...screenBase, justifyContent: "flex-start", padding: "52px 22px 24px", overflowY: "auto" }}>
            <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 20%,rgba(107,92,255,.24),transparent 60%)", pointerEvents: "none" }} />
            <div style={scanline} />
            <div onClick={() => setScreen("name")} style={backLink}>‹ 뒤로</div>
            <div style={{ fontFamily: PIXEL, fontSize: 12, color: "#ffe08a", textAlign: "center", zIndex: 1 }}>PLAYER SELECT</div>
            <div style={{ position: "relative", marginTop: 18, zIndex: 1, animation: "wa-pop .4s ease-out" }}>
              <div style={{ position: "absolute", inset: -12, border: "3px solid #ffe08a", borderRadius: 10, boxShadow: "0 0 20px rgba(255,224,138,.4)" }} />
              <img src={AVATARS[avatar]} alt="" style={{ width: 84, display: "block", animation: "wa-bob 1s steps(2) infinite", ...pixelImg }} />
            </div>
            <p style={{ color: "#8a80a0", fontSize: 12, marginTop: 20, zIndex: 1 }}>입장할 아바타를 골라주세요</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12, zIndex: 1, justifyContent: "center", maxWidth: 300 }}>
              {AVATARS.map((src, i) => {
                const locked = !!LOCKED[i];
                const sel = i === avatar;
                return (
                  <div key={i} onClick={() => pickAvatar(i)} style={{ position: "relative", cursor: locked ? "not-allowed" : "pointer", width: 48, height: 54, borderRadius: 8, background: sel ? "#3a2f14" : "#241c40", border: `2px solid ${sel ? "#ffe08a" : "#3a2f5e"}`, display: "flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden", opacity: locked ? 0.45 : 1 }}>
                    <img src={src} alt="" style={{ width: 38, ...pixelImg }} />
                    {locked && (
                      <div style={{ position: "absolute", inset: 0, background: "rgba(13,10,22,.55)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: KOR, fontSize: 10, color: "#ffd0e0" }}>{LOCKED[i]}</div>
                    )}
                  </div>
                );
              })}
            </div>
            <p style={{ color: "#6a6088", fontSize: 11, marginTop: 10, zIndex: 1, textAlign: "center" }}>신랑·신부 아바타는 선택할 수 없어요</p>
            <div onClick={startGame} style={{ ...primaryBtn, marginTop: "auto", zIndex: 1 }}>▶ START</div>
          </div>
        )}

        {/* ===== GUESTBOOK MODAL ===== */}
        {modal === "guestbook" && (
          <div onClick={() => setModal("none")} style={{ position: "absolute", inset: 0, zIndex: 60, background: "rgba(13,10,22,.72)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
            <div onClick={stop} style={{ width: "100%", maxHeight: "88%", background: "#17122a", borderRadius: "22px 22px 0 0", borderTop: "3px solid #3a2f5e", display: "flex", flexDirection: "column", animation: "wa-fadeup .3s ease-out" }}>
              <div style={{ padding: "16px 16px 10px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ color: "#d8d0ea", fontSize: 15 }}>방명록 <span style={{ color: "#ffe08a" }}>✎</span></span>
                <span onClick={() => setModal("none")} style={{ cursor: "pointer", color: "#8a80a0", fontSize: 18 }}>✕</span>
              </div>
              <div style={{ flex: 1, overflowY: "auto", padding: "4px 16px 10px", display: "flex", flexDirection: "column", gap: 10, minHeight: 180 }}>
                {entries.length === 0 && (
                  <p style={{ color: "#6a6088", fontSize: 12, textAlign: "center", marginTop: 40 }}>아직 축하 메시지가 없어요.<br />첫 메시지를 남겨보세요 ♥</p>
                )}
                {entries.map((e) => (
                  <div key={e.id} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <div style={{ width: 34, height: 40, borderRadius: 6, background: "#241c40", border: "2px solid #3a2f5e", display: "flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden", flex: "0 0 auto" }}><img src={e.src} alt="" style={{ width: 28, ...pixelImg }} /></div>
                    <div style={{ flex: 1, background: "#221a3a", border: "2px solid #3a2f5e", borderRadius: 8, padding: "7px 9px" }}>
                      <div style={{ color: "#ffe08a", fontSize: 11, marginBottom: 3 }}>{e.name}</div>
                      <div style={{ color: "#d8d0ea", fontSize: 12, lineHeight: 1.55 }}>{e.msg}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ padding: "12px 16px calc(16px + env(safe-area-inset-bottom))", borderTop: "2px solid #2a2246", background: "#150f26", display: "flex", flexDirection: "column", gap: 8 }}>
                {player ? (
                  <>
                    <textarea ref={msgRef} placeholder="신랑신부에게 축하 메시지를 남겨주세요…" rows={2} style={{ width: "100%", background: "#221a3a", border: "2px solid #3a2f5e", borderRadius: 8, padding: 10, color: "#fff", fontSize: 13, resize: "none", outline: "none", fontFamily: KOR }} />
                    <div onClick={submitEntry} style={{ cursor: "pointer", background: "#ffe08a", border: "3px solid #d9b84a", borderRadius: 8, padding: 12, textAlign: "center", fontFamily: PIXEL, fontSize: 10, color: "#3a2a12", boxShadow: "0 4px 0 #c9a63a", opacity: submitting ? 0.6 : 1 }}>{submitting ? "남기는 중…" : "▶ 남기기"}</div>
                  </>
                ) : (
                  <div onClick={() => navigate("/login")} style={{ cursor: "pointer", background: "#6b5cff", border: "3px solid #4a3ecc", borderRadius: 8, padding: 12, textAlign: "center", fontFamily: PIXEL, fontSize: 10, color: "#fff", boxShadow: "0 4px 0 #3a2fb0" }}>▶ 로그인하고 남기기</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== GALLERY MODAL (우리의 순간 / 하객 사진) ===== */}
        {modal === "gallery" && (
          <div style={{ position: "absolute", inset: 0, zIndex: 60, background: "rgba(13,10,22,.86)", display: "flex", flexDirection: "column", padding: "20px 16px", animation: "wa-fadeup .3s ease-out" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 8 }}>
              <div style={{ display: "flex", gap: 8 }}>
                {([["ours", "우리의 순간 ♥"], ["guests", "하객 사진 ✎"]] as const).map(([t, label]) => (
                  <div key={t} onClick={() => setGalleryTab(t)} style={{ cursor: "pointer", fontSize: 13, padding: "6px 12px", borderRadius: 8, background: galleryTab === t ? "#221a3a" : "transparent", border: `2px solid ${galleryTab === t ? "#6b5cff" : "#2a2246"}`, color: galleryTab === t ? "#f4ecd8" : "#8a80a0", whiteSpace: "nowrap" }}>{label}</div>
                ))}
              </div>
              <span onClick={() => setModal("none")} style={{ cursor: "pointer", color: "#8a80a0", fontSize: 20 }}>✕</span>
            </div>

            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
              {galleryTab === "ours" ? (
                gallery.length === 0 ? (
                  <p style={{ color: "#6a6088", fontSize: 13, textAlign: "center", marginTop: 60 }}>사진이 아직 등록되지 않았어요.</p>
                ) : (
                  <>
                    <div style={{ position: "relative", height: 190, flex: "0 0 auto", border: "3px solid #3a2f5e", borderRadius: 12, overflow: "hidden" }}>
                      <img src={gallery[0].url} alt={gallery[0].caption ?? ""} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      {gallery.slice(1, 9).map((p, i) => (
                        <div key={i} style={{ position: "relative", height: 130, border: "3px solid #3a2f5e", borderRadius: 12, overflow: "hidden" }}>
                          <img src={p.url} alt={p.caption ?? ""} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        </div>
                      ))}
                    </div>
                  </>
                )
              ) : (
                <>
                  {/* 업로드 도크 */}
                  {player ? (
                    <div onClick={() => { if (!uploading) fileInputRef.current?.click(); }} style={{ cursor: uploading ? "default" : "pointer", border: "2px dashed #6b5cff", borderRadius: 10, padding: 14, textAlign: "center", color: "#c9beff", fontSize: 13, background: "#1a1430", opacity: uploading ? 0.6 : 1 }}>
                      {uploading ? "사진 올리는 중…" : "＋ 내 사진 올리기"}
                    </div>
                  ) : (
                    <div onClick={() => navigate("/login")} style={{ cursor: "pointer", background: "#6b5cff", border: "3px solid #4a3ecc", borderRadius: 10, padding: 12, textAlign: "center", fontFamily: PIXEL, fontSize: 10, color: "#fff", boxShadow: "0 4px 0 #3a2fb0" }}>▶ 로그인하고 사진 올리기</div>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={onPickFile} style={{ display: "none" }} />
                  {uploadErr && <p style={{ color: "#ff9ec0", fontSize: 11, textAlign: "center", margin: 0 }}>{uploadErr}</p>}

                  {guestPhotos.length === 0 ? (
                    <p style={{ color: "#6a6088", fontSize: 13, textAlign: "center", marginTop: 40 }}>아직 하객 사진이 없어요.<br />첫 사진을 올려보세요 📸</p>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      {guestPhotos.map((p) => (
                        <div key={p.id} style={{ position: "relative", border: "3px solid #3a2f5e", borderRadius: 12, overflow: "hidden", background: "#17122a" }}>
                          <div style={{ height: 120, overflow: "hidden" }}>
                            <img src={p.url} alt={p.caption ?? ""} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          </div>
                          <div style={{ padding: "6px 8px" }}>
                            <div style={{ color: "#ffe08a", fontSize: 10, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.uploaderNickname}</div>
                            {p.caption && <div style={{ color: "#d8d0ea", fontSize: 11, lineHeight: 1.4, marginTop: 2 }}>{p.caption}</div>}
                          </div>
                          {player?.id === p.uploaderId && (
                            <div onClick={() => onDeletePhoto(p.id)} style={{ position: "absolute", top: 6, right: 6, width: 22, height: 22, borderRadius: "50%", background: "rgba(13,10,22,.8)", color: "#ffd0e0", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>✕</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ===== REWARDS LIST MODAL ===== */}
        {modal === "rewards" && (
          <div style={{ position: "absolute", inset: 0, zIndex: 60, background: "rgba(13,10,22,.82)", display: "flex", flexDirection: "column", padding: "20px 16px", animation: "wa-fadeup .3s ease-out" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ color: "#d8d0ea", fontSize: 15 }}>보상함 <span style={{ color: "#8fbf6e" }}>★</span></span>
              <span onClick={() => setModal("none")} style={{ cursor: "pointer", color: "#8a80a0", fontSize: 20 }}>✕</span>
            </div>
            <p style={{ color: "#8a80a0", fontSize: 12, marginBottom: 14 }}>하트를 모으면 하나씩 열려요 · 지금 ♥{collectedCount}/{HEARTS.length}</p>
            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
              {REWARDS.map((r) => {
                const unlocked = collectedCount >= r.at;
                return (
                  <div key={r.at} onClick={() => { if (unlocked) { setReward(r); setModal("reward"); } }} style={{ cursor: unlocked ? "pointer" : "default", display: "flex", gap: 12, alignItems: "center", background: unlocked ? "#221a3a" : "#161227", border: `2px solid ${unlocked ? "#6b5cff" : "#2a2246"}`, borderRadius: 12, padding: 13, opacity: unlocked ? 1 : 0.55 }}>
                    <div style={{ width: 48, height: 48, flex: "0 0 auto", borderRadius: 10, background: r.iconBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, color: r.iconColor }}>{r.icon}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: PIXEL, fontSize: 8, color: "#8a80a0", marginBottom: 5 }}>{r.kicker}</div>
                      <div style={{ color: "#f4ecd8", fontSize: 14 }}>{r.title}</div>
                      <div style={{ color: unlocked ? "#8fbf6e" : "#8a80a0", fontSize: 11, marginTop: 3 }}>{unlocked ? "해금됨 · 눌러서 보기" : `♥ ${r.at}개 모으면 해금`}</div>
                    </div>
                    <span style={{ color: "#6a6088", fontSize: 16 }}>{unlocked ? "›" : ""}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ===== REWARD DETAIL MODAL ===== */}
        {modal === "reward" && reward && (
          <div onClick={() => setModal("none")} style={{ position: "absolute", inset: 0, zIndex: 70, background: "rgba(13,10,22,.88)", display: "flex", alignItems: "center", justifyContent: "center", padding: 22 }}>
            <div onClick={stop} style={{ width: "100%", maxWidth: 344, maxHeight: "90%", overflowY: "auto", background: "#1a1430", border: "3px solid #ffe08a", borderRadius: 18, padding: "24px 20px", textAlign: "center", animation: "wa-pop .4s ease-out", boxShadow: "0 0 40px rgba(255,224,138,.35)" }}>
              <div style={{ fontFamily: PIXEL, fontSize: 8, color: "#8a80a0" }}>{reward.kicker}</div>
              <div style={{ fontFamily: PIXEL, fontSize: 12, color: "#ffe08a", lineHeight: 1.7, marginTop: 10 }}>{reward.title}</div>

              {reward.type === "story" && (
                <div style={{ marginTop: 16, background: "#17122a", border: "2px solid #3a2f5e", borderRadius: 12, padding: 16, textAlign: "left" }}>
                  <div style={{ color: "#ff9ec0", fontSize: 12, marginBottom: 8 }}>두 사람 이야기 ♥</div>
                  <p style={{ color: "#d8d0ea", fontSize: 13, lineHeight: 1.7 }}>2019년 봄, 같은 회사 동료로 처음 만난 주용과 혜원. 티격태격하던 사이가 어느새 서로에게 가장 편한 사람이 되었고, 8년의 계절을 함께 지나 이제 부부가 됩니다.</p>
                  <div style={{ color: "#6a6088", fontSize: 11, marginTop: 10 }}>※ 실제 스토리로 자유롭게 교체하세요</div>
                </div>
              )}

              {reward.type === "photo" && (
                <>
                  <p style={{ color: "#c8bfe0", fontSize: 13, marginTop: 12, lineHeight: 1.6 }}>숨겨둔 사진이 열렸어요!</p>
                  <div style={{ position: "relative", height: 210, border: "3px solid #6b5cff", borderRadius: 12, overflow: "hidden", marginTop: 12, background: "#17122a" }}>
                    {hiddenPhoto ? (
                      <img src={hiddenPhoto} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#6a6088", fontSize: 12 }}>숨은 사진을 준비 중이에요</div>
                    )}
                  </div>
                </>
              )}

              {reward.type === "card" && (
                <>
                  <div style={{ marginTop: 16, background: "linear-gradient(#20183a,#17122a)", border: "2px solid #ffe08a", borderRadius: 14, padding: "20px 16px" }}>
                    <div style={{ fontSize: 26, color: "#ff5c8a" }}>♥</div>
                    <p style={{ color: "#f4ecd8", fontSize: 14, lineHeight: 1.7, marginTop: 8 }}>와주셔서 진심으로 감사합니다.<br />두 사람, 서로 아끼며<br />예쁘게 잘 살겠습니다!</p>
                    <div style={{ color: "#ffe08a", fontSize: 13, marginTop: 12 }}>— {groom.slice(1) || groom} · {bride.slice(1) || bride} 드림</div>
                  </div>
                  <p style={{ color: "#8fbf6e", fontSize: 11, marginTop: 12 }}>✦ 모든 하트 수집 완료 · 고마워요!</p>
                </>
              )}

              <div onClick={() => setModal("none")} style={{ cursor: "pointer", marginTop: 18, background: "#6b5cff", border: "3px solid #4a3ecc", borderRadius: 10, padding: 13, fontFamily: PIXEL, fontSize: 11, color: "#fff", boxShadow: "0 4px 0 #3a2fb0" }}>▶ 계속하기</div>
            </div>
          </div>
        )}

        {/* ===== 신랑신부 대화 모달 ===== */}
        {modal === "talk" && dialogue && (
          <div onClick={() => setModal("none")} style={{ position: "absolute", inset: 0, zIndex: 70, background: "rgba(13,10,22,.82)", display: "flex", alignItems: "flex-end", justifyContent: "center", padding: "0 0 34px" }}>
            <div onClick={stop} style={{ width: "100%", maxWidth: 400, margin: "0 16px", background: "#17122a", border: "3px solid #ff7fae", borderRadius: 18, padding: "18px 18px 20px", animation: "wa-fadeup .3s ease-out", boxShadow: "0 0 30px rgba(255,127,174,.3)" }}>
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{ width: 46, height: 54, flex: "0 0 auto", borderRadius: 10, background: "#241c40", border: "2px solid #3a2f5e", display: "flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden" }}>
                  <img src={dialogue.who === "groom" ? groomUrl : brideUrl} alt="" style={{ width: 38, ...pixelImg }} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: "#ff9ec0", fontSize: 12, marginBottom: 6 }}>{dialogue.who === "groom" ? groom : bride} <span style={{ color: "#8a80a0", fontSize: 11 }}>{dialogue.who === "groom" ? "신랑" : "신부"}</span></div>
                  <div style={{ color: "#f4ecd8", fontSize: 14, lineHeight: 1.65 }}>{dialogue.text}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                <div onClick={talkToCouple} style={{ flex: 1, cursor: "pointer", background: "#221a3a", border: "2px solid #6b5cff", borderRadius: 10, padding: 12, textAlign: "center", color: "#c9beff", fontSize: 13 }}>다른 이야기 듣기 ↻</div>
                <div onClick={() => setModal("none")} style={{ cursor: "pointer", background: "#ff7fae", border: "3px solid #d9527f", borderRadius: 10, padding: "12px 18px", textAlign: "center", fontFamily: PIXEL, fontSize: 10, color: "#fff", boxShadow: "0 4px 0 #c14b73" }}>닫기</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// y축 이동 헬퍼 (step에서 사용)
function pyStep(pxY: number, dy: number, d: number): number {
  return pxY + (dy / d) * SP;
}
