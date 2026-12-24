import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Dashboard from './pages/Dashboard'
import CreateQuiz from './pages/CreateQuiz'
import Join from './pages/Join'
import Room from './pages/Room'
import './style.css'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="host" element={<Dashboard />} />
        <Route path="host/create" element={<CreateQuiz />} />
        <Route path="host/room/:roomCode" element={<Room role="host" />} />
        <Route path="join" element={<Join />} />
        <Route path="play/:roomCode" element={<Room role="player" />} />
        <Route path="*" element={<Navigate replace to="/" />} />
      </Route>
    </Routes>
  </BrowserRouter>
)
