import { Navigate, Route, Routes } from "react-router-dom";
import { ToastProvider } from "@/components/Toast";
import { GameProvider } from "@/context/GameContext";
import HomePage from "@/pages/HomePage";
import PlayPage from "@/pages/PlayPage";
import GuessPage from "@/pages/GuessPage";
import ResultPage from "@/pages/ResultPage";
import LearnPage from "@/pages/LearnPage";
import HowToPlayPage from "@/pages/HowToPlayPage";
import AdminPage from "@/pages/AdminPage";
import AdminLoginPage from "@/pages/AdminLoginPage";

export default function App() {
  return (
    <>
      <div className="ambient-backdrop" aria-hidden="true" />
      <ToastProvider>
        <GameProvider>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/play" element={<PlayPage />} />
            <Route path="/guess" element={<GuessPage />} />
            <Route path="/result" element={<ResultPage />} />
            <Route path="/learn" element={<LearnPage />} />
            <Route path="/how-to-play" element={<HowToPlayPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </GameProvider>
      </ToastProvider>
    </>
  );
}
