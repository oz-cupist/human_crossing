import { useEffect, useState } from "react";
import styled from "styled-components";
import { useGame } from "../contexts/useGame";
import { getWedding } from "../api/wedding";
import type { WeddingInfo } from "../types/wedding";
import { GuestbookPanel } from "./GuestbookPanel";
import { GuestList } from "./GuestList";

const Page = styled.div`
  min-height: 100vh;
  background: linear-gradient(180deg, #fdf7ee 0%, #f6e9d3 100%);
  font-family: "Cafe24Ssurround", sans-serif;
  color: #4a3a2c;
  display: flex;
  justify-content: center;
`;

const Content = styled.div`
  width: 100%;
  max-width: 460px;
  padding: 0 0 80px;
`;

const Hero = styled.section<{ $bg: string }>`
  position: relative;
  height: 70vh;
  min-height: 480px;
  background: ${({ $bg }) => `url("${$bg}") center / cover`}, #f3e3c8;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  padding: 40px 24px 50px;
  color: #fff;
  text-align: center;

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      180deg,
      rgba(0, 0, 0, 0.05) 0%,
      rgba(0, 0, 0, 0.45) 100%
    );
  }

  > * {
    position: relative;
    z-index: 1;
  }
`;

const Names = styled.h1`
  font-size: 34px;
  font-weight: 800;
  letter-spacing: 0.02em;
  margin: 0 0 12px;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.35);

  span.amp {
    margin: 0 12px;
    opacity: 0.85;
  }
`;

const HeroDate = styled.p`
  font-size: 15px;
  margin: 0;
  opacity: 0.95;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.3);
`;

const Section = styled.section`
  padding: 28px 24px;
`;

const SectionTitle = styled.h2`
  font-size: 14px;
  letter-spacing: 0.18em;
  text-align: center;
  margin: 0 0 18px;
  color: #c98e57;
  font-weight: 700;
`;

const Greeting = styled.div`
  text-align: center;
  font-size: 14px;
  line-height: 1.9;
  white-space: pre-wrap;
  color: #5a4734;
`;

const InfoCard = styled.div`
  background: rgba(255, 255, 255, 0.85);
  border-radius: 18px;
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  font-size: 14px;
`;

const InfoRow = styled.div`
  display: flex;
  gap: 12px;
  align-items: baseline;

  strong {
    flex: 0 0 60px;
    color: #c98e57;
    font-size: 12px;
    letter-spacing: 0.1em;
    font-weight: 700;
  }

  span {
    flex: 1;
  }
`;

const MapButton = styled.a`
  display: inline-block;
  margin-top: 8px;
  padding: 10px 14px;
  background: #c98e57;
  color: white;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
  text-align: center;
`;

const Gallery = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
`;

const GalleryItem = styled.div<{ $src: string }>`
  aspect-ratio: 1;
  background: ${({ $src }) => `url("${$src}") center / cover`}, #e9dcc1;
  border-radius: 6px;
`;

const FooterBar = styled.div`
  display: flex;
  gap: 8px;
  justify-content: center;
  padding: 24px 24px 0;
  flex-wrap: wrap;
`;

const FooterButton = styled.button`
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid rgba(74, 58, 44, 0.2);
  background: rgba(255, 255, 255, 0.7);
  color: #5a4734;
  font-size: 12px;
  cursor: pointer;
  font-family: inherit;
  &:hover {
    background: rgba(255, 255, 255, 0.9);
  }
`;

const Skeleton = styled.div`
  padding: 80px 24px;
  text-align: center;
  color: #b59a76;
`;

const FALLBACK_HERO = "/animal_crossing_sky.png";

function formatWeddingDate(iso: string | null, timezone: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  // 결혼식 시작 시각은 hostess timezone 기준으로 항상 동일하게 보여야 함.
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
  const { player, logout } = useGame();
  const [wedding, setWedding] = useState<WeddingInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getWedding()
      .then(setWedding)
      .catch((err) => console.error("청첩장 정보 로드 실패:", err))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !wedding) {
    return (
      <Page>
        <Content>
          <Skeleton>청첩장을 불러오는 중...</Skeleton>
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
        <Hero $bg={heroBg}>
          <Names>
            {wedding.groomName ?? "신랑"}
            <span className="amp">&</span>
            {wedding.brideName ?? "신부"}
          </Names>
          {dateText && <HeroDate>{dateText}</HeroDate>}
        </Hero>

        {(wedding.groomMessage || wedding.brideMessage) && (
          <Section>
            <SectionTitle>인사말</SectionTitle>
            <Greeting>
              {wedding.groomMessage}
              {wedding.groomMessage && wedding.brideMessage && "\n\n"}
              {wedding.brideMessage}
            </Greeting>
          </Section>
        )}

        <Section>
          <SectionTitle>예식 안내</SectionTitle>
          <InfoCard>
            <InfoRow>
              <strong>일시</strong>
              <span>{dateText || "추후 안내"}</span>
            </InfoRow>
            <InfoRow>
              <strong>장소</strong>
              <span>{venue?.name ?? "추후 안내"}</span>
            </InfoRow>
            {venue?.address && (
              <InfoRow>
                <strong>주소</strong>
                <span>{venue.address}</span>
              </InfoRow>
            )}
            {venue?.parkingInfo && (
              <InfoRow>
                <strong>주차</strong>
                <span>{venue.parkingInfo}</span>
              </InfoRow>
            )}
            {mapUrl && (
              <MapButton href={mapUrl} target="_blank" rel="noreferrer">
                지도에서 보기
              </MapButton>
            )}
          </InfoCard>
        </Section>

        {wedding.gallery.length > 0 && (
          <Section>
            <SectionTitle>갤러리</SectionTitle>
            <Gallery>
              {wedding.gallery.map((photo, idx) => (
                <GalleryItem
                  key={idx}
                  $src={photo.url}
                  title={photo.caption ?? undefined}
                />
              ))}
            </Gallery>
          </Section>
        )}

        <Section>
          <SectionTitle>축하 한마디</SectionTitle>
          <GuestbookPanel />
        </Section>

        <Section>
          <SectionTitle>하객 명단</SectionTitle>
          <GuestList />
        </Section>

        {player && (
          <FooterBar>
            <FooterButton onClick={logout}>로그아웃</FooterButton>
          </FooterBar>
        )}
      </Content>
    </Page>
  );
}
