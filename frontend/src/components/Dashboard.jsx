import React, { useState } from 'react';

const Dashboard = ({ receipts }) => {
  const now = new Date();
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [viewYear, setViewYear] = useState(now.getFullYear());

  // Available Years derivation
  const availableYears = [...new Set(receipts.map(r => 
    new Date(r.date || r.created_at).getFullYear()
  ))].sort((a, b) => b - a);
  if (availableYears.length === 0) availableYears.push(now.getFullYear());

  // Filter data for selected period
  const filteredData = receipts.filter((r) => {
    const d = new Date(r.date || r.created_at);
    return d.getMonth() === viewMonth && d.getFullYear() === viewYear;
  });

  // Split Income vs Expense Calculations
  const incomeData = filteredData.filter(r => r.type === 'income');
  const expenseData = filteredData.filter(r => r.type === 'expense');

  const totalIncome = incomeData.reduce((acc, r) => acc + r.amount, 0);
  const totalExpense = expenseData.reduce((acc, r) => acc + r.amount, 0);
  const netBalance = totalIncome - totalExpense; // Net = In - Out

  // Daily Average (Based only on Expenses)
  const getDaysInMonth = (month, year) => new Date(year, month + 1, 0).getDate();
  let daysToDivideBy = (viewMonth === now.getMonth() && viewYear === now.getFullYear()) 
    ? now.getDate() 
    : getDaysInMonth(viewMonth, viewYear);
  
  const dailyAvg = totalExpense / (daysToDivideBy || 1);

  // Category Breakdown (Only for Expenses)
  const expenseCategories = expenseData.reduce((acc, r) => {
    const cat = r.category || 'Others';
    acc[cat] = (acc[cat] || 0) + r.amount;
    return acc;
  }, {});

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-5xl font-black tracking-tighter text-slate-900">Overview.</h1>
          <p className="text-slate-500 font-medium mt-1">Cash flow for the selected period</p>
        </div>

        <div className="flex gap-3">
          <select value={viewMonth} onChange={(e) => setViewMonth(parseInt(e.target.value))} className="bg-white border-none rounded-2xl px-6 py-3 font-bold text-slate-600 shadow-sm focus:ring-2 focus:ring-indigo-500">
            {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((m, i) => (
              <option key={m} value={i}>{m}</option>
            ))}
          </select>
          <select value={viewYear} onChange={(e) => setViewYear(parseInt(e.target.value))} className="bg-white border-none rounded-2xl px-6 py-3 font-bold text-slate-600 shadow-sm focus:ring-2 focus:ring-indigo-500">
            {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </header>

      {/* Statistics Grid: Now showing the Balance */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Total Income" value={totalIncome} theme="emerald" />
        <StatCard title="Total Expenses" value={totalExpense} theme="indigo" />
        <StatCard title="Net Balance" value={netBalance} theme={netBalance >= 0 ? "emerald" : "slate"} />
      </div>

      <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
        <h3 className="text-xl font-bold text-slate-900 mb-8">Expense Breakdown</h3>
        <div className="space-y-8">
          {expenseData.length > 0 ? (
            Object.entries(expenseCategories).sort((a, b) => b[1] - a[1]).map(([cat, val]) => {
                const percentage = (val / totalExpense) * 100;
                return (
                  <div key={cat} className="space-y-3">
                    <div className="flex justify-between text-xs font-black uppercase tracking-widest">
                      <span className="text-slate-400">{cat}</span>
                      <span className="text-slate-900">MYR {val.toFixed(2)} ({percentage.toFixed(0)}%)</span>
                    </div>
                    <div className="h-2 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                      <div className="h-full bg-indigo-500 rounded-full transition-all duration-1000" style={{ width: `${percentage}%` }} />
                    </div>
                  </div>
                );
              })
          ) : (
            <p className="text-center text-slate-400 font-medium italic">No expenses found for this period.</p>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, theme }) => {
  const themeStyles = {
    indigo: 'border-t-indigo-500',
    emerald: 'border-t-emerald-500',
    slate: 'border-t-slate-400'
  };
  return (
    <div className={`bg-white p-8 rounded-[2rem] border border-slate-100 border-t-4 shadow-sm ${themeStyles[theme]}`}>
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">{title}</p>
      <p className="text-3xl font-black text-slate-900 tracking-tight">MYR {value.toFixed(2)}</p>
    </div>
  );
};

export default Dashboard;