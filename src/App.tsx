import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import SetupPage from './pages/SetupPage';
import HandPage from './pages/HandPage';
import ResultPage from './pages/ResultPage';
import HistoryPage from './pages/HistoryPage';
import HistoryDetailPage from './pages/HistoryDetailPage';
import DevHistoryPage from './pages/DevHistoryPage';
import PrivacyPage from './pages/PrivacyPage';
import SettingsPage from './pages/SettingsPage';
import OAuthConsentPage from './pages/OAuthConsentPage';
import Quiz3betPage from './pages/Quiz3betPage';
import './App.css';

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <BrowserRouter>
          <div className="app">
            <Routes>
              <Route path="/setup" element={<SetupPage />} />
              <Route path="/hand" element={<HandPage />} />
              <Route path="/result" element={<ResultPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/history/:id" element={<HistoryDetailPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              {/* Claude などの MCP クライアントへの接続を許可する画面（Supabase の OAuth サーバーから来る） */}
              <Route path="/oauth/consent" element={<OAuthConsentPage />} />
              {/* DEV 専用: ログイン・API なしで履歴画面の見た目を確認する（本番ではsetupへ流れる） */}
              {import.meta.env.DEV && <Route path="/dev/history" element={<DevHistoryPage />} />}
              {/* 3bet 練習クイズ（隠しページ）。ナビにリンクは出さず noindex。遠征先のプレビューでも使うので本番ビルドにも含める */}
              <Route path="/dev/3bet" element={<Quiz3betPage />} />
              {/* ルート or 不明なパスはsetupへ */}
              <Route path="*" element={<Navigate to="/setup" replace />} />
            </Routes>
          </div>
        </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  );
}
