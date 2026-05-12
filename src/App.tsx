import { StudioProvider } from './studio/StudioContext'
import { StudioShell } from './studio/StudioShell'
import './index.css'

export default function App() {
  return (
    <StudioProvider>
      <StudioShell />
    </StudioProvider>
  )
}
