import { createRoot } from 'react-dom/client'
import './index.css'
import { BrowserRouter, Route, Routes } from 'react-router'
import User from './components/User.jsx'
import Tasks from './components/Tasks.jsx'
import HomeLayout from './components/HomeLayout.jsx'
import Login from './components/login.jsx'
import TaskDetail from './components/TaskDetail.jsx'
import Register from './components/signup.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Workspaces from './components/Workspaces.jsx'

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Routes>
      <Route element={<ProtectedRoute />}>
      <Route element={<HomeLayout />}>
        <Route path="/" element={<Workspaces />} />
        <Route path="workspaces" element={<Workspaces />} />
        <Route path="user" element={<User />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="tasks/:id" element={<TaskDetail />} />
      </Route>
      </Route>
      <Route path="login" element={<Login />} />
      <Route path="signup" element={<Register />} />
      <Route path="register" element={<Register />} />
    </Routes>
  </BrowserRouter>
)
