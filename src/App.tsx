import { useEffect } from 'react'
import { useAuth } from './store/useAuth'
import { useUI } from './store/useUI'
import { Background } from './components/Background'
import { Splash } from './components/Splash'
import { LoginGate } from './components/LoginGate'
import { Board } from './components/Board'
import { AdminConsole } from './components/AdminConsole'
import { LinkFormModal } from './components/modals/LinkFormModal'
import { NewsFormModal } from './components/news/NewsFormModal'

function App() {
  const status = useAuth((s) => s.status)
  const check = useAuth((s) => s.check)
  const isAdmin = useAuth((s) => s.user?.role === 'admin')
  const screen = useUI((s) => s.screen)

  useEffect(() => {
    void check()
  }, [check])

  const showAdmin = status === 'authed' && isAdmin && screen === 'admin'

  return (
    <>
      <Background />
      {status === 'checking' && <Splash />}
      {status === 'anon' && <LoginGate />}
      {status === 'authed' && (showAdmin ? <AdminConsole /> : <Board />)}
      {status === 'authed' && (
        <>
          <LinkFormModal />
          <NewsFormModal />
        </>
      )}
    </>
  )
}

export default App
