import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { GameProvider } from "./contexts/GameContext";
import { AuthScreen } from "./components/AuthScreen";
import { InvitationScreen } from "./components/InvitationScreen";
import { WorldScreen } from "./components/WorldScreen";
import { ProtectedRoute } from "./components/ProtectedRoute";

function App() {
  return (
    <GameProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<InvitationScreen />} />
          <Route path="/login" element={<AuthScreen />} />
          <Route
            path="/world"
            element={
              <ProtectedRoute>
                <WorldScreen />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </GameProvider>
  );
}

export default App;
