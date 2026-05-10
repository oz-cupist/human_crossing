import { useEffect, useState } from "react";
import styled from "styled-components";

const Wrapper = styled.section`
  padding: 56px 28px 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
`;

const Tag = styled.p`
  font-size: 11px;
  letter-spacing: 0.42em;
  text-transform: uppercase;
  color: #a08968;
  font-weight: 600;
  margin: 0;
`;

const Divider = styled.div`
  width: 32px;
  height: 1px;
  background: #d8c9ae;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  width: 100%;
  max-width: 360px;
`;

const Cell = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  position: relative;

  & + &::before {
    content: "";
    position: absolute;
    left: 0;
    top: 14%;
    bottom: 14%;
    width: 1px;
    background: #ede2cf;
  }
`;

const Value = styled.span`
  font-size: 28px;
  font-weight: 300;
  color: #4a3d2f;
  letter-spacing: 0.02em;
  line-height: 1;
`;

const Label = styled.span`
  font-size: 10px;
  letter-spacing: 0.24em;
  color: #a08968;
  text-transform: uppercase;
  font-weight: 500;
`;

const Summary = styled.p`
  font-size: 13px;
  color: #6b5b48;
  margin: 0;
  letter-spacing: 0.04em;

  strong {
    color: #4a3d2f;
    font-weight: 600;
  }
`;

type Diff = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

function diff(target: number, now: number): Diff {
  const ms = Math.max(0, target - now);
  const totalSeconds = Math.floor(ms / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

const pad2 = (n: number) => String(n).padStart(2, "0");

export function DDayBanner({
  weddingDate,
  groomName,
  brideName,
}: {
  weddingDate: string | null;
  groomName: string | null;
  brideName: string | null;
}) {
  const target = weddingDate ? new Date(weddingDate).getTime() : null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!target) return;
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  if (!target || isNaN(target)) return null;
  if (target - now <= 0) return null; // 결혼식 이후엔 숨김

  const d = diff(target, now);
  const coupleLabel = [groomName, brideName].filter(Boolean).join(" · ") ||
    "신랑신부";

  return (
    <Wrapper>
      <Tag>D - {d.days}</Tag>
      <Divider />
      <Grid>
        <Cell>
          <Value>{d.days}</Value>
          <Label>Days</Label>
        </Cell>
        <Cell>
          <Value>{pad2(d.hours)}</Value>
          <Label>Hours</Label>
        </Cell>
        <Cell>
          <Value>{pad2(d.minutes)}</Value>
          <Label>Min</Label>
        </Cell>
        <Cell>
          <Value>{pad2(d.seconds)}</Value>
          <Label>Sec</Label>
        </Cell>
      </Grid>
      <Summary>
        <strong>{coupleLabel}</strong>의 결혼식까지 <strong>{d.days}</strong>일
        남았습니다
      </Summary>
    </Wrapper>
  );
}
