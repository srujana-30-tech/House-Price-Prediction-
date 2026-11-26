import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Landing from './pages/Landing'
import Predict from './pages/Predict'
import Insights from './pages/Insights'
import About from './pages/About'
export default function App() {
  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/"         element={<Landing />} />
          <Route path="/predict"  element={<Predict />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/about"    element={<About />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
