import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { GameProvider } from "./contexts/GameContext";
import { AuthScreen } from "./components/AuthScreen";
import { InvitationScreen } from "./components/InvitationScreen";
import { WorldScreen } from "./components/WorldScreen";

function App() {
  return (
    <GameProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<InvitationScreen />} />
          <Route path="/login" element={<AuthScreen />} />
          {/* 웨딩홀 아케이드는 로그인 없이 입장 가능(방명록 작성 시에만 로그인). */}
          <Route path="/world" element={<WorldScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </GameProvider>
  );
}

export default App;
