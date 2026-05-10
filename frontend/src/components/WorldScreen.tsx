import styled from "styled-components";
import { useNavigate } from "react-router-dom";
import { ThreeDWorldScreen } from "./ThreeDWorldScreen";
import { useGame } from "../contexts/useGame";

const Shell = styled.div`
  width: 100%;
  height: 100%;
  position: relative;
  overflow-y: auto;
  overflow-x: hidden;
  font-family: "Cafe24Ssurround", sans-serif;
`;

const TopBar = styled.div`
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 20;
  display: inline-flex;
  gap: 8px;
  padding: 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(18px);
  box-shadow: 0 16px 40px rgba(39, 63, 54, 0.16);

  @media (max-width: 640px) {
    top: 14px;
    right: 14px;
    left: 14px;
    justify-content: center;
  }
`;

const PillButton = styled.button<{ $primary?: boolean }>`
  border: none;
  border-radius: 999px;
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  color: ${({ $primary }) => ($primary ? "#ffffff" : "#35624f")};
  background: ${({ $primary }) =>
    $primary ? "linear-gradient(135deg, #c98e57, #a26a3a)" : "transparent"};
  transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;

  &:hover {
    transform: translateY(-1px);
  }
`;

export function WorldScreen() {
  const navigate = useNavigate();
  const { logout } = useGame();

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <Shell>
      <TopBar>
        <PillButton type="button" onClick={() => navigate("/")}>청첩장</PillButton>
        <PillButton type="button" $primary>3D 월드</PillButton>
        <PillButton type="button" onClick={handleLogout}>로그아웃</PillButton>
      </TopBar>
      <ThreeDWorldScreen />
    </Shell>
  );
}
