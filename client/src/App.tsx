import { Navigate, Route, Routes } from 'react-router-dom';
import { useCareer } from './lib/store';
import { Landing } from './screens/Landing';
import { Create } from './screens/Create';
import { GameShell } from './screens/GameShell';
import { Home } from './screens/Home';
import { SeasonTab } from './screens/SeasonTab';
import { PlayerTab } from './screens/PlayerTab';
import { ReactionsTab } from './screens/ReactionsTab';
import { RecordsTab } from './screens/RecordsTab';
import { Guide } from './screens/Guide';

export default function App() {
  const career = useCareer();
  return (
    <Routes>
      <Route path="/new" element={<Create />} />
      <Route path="/guide" element={<Guide />} />
      {career ? (
        <Route element={<GameShell career={career} />}>
          <Route index element={<Home career={career} />} />
          <Route path="season" element={<SeasonTab career={career} />} />
          <Route path="player" element={<PlayerTab career={career} />} />
          <Route path="reactions" element={<ReactionsTab career={career} />} />
          <Route path="records" element={<RecordsTab career={career} />} />
        </Route>
      ) : (
        <Route index element={<Landing />} />
      )}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
