import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import type { WeddingPhoto } from "../types/wedding";

const Wrapper = styled.div`
  margin: 0 -28px;
  position: relative;
`;

const Track = styled.div`
  display: flex;
  gap: 12px;
  padding: 0 28px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  -ms-overflow-style: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;

const Slide = styled.div`
  flex: 0 0 78%;
  scroll-snap-align: center;
  display: flex;
  flex-direction: column;
  gap: 10px;

  @media (min-width: 480px) {
    flex-basis: 320px;
  }
`;

const SlideImage = styled.button<{ $src: string }>`
  aspect-ratio: 3 / 4;
  width: 100%;
  background: ${({ $src }) => `url("${$src}") center / cover`}, #ece2cf;
  border-radius: 4px;
  box-shadow: 0 12px 30px rgba(74, 61, 47, 0.08);
  border: none;
  padding: 0;
  cursor: zoom-in;
`;

const Caption = styled.p`
  font-size: 12px;
  letter-spacing: 0.04em;
  color: #6b5b48;
  text-align: center;
  margin: 0;
  min-height: 1em;
`;

const Dots = styled.div`
  display: flex;
  gap: 6px;
  justify-content: center;
  margin-top: 18px;
`;

const Dot = styled.button<{ $active: boolean }>`
  width: ${({ $active }) => ($active ? "20px" : "6px")};
  height: 6px;
  border-radius: 999px;
  border: none;
  cursor: pointer;
  padding: 0;
  background: ${({ $active }) => ($active ? "#4a3d2f" : "#d8c9ae")};
  transition: width 0.25s ease, background 0.25s ease;
`;

export function CoupleCarousel({
  photos,
  onOpen,
}: {
  photos: WeddingPhoto[];
  onOpen?: (index: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || photos.length === 0) return;
    const onScroll = () => {
      const slideWidth = el.scrollWidth / photos.length;
      const idx = Math.round(el.scrollLeft / slideWidth);
      setActiveIdx(Math.min(photos.length - 1, Math.max(0, idx)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [photos.length]);

  if (photos.length === 0) return null;

  const goTo = (i: number) => {
    const el = trackRef.current;
    if (!el) return;
    const slideWidth = el.scrollWidth / photos.length;
    el.scrollTo({ left: slideWidth * i, behavior: "smooth" });
  };

  return (
    <Wrapper>
      <Track ref={trackRef}>
        {photos.map((p, i) => (
          <Slide key={i}>
            <SlideImage
              type="button"
              $src={p.url}
              onClick={() => onOpen?.(i)}
              aria-label={p.caption ?? `사진 ${i + 1}`}
            />
            <Caption>{p.caption ?? ""}</Caption>
          </Slide>
        ))}
      </Track>
      {photos.length > 1 && (
        <Dots>
          {photos.map((_, i) => (
            <Dot
              key={i}
              type="button"
              $active={i === activeIdx}
              onClick={() => goTo(i)}
              aria-label={`${i + 1}번째 사진`}
            />
          ))}
        </Dots>
      )}
    </Wrapper>
  );
}
