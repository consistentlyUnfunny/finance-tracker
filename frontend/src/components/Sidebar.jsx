import React from 'react';

const Sidebar = ({ activeTab, setActiveTab }) => {
  const menus = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'transactions', label: 'Transactions' }
  ];

  return (
    <div className="w-64 bg-white border-r border-slate-100 h-screen sticky top-0 flex flex-col p-6">
      <div className="mb-12">
        <h1 className="text-2xl font-black tracking-tighter text-slate-900">
          Smart<span className="text-indigo-600">Spend.</span>
        </h1>
      </div>

      <nav className="flex-1 space-y-2">
        {menus.map((menu) => (
          <button
            key={menu.id}
            onClick={() => setActiveTab(menu.id)}
            className={`w-full flex items-center px-6 py-3 rounded-2xl font-bold transition-all ${
              activeTab === menu.id
                ? 'bg-indigo-50 text-indigo-600'
                : 'text-slate-400 hover:bg-slate-50'
            }`}
          >
            {menu.label}
          </button>
        ))}
      </nav>
      
      <div className="mt-auto pt-6 border-t border-slate-50">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">
          v1.2.0 Stable
        </p>
      </div>
    </div>
  );
};

export default Sidebar;