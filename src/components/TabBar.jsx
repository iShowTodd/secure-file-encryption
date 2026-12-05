function TabBar({ tabs, activeTab, onChange }) {
  return (
    <nav className="mb-6 flex flex-wrap gap-2 border-b border-gray-200">
      {tabs.map((tab) => {
        const isActive = tab === activeTab
        return (
          <button
            key={tab}
            type="button"
            onClick={() => onChange(tab)}
            className={
              isActive
                ? 'border-b-2 border-blue-600 px-3 py-2 text-sm font-semibold text-blue-600'
                : 'px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900'
            }
          >
            {tab}
          </button>
        )
      })}
    </nav>
  )
}

export default TabBar
