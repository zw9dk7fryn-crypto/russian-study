import { HashRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ProgressProvider } from "./lib/progress";
import { CaseDrillPage, CasesPage } from "./pages/CasesPage";
import { GrammarDetail, GrammarList } from "./pages/GrammarPage";
import { Home } from "./pages/Home";
import { ProgressPage } from "./pages/ProgressPage";
import { SentencesPage } from "./pages/SentencesPage";
import { VerbDrillPage, VerbsPage } from "./pages/VerbsPage";
import { Flashcards, VocabList, VocabTest } from "./pages/VocabPages";

export function App() {
  return (
    <ProgressProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="vocab" element={<VocabList />} />
            <Route path="vocab/cards" element={<Flashcards />} />
            <Route path="vocab/test" element={<VocabTest />} />
            <Route path="grammar" element={<GrammarList />} />
            <Route path="grammar/:section" element={<GrammarDetail />} />
            <Route path="cases" element={<CasesPage />} />
            <Route path="cases/drill" element={<CaseDrillPage />} />
            <Route path="verbs" element={<VerbsPage />} />
            <Route path="verbs/drill" element={<VerbDrillPage />} />
            <Route path="sentences" element={<SentencesPage />} />
            <Route path="progress" element={<ProgressPage />} />
            <Route path="*" element={<Home />} />
          </Route>
        </Routes>
      </HashRouter>
    </ProgressProvider>
  );
}
