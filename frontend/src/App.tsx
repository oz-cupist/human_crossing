import { GameProvider } from "./contexts/GameContext";
import { AuthScreen } from "./components/AuthScreen";
import { PostLoginShell } from "./components/PostLoginShell";
import { useGame } from "./contexts/useGame";

function AppContent() {
  const { isGameStarted } = useGame();
  return isGameStarted ? <PostLoginShell /> : <AuthScreen />;
}

function App() {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
}

export default App;
