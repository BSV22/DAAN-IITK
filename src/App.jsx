import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Admin from './pages/Admin'
import Login from './pages/Login'
import NotAuthorized from './pages/NotAuthorized'
import CoAdminRequest from './pages/CoAdminRequest'
import { RequireAdmin } from './components/Guards'
import Companies from './pages/Companies'
import Company from './pages/Company'
import Experience from './pages/Experience'
import Prep from './pages/Prep'
import Submit from './pages/Submit'
import MySubmissions from './pages/MySubmissions'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Companies />} />
        <Route path="guidanceform" element={<Submit />} />
        <Route path="placement" element={<Navigate to="/guidanceform" replace />} />
        <Route path="placements" element={<Navigate to="/guidanceform" replace />} />
        <Route path="company/:slug" element={<Company />} />
        <Route path="experience/:id" element={<Experience />} />
        <Route path="prep" element={<Prep />} />
        <Route path="submit" element={<Submit />} />
        <Route path="my-submissions" element={<MySubmissions />} />
        <Route path="admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
        <Route path="coadmin-request" element={<CoAdminRequest />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/not-authorized" element={<NotAuthorized />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
