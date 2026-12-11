import { useState } from 'react'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <h1 className="title text-red-600">Hello, World!</h1>
    </>
  )
}

export default App
