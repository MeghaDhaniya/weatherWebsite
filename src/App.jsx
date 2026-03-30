import { BrowserRouter, Route, Routes } from 'react-router-dom'
import NavBar from './components/NavBar.jsx'
import CurrentWeatherPage from './pages/CurrentWeatherPage.jsx'
import HistoricalTrendsPage from './pages/HistoricalTrendsPage.jsx'
import './App.css'

export default function App() {
  return (
    <BrowserRouter>
      <div className="appShell">
        <NavBar />
        <main className="appMain">
          <Routes>
            <Route path="/" element={<CurrentWeatherPage />} />
            <Route path="/history" element={<HistoricalTrendsPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}
