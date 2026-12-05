import { useState } from 'react'
import Header from './components/Header.jsx'
import TabBar from './components/TabBar.jsx'

const TABS = ['Encrypt', 'Decrypt', 'Compare', 'Verify']

function App() {
  const [activeTab, setActiveTab] = useState('Encrypt')

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <main className="mx-auto max-w-2xl rounded-lg bg-white p-6 shadow">
        <Header />
        <TabBar tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />

        {activeTab === 'Encrypt' && (
          <p className="text-sm text-gray-700">Encrypt tab coming soon</p>
        )}
        {activeTab === 'Decrypt' && (
          <p className="text-sm text-gray-700">Decrypt tab coming soon</p>
        )}
        {activeTab === 'Compare' && (
          <p className="text-sm text-gray-700">Compare tab coming soon</p>
        )}
        {activeTab === 'Verify' && (
          <p className="text-sm text-gray-700">Verify tab coming soon</p>
        )}
      </main>
    </div>
  )
}

export default App
