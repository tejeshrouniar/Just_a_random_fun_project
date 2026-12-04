import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import ShatteredLayout from './components/ShatteredLayout';
import Home from './pages/Home';
import Planets from './pages/Planets';
import Missions from './pages/Missions';
import Gallery from './pages/Gallery';

const router = createBrowserRouter([
  {
    path: '/',
    Component: ShatteredLayout,
    children: [
      { index: true, Component: Home },
      { path: 'planets', Component: Planets },
      { path: 'missions', Component: Missions },
      { path: 'gallery', Component: Gallery },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
