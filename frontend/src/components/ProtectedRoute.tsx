import { type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import styled from "styled-components";
import { useGame } from "../contexts/useGame";

const BootSplash = styled.div`
  width: 100%;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #a08968;
  font-size: 14px;
  letter-spacing: 0.08em;
`;

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isGameStarted, isBootstrapping } = useGame();
  const location = useLocation();

  if (isBootstrapping) {
    return <BootSplash>잠시만 기다려주세요…</BootSplash>;
  }

  if (!isGameStarted) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}
