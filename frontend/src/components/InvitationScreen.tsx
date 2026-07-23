import { useEffect, useState } from "react";
import styled from "styled-components";
import { Link } from "react-router-dom";
import { useGame } from "../contexts/useGame";
import { getWedding } from "../api/wedding";
import type { WeddingInfo } from "../types/wedding";
import { GuestbookPanel } from "./GuestbookPanel";
import { GuestList } from "./GuestList";
import { CoupleCarousel } from "./CoupleCarousel";
import { GuestPhotosSection } from "./GuestPhotosSection";
import { DDayBanner } from "./DDayBanner";
import { Lightbox } from "./Lightbox";
import { AccountSection } from "./AccountSection";
import { ShareButton } from "./ShareButton";

const Page = styled.div`
  min-height: 100vh;
  background: #faf6f0;
  color: #4a3d2f;
  display: flex;
  justify-content: center;
`;

const Content = styled.div`
  width: 100%;
  max-width: 460px;
  padding: 0 0 96px;
  position: relative;
`;

const Hero = styled.section<{ $bg: string }>`
  position: relative;
  height: 78vh;
  min-height: 520px;
  background: ${({ $bg }) => `url("${$bg}") center / cover`}, #ece2cf;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  padding: 40px 28px 56px;
  color: #fff;
  text-align: center;

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      180deg,
      rgba(0, 0, 0, 0) 30%,
      rgba(0, 0, 0, 0.42) 100%
    );
  }

  > * {
    position: relative;
    z-index: 1;
  }
`;

const HeroTag = styled.p`
  font-size: 11px;
  letter-spacing: 0.4em;
  font-weight: 500;
  margin: 0 0 16px;
  opacity: 0.92;
  text-transform: uppercase;
`;

const Names = styled.h1`
  font-size: 30px;
  font-weight: 300;
  letter-spacing: 0.08em;
  margin: 0 0 18px;
  line-height: 1.4;
  text-shadow: 0 2px 14px rgba(0, 0, 0, 0.28);

  span.amp {
    display: block;
    font-size: 18px;
    font-weight: 300;
    margin: 6px 0;
    opacity: 0.85;
  }
`;

const HeroDate = styled.p`
  font-size: 13px;
  margin: 0;
  letter-spacing: 0.18em;
  font-weight: 400;
  opacity: 0.95;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.3);
`;

const Section = styled.section`
  padding: 56px 28px;
`;

const SectionTitle = styled.h2`
  font-size: 11px;
  letter-spacing: 0.42em;
  text-align: center;
  margin: 0 0 28px;
  color: #a08968;
  font-weight: 600;
  text-transform: uppercase;
`;

const Divider = styled.div`
  width: 32px;
  height: 1px;
  background: #d8c9ae;
  margin: 0 auto 28px;
`;

const Greeting = styled.div`
  text-align: center;
  font-size: 14px;
  line-height: 2;
  white-space: pre-wrap;
  color: #5a4d3d;
  font-weight: 400;
  letter-spacing: 0.02em;

  & + & {
    margin-top: 28px;
    padding-top: 28px;
    border-top: 1px solid #ede2cf;
  }
`;

const InfoCard = styled.div`
  background: #fffdf8;
  border: 1px solid #ede2cf;
  border-radius: 4px;
  padding: 28px 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  font-size: 14px;
`;

const InfoRow = styled.div`
  display: flex;
  gap: 16px;
  align-items: baseline;

  strong {
    flex: 0 0 56px;
    color: #a08968;
    font-size: 11px;
    letter-spacing: 0.18em;
    font-weight: 600;
    text-transform: uppercase;
  }

  span {
    flex: 1;
    color: #4a3d2f;
    line-height: 1.65;
  }
`;

const MapButton = styled.a`
  display: inline-block;
  margin-top: 6px;
  padding: 12px 18px;
  background: #4a3d2f;
  color: #faf6f0;
  border-radius: 2px;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.18em;
  text-decoration: none;
  text-align: center;
  text-transform: uppercase;
  transition: background 0.2s ease;

  &:hover {
    background: #2c2620;
  }
`;

const Gallery = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
`;

const GalleryItem = styled.button<{ $src: string }>`
  aspect-ratio: 1;
  background: ${({ $src }) => `url("${$src}") center / cover`}, #ece2cf;
  border-radius: 2px;
  border: none;
  padding: 0;
  cursor: zoom-in;
  transition: transform 0.2s ease;

  &:hover {
    transform: scale(0.98);
  }
`;

const TopBar = styled.nav`
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: rgba(250, 246, 240, 0.85);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(216, 201, 174, 0.4);
`;

const BrandMark = styled.span`
  font-size: 11px;
  letter-spacing: 0.32em;
  color: #a08968;
  font-weight: 600;
  text-transform: uppercase;
`;

const NavActions = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;

const NavLink = styled(Link)`
  font-size: 11px;
  letter-spacing: 0.18em;
  color: #4a3d2f;
  text-decoration: none;
  padding: 6px 12px;
  border: 1px solid #d8c9ae;
  border-radius: 999px;
  font-weight: 500;
  text-transform: uppercase;
  transition: background 0.2s ease, color 0.2s ease;

  &:hover {
    background: #4a3d2f;
    color: #faf6f0;
    border-color: #4a3d2f;
  }
`;

const NavGhostButton = styled.button`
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

const Skeleton = styled.div`
  padding: 120px 24px;
  text-align: center;
  color: #b8a584;
  font-size: 12px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
`;

const FALLBACK_HERO = "/animal_crossing_sky.png";

function formatWeddingDate(iso: string | null, timezone: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const yyyy = get("year");
  const mm = get("month");
  const dd = get("day");
  const weekday = get("weekday").replace("요일", "");
  const dayPeriod = get("dayPeriod");
  const hour = get("hour");
  const minute = get("minute");
  return `${yyyy}.${mm}.${dd} (${weekday}) ${dayPeriod} ${hour}:${minute}`;
}

export function InvitationScreen() {
  const { player, isGameStarted, logout } = useGame();
  const [wedding, setWedding] = useState<WeddingInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    getWedding()
      .then(setWedding)
      .catch((err) => console.error("청첩장 정보 로드 실패:", err))
      .finally(() => setLoading(false));
  }, []);

  // 결혼식 정보 로드되면 OG 메타/타이틀 동적 갱신.
  // 정적 OG는 index.html에 fallback으로 들어있고, JS-set 값은 SPA 진입 후 클라이언트가 보는 값을 갱신.
  useEffect(() => {
    if (!wedding) return;
    const groom = wedding.groomName ?? "신랑";
    const bride = wedding.brideName ?? "신부";
    const title = `${groom} ❤︎ ${bride} 모바일 청첩장`;
    document.title = title;

    const setMeta = (selector: string, value: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.content = value;
    };

    const description = wedding.venue?.name
      ? `${wedding.venue.name}에서 결혼식을 올립니다.`
      : "저희 두 사람의 결혼식에 초대합니다.";
    const image = wedding.heroImageUrl
      ? wedding.heroImageUrl.startsWith("http")
        ? wedding.heroImageUrl
        : window.location.origin + wedding.heroImageUrl
      : window.location.origin + "/animal_crossing_sky.png";

    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:image"]', image);
    setMeta('meta[property="og:url"]', window.location.origin + "/");
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', description);
    setMeta('meta[name="twitter:image"]', image);
    setMeta('meta[name="description"]', description);
  }, [wedding]);

  if (loading || !wedding) {
    return (
      <Page>
        <Content>
          <Skeleton>Loading…</Skeleton>
        </Content>
      </Page>
    );
  }

  const heroBg = wedding.heroImageUrl ?? FALLBACK_HERO;
  const dateText = formatWeddingDate(wedding.weddingDate, wedding.timezone);
  const venue = wedding.venue;
  const mapUrl = venue?.address
    ? `https://map.kakao.com/?q=${encodeURIComponent(venue.address)}`
    : null;

  return (
    <Page>
      <Content>
        <TopBar>
          <BrandMark>Wedding</BrandMark>
          <NavActions>
            <ShareButton
              title={`${wedding.groomName ?? "신랑"} ❤︎ ${wedding.brideName ?? "신부"} 모바일 청첩장`}
              description={
                wedding.venue?.name
                  ? `${wedding.venue.name}에서 결혼식을 올립니다.`
                  : "저희 두 사람의 결혼식에 초대합니다."
              }
              imageUrl={wedding.heroImageUrl ?? "/animal_crossing_sky.png"}
            />
            <NavLink to="/world">Wedding Hall</NavLink>
            {isGameStarted ? (
              <NavGhostButton type="button" onClick={logout}>
                Logout
              </NavGhostButton>
            ) : (
              <NavGhostButton
                as={Link}
                to="/login"
                style={{ textDecoration: "none" }}
              >
                Login
              </NavGhostButton>
            )}
          </NavActions>
        </TopBar>

        <Hero $bg={heroBg}>
          <HeroTag>Save the Date</HeroTag>
          <Names>
            {wedding.groomName ?? "신랑"}
            <span className="amp">&</span>
            {wedding.brideName ?? "신부"}
          </Names>
          {dateText && <HeroDate>{dateText}</HeroDate>}
        </Hero>

        <DDayBanner
          weddingDate={wedding.weddingDate}
          groomName={wedding.groomName}
          brideName={wedding.brideName}
        />

        {(wedding.groomMessage || wedding.brideMessage) && (
          <Section>
            <SectionTitle>Invitation</SectionTitle>
            <Divider />
            {wedding.groomMessage && <Greeting>{wedding.groomMessage}</Greeting>}
            {wedding.brideMessage && <Greeting>{wedding.brideMessage}</Greeting>}
          </Section>
        )}

        <Section>
          <SectionTitle>Wedding Day</SectionTitle>
          <Divider />
          <InfoCard>
            <InfoRow>
              <strong>Date</strong>
              <span>{dateText || "추후 안내"}</span>
            </InfoRow>
            <InfoRow>
              <strong>Place</strong>
              <span>{venue?.name ?? "추후 안내"}</span>
            </InfoRow>
            {venue?.address && (
              <InfoRow>
                <strong>Addr</strong>
                <span>{venue.address}</span>
              </InfoRow>
            )}
            {venue?.parkingInfo && (
              <InfoRow>
                <strong>Park</strong>
                <span>{venue.parkingInfo}</span>
              </InfoRow>
            )}
            {mapUrl && (
              <MapButton href={mapUrl} target="_blank" rel="noreferrer">
                View on Map
              </MapButton>
            )}
          </InfoCard>
        </Section>

        {wedding.gallery.length > 0 && (
          <Section>
            <SectionTitle>Gallery</SectionTitle>
            <Divider />
            <Gallery>
              {wedding.gallery.map((photo, idx) => (
                <GalleryItem
                  key={idx}
                  type="button"
                  $src={photo.url}
                  title={photo.caption ?? undefined}
                  onClick={() => setLightboxIdx(idx)}
                  aria-label={photo.caption ?? `사진 ${idx + 1}`}
                />
              ))}
            </Gallery>
          </Section>
        )}

        {wedding.accounts.length > 0 && (
          <Section>
            <SectionTitle>마음 전하실 곳</SectionTitle>
            <Divider />
            <AccountSection accounts={wedding.accounts} />
          </Section>
        )}

        <Section>
          <SectionTitle>Guestbook</SectionTitle>
          <Divider />
          <GuestbookPanel />
        </Section>

        <Section>
          <SectionTitle>Guest Photos</SectionTitle>
          <Divider />
          <GuestPhotosSection />
        </Section>

        {wedding.gallery.length > 0 && (
          <Section>
            <SectionTitle>Our Story</SectionTitle>
            <Divider />
            <CoupleCarousel
              photos={wedding.gallery}
              onOpen={(i) => setLightboxIdx(i)}
            />
          </Section>
        )}

        {player && (
          <Section>
            <SectionTitle>Guests</SectionTitle>
            <Divider />
            <GuestList />
          </Section>
        )}
      </Content>

      {lightboxIdx !== null && wedding.gallery.length > 0 && (
        <Lightbox
          photos={wedding.gallery}
          initialIndex={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
        />
      )}
    </Page>
  );
}
