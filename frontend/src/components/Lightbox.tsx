import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import type { WeddingPhoto } from "../types/wedding";

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(20, 16, 12, 0.94);
  display: flex;
  flex-direction: column;
`;

const TopBar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  color: #faf6f0;
`;

const Counter = styled.span`
  font-size: 12px;
  letter-spacing: 0.18em;
  font-weight: 500;
`;

const CloseButton = styled.button`
  background: transparent;
  border: 1px solid rgba(250, 246, 240, 0.4);
  color: #faf6f0;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.18em;
  padding: 6px 14px;
  border-radius: 999px;
  cursor: pointer;
  font-family: inherit;
  text-transform: uppercase;
  transition: background 0.2s ease;

  &:hover {
    background: rgba(250, 246, 240, 0.14);
  }
`;

const Track = styled.div`
  flex: 1;
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  -ms-overflow-style: none;
  scroll-behavior: smooth;

  &::-webkit-scrollbar {
    display: none;
  }
`;

const Slide = styled.div`
  flex: 0 0 100%;
  scroll-snap-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px;
`;

const Image = styled.img`
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 2px;
  user-select: none;
  -webkit-user-drag: none;
`;

const NavButton = styled.button<{ $side: "left" | "right" }>`
  position: absolute;
  top: 50%;
  ${({ $side }) => ($side === "left" ? "left: 16px;" : "right: 16px;")}
  transform: translateY(-50%);
  width: 40px;
  height: 40px;
  border-radius: 999px;
  border: 1px solid rgba(250, 246, 240, 0.4);
  background: rgba(20, 16, 12, 0.45);
  color: #faf6f0;
  font-size: 18px;
  cursor: pointer;
  font-family: inherit;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2;
  transition: background 0.2s ease;

  &:hover {
    background: rgba(20, 16, 12, 0.7);
  }

  @media (hover: none) {
    display: none;
  }
`;

const Caption = styled.div`
  text-align: center;
  padding: 14px 20px 24px;
  color: rgba(250, 246, 240, 0.85);
  font-size: 13px;
  letter-spacing: 0.04em;
  min-height: 40px;
`;

export function Lightbox({
  photos,
  initialIndex,
  onClose,
}: {
  photos: WeddingPhoto[];
  initialIndex: number;
  onClose: () => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(initialIndex);

  // 초기 진입 시 해당 인덱스로 즉시 스크롤(애니메이션 없이)
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const prevBehavior = el.style.scrollBehavior;
    el.style.scrollBehavior = "auto";
    el.scrollLeft = el.clientWidth * initialIndex;
    el.style.scrollBehavior = prevBehavior;
  }, [initialIndex]);

  // body 스크롤 잠금 + ESC/방향키
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") goTo(activeIdx - 1);
      if (e.key === "ArrowRight") goTo(activeIdx + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx]);

  // 스크롤로 인덱스 동기화
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onScroll = () => {
      const idx = Math.round(el.scrollLeft / el.clientWidth);
      setActiveIdx(Math.min(photos.length - 1, Math.max(0, idx)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [photos.length]);

  const goTo = (i: number) => {
    const el = trackRef.current;
    if (!el) return;
    const target = Math.min(photos.length - 1, Math.max(0, i));
    el.scrollTo({ left: el.clientWidth * target, behavior: "smooth" });
  };

  const current = photos[activeIdx];

  return (
    <Overlay onClick={(e) => e.target === e.currentTarget && onClose()}>
      <TopBar>
        <Counter>
          {activeIdx + 1} / {photos.length}
        </Counter>
        <CloseButton type="button" onClick={onClose}>
          Close
        </CloseButton>
      </TopBar>
      <div style={{ position: "relative", flex: 1, display: "flex" }}>
        {photos.length > 1 && (
          <NavButton
            type="button"
            $side="left"
            onClick={() => goTo(activeIdx - 1)}
            aria-label="이전 사진"
          >
            ‹
          </NavButton>
        )}
        <Track ref={trackRef}>
          {photos.map((p, i) => (
            <Slide key={i}>
              <Image src={p.url} alt={p.caption ?? `사진 ${i + 1}`} />
            </Slide>
          ))}
        </Track>
        {photos.length > 1 && (
          <NavButton
            type="button"
            $side="right"
            onClick={() => goTo(activeIdx + 1)}
            aria-label="다음 사진"
          >
            ›
          </NavButton>
        )}
      </div>
      <Caption>{current?.caption ?? ""}</Caption>
    </Overlay>
  );
}
