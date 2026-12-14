import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './SolimanSite.jsx'
import './index.css'

createRoot(document.getElementById('app')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
