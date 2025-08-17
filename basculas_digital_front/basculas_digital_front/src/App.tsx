import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './App.css'
import ErrorBoundary from './hooks/ErrorBoundary'
import Home from './pages/Home/Home'
import LoginPage from './pages/LoginPage/LoginPage.tsx'
import RegisterForm from './components/RegisterForm/RegisterForm.tsx'



const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
      <Routes>
      <Route path='/' element={<LoginPage />} />
      <Route path='/login' element={<LoginPage/>} />
      <Route path='/register' element={<RegisterForm />} />
      <Route path="/home" element={<Home />} />
      
        
      </Routes>
      </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App