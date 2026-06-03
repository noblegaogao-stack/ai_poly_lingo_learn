import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Home from '@/pages/Home'
import Login from '@/pages/auth/Login'
import Register from '@/pages/auth/Register'
import Onboarding from '@/pages/Onboarding'
import AppShell from '@/layouts/AppShell'
import { RequireAuth } from '@/components/RequireAuth'
import Dashboard from '@/pages/app/Dashboard'
import Courses from '@/pages/app/Courses'
import CourseDetail from '@/pages/app/CourseDetail'
import Lesson from '@/pages/app/Lesson'
import PracticeHub from '@/pages/app/PracticeHub'
import VocabPractice from '@/pages/app/practice/Vocab'
import GrammarPractice from '@/pages/app/practice/Grammar'
import SpeakingPractice from '@/pages/app/practice/Speaking'
import ListeningPractice from '@/pages/app/practice/Listening'
import Community from '@/pages/app/Community'
import PostDetail from '@/pages/app/PostDetail'
import Achievements from '@/pages/app/Achievements'
import Profile from '@/pages/app/Profile'

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/auth/login" element={<Login />} />
        <Route path="/auth/register" element={<Register />} />

        <Route element={<RequireAuth />}>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="courses" element={<Courses />} />
            <Route path="course/:courseId" element={<CourseDetail />} />
            <Route path="lesson/:lessonId" element={<Lesson />} />
            <Route path="practice" element={<PracticeHub />} />
            <Route path="practice/vocab" element={<VocabPractice />} />
            <Route path="practice/grammar" element={<GrammarPractice />} />
            <Route path="practice/speaking" element={<SpeakingPractice />} />
            <Route path="practice/listening" element={<ListeningPractice />} />
            <Route path="community" element={<Community />} />
            <Route path="community/post/:postId" element={<PostDetail />} />
            <Route path="achievements" element={<Achievements />} />
            <Route path="profile" element={<Profile />} />
          </Route>
        </Route>

        <Route
          path="*"
          element={
            <div className="mx-auto flex min-h-screen max-w-[960px] items-center justify-center px-5">
              <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm text-white/70">
                页面不存在。返回 <a className="text-white underline decoration-white/25 underline-offset-4" href="/">首页</a>
              </div>
            </div>
          }
        />
      </Routes>
    </Router>
  )
}
