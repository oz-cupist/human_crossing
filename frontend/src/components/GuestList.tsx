import { useEffect, useState } from "react";
import styled from "styled-components";
import { useGame } from "../contexts/useGame";
import { getPlayers } from "../api/player";
import type { PlayerData } from "../types/player";

const Card = styled.section`
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  border-radius: 20px;
  padding: 22px;
  width: 100%;
  color: #2d3436;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 14px;
`;

const Title = styled.h2`
  font-size: 16px;
  font-weight: 700;
  margin: 0;
  flex: 1;
  color: #4a3a2c;
  letter-spacing: 0.02em;
`;

const Refresh = styled.button`
  background: rgba(0, 0, 0, 0.06);
  border: 1px solid rgba(0, 0, 0, 0.1);
  color: #2d3436;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  cursor: pointer;
  &:hover {
    background: rgba(0, 0, 0, 0.1);
  }
`;

const Item = styled.div<{ $isMe: boolean }>`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 10px;
  background: ${({ $isMe }) =>
    $isMe ? "rgba(212, 165, 116, 0.18)" : "rgba(0, 0, 0, 0.03)"};
  margin-bottom: 6px;
  &:last-child {
    margin-bottom: 0;
  }
`;

const Name = styled.span`
  font-weight: 600;
  font-size: 14px;
`;

const Joined = styled.span`
  font-size: 11px;
  opacity: 0.6;
`;

const Badge = styled.span`
  background: #c98e57;
  color: white;
  padding: 2px 8px;
  border-radius: 8px;
  font-size: 10px;
  margin-left: 8px;
  vertical-align: middle;
`;

const Empty = styled.p`
  text-align: center;
  opacity: 0.55;
  font-size: 13px;
  margin: 12px 0 0;
`;

export function GuestList() {
  const { player } = useGame();
  const [players, setPlayers] = useState<PlayerData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPlayers = async () => {
    setLoading(true);
    try {
      const data = await getPlayers();
      setPlayers(data);
    } catch (err) {
      console.error("플레이어 목록 조회 실패:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlayers();
  }, []);

  return (
    <Card>
      <Header>
        <Title>하객 명단 ({players.length})</Title>
        <Refresh onClick={fetchPlayers} disabled={loading}>
          {loading ? "로딩..." : "새로고침"}
        </Refresh>
      </Header>
      {players.length === 0 && !loading && (
        <Empty>아직 등록된 하객이 없습니다.</Empty>
      )}
      {players.map((p) => (
        <Item key={p.id} $isMe={!!player && p.id === player.id}>
          <div>
            <Name>{p.nickname}</Name>
            {!!player && p.id === player.id && <Badge>나</Badge>}
          </div>
          <Joined>{new Date(p.joinedAt).toLocaleDateString("ko-KR")}</Joined>
        </Item>
      ))}
    </Card>
  );
}
