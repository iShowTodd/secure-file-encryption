import { useState } from 'react'
import Header from './components/Header.jsx'
import TabBar from './components/TabBar.jsx'
import CompareTab from './tabs/CompareTab.jsx'
import DecryptTab from './tabs/DecryptTab.jsx'
import EncryptTab from './tabs/EncryptTab.jsx'
import VerifyTab from './tabs/VerifyTab.jsx'

const TABS = ['Encrypt', 'Decrypt', 'Compare', 'Verify']

function App() {
  const [activeTab, setActiveTab] = useState('Encrypt')

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8">
      <main className="mx-auto max-w-2xl rounded-lg bg-white p-6 shadow">
        <Header />
        <TabBar tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />

        {activeTab === 'Encrypt' && <EncryptTab />}
        {activeTab === 'Decrypt' && <DecryptTab />}
        {activeTab === 'Compare' && <CompareTab />}
        {activeTab === 'Verify' && <VerifyTab />}
      </main>
    </div>
  )
}

export default App
