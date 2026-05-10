import { useState } from "react";
import styled from "styled-components";
import { shareKakao, isKakaoShareAvailable } from "../lib/kakaoShare";

const Button = styled.button`
  font-size: 11px;
  letter-spacing: 0.18em;
  color: #6b5b48;
  background: transparent;
  border: none;
  padding: 6px 4px;
  cursor: pointer;
  font-family: inherit;
  font-weight: 500;
  text-transform: uppercase;

  &:hover {
    color: #2c2620;
  }
`;

const Toast = styled.div`
  position: fixed;
  bottom: 32px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(20, 16, 12, 0.92);
  color: #faf6f0;
  padding: 10px 18px;
  border-radius: 999px;
  font-size: 12px;
  letter-spacing: 0.12em;
  z-index: 50;
  text-transform: uppercase;
  pointer-events: none;
`;

export function ShareButton({
  title,
  description,
  imageUrl,
}: {
  title: string;
  description: string;
  imageUrl: string;
}) {
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1800);
  };

  const handleShare = async () => {
    const url = window.location.origin + "/";
    const absoluteImage = imageUrl.startsWith("http")
      ? imageUrl
      : window.location.origin + imageUrl;

    // 1. 카카오 SDK 우선
    if (isKakaoShareAvailable()) {
      shareKakao({ title, description, imageUrl: absoluteImage, url });
      return;
    }

    // 2. 네이티브 Web Share (모바일)
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title, text: description, url });
        return;
      } catch {
        // 사용자가 취소한 경우 등 — fallback으로 진행
      }
    }

    // 3. 클립보드 복사
    try {
      await navigator.clipboard.writeText(url);
      showToast("링크가 복사되었습니다");
    } catch {
      showToast("공유 기능을 사용할 수 없습니다");
    }
  };

  return (
    <>
      <Button type="button" onClick={handleShare}>
        Share
      </Button>
      {toast && <Toast>{toast}</Toast>}
    </>
  );
}
