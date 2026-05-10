// Kakao SDK 타입 정의 (sdk가 글로벌에 주입됨).
declare global {
  interface Window {
    Kakao?: {
      isInitialized: () => boolean;
      init: (key: string) => void;
      Share?: {
        sendDefault: (options: KakaoShareOptions) => void;
      };
    };
  }
}

type KakaoShareOptions = {
  objectType: "feed";
  content: {
    title: string;
    description: string;
    imageUrl: string;
    link: { mobileWebUrl: string; webUrl: string };
  };
  buttons?: Array<{
    title: string;
    link: { mobileWebUrl: string; webUrl: string };
  }>;
};

const KAKAO_KEY = import.meta.env.VITE_KAKAO_KEY as string | undefined;

function ensureInit(): boolean {
  if (typeof window === "undefined" || !window.Kakao) return false;
  if (!KAKAO_KEY) return false;
  if (!window.Kakao.isInitialized()) {
    try {
      window.Kakao.init(KAKAO_KEY);
    } catch {
      return false;
    }
  }
  return Boolean(window.Kakao.Share);
}

export function isKakaoShareAvailable(): boolean {
  return ensureInit();
}

export function shareKakao(params: {
  title: string;
  description: string;
  imageUrl: string;
  url: string;
}): boolean {
  if (!ensureInit()) return false;
  const link = { mobileWebUrl: params.url, webUrl: params.url };
  window.Kakao!.Share!.sendDefault({
    objectType: "feed",
    content: {
      title: params.title,
      description: params.description,
      imageUrl: params.imageUrl,
      link,
    },
    buttons: [{ title: "청첩장 보기", link }],
  });
  return true;
}
