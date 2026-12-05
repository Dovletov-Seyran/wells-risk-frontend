import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './store/store'
import 'bootstrap/dist/css/bootstrap.min.css'
import App from './App.tsx'

const root = createRoot(document.getElementById('root')!)
if (import.meta.env.MODE === 'tauri') {
  void import('./native/NativeApp').then(({ default: NativeApp }) => {
    root.render(<StrictMode><NativeApp /></StrictMode>)
  })
} else {
  root.render(<StrictMode><Provider store={store}><App /></Provider></StrictMode>)
}
