import styled from "styled-components";
import { GatherWorldScreen } from "./GatherWorldScreen";

// 웨딩홀 픽셀 아케이드는 자체 HUD/화면 전환을 가지므로 풀블리드로 렌더한다.
// (청첩장으로 나가기 · 로그인 진입은 게임 내부에서 처리)
const Shell = styled.div`
  width: 100%;
  height: 100dvh;
  overflow: hidden;
`;

export function WorldScreen() {
  return (
    <Shell>
      <GatherWorldScreen />
    </Shell>
  );
}
