import React, { useState, useEffect } from 'react';
import axios from 'axios';
import UploadModal from './components/UploadModal';
import EditModal from './components/EditModal';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import * as XLSX from 'xlsx';


function App() {
    const [receipts, setReceipts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isUploadOpen, setIsUploadOpen] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState('All');
    const [activeTab, setActiveTab] = useState('dashboard');

    const apiEndpoint = 'http://localhost:8000';

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const res = await axios.get(`${apiEndpoint}/records`);
            setReceipts(res.data);
            setLoading(false);
        } catch (err) {
            console.error(`Backend Error: ${err}`);
            setLoading(false);
        }
    };

    const handleAIResult = (aiData) => {
        setEditingRecord({
            ...aiData,
            date: new Date().toISOString().split('T')[0], 
            isNew: true 
        });
    };

    const openManualEntry = () => {
        setEditingRecord({
            merchant_name: '',
            amount: 0,
            currency: 'MYR',
            category: 'Others',
            description: '',
            date: new Date().toISOString().split('T')[0], 
            isNew: true
        });
    };

    const deleteRecord = async (id) => {
        if (!window.confirm("Delete this record permanently?")) return;
        try {
            await axios.delete(`${apiEndpoint}/delete/${id}`);
            setReceipts(receipts.filter(r => r.id !== id));
        } catch (err) {
            alert(`Delete Failed: ${err.response?.data?.detail || err.message}`);
        }
    };

    // Filter Logic
    const filteredReceipts = receipts.filter(r => {
        if (selectedMonth === 'All') return true;
        
        // Priority: Use manual 'date', fallback to 'created_at' for old data
        const dateToUse = r.date || r.created_at;
        const recordMonth = new Date(dateToUse).toLocaleString('default', { month: 'long' });
        
        return recordMonth === selectedMonth;
    });

    const totalSpent = filteredReceipts.reduce((acc, r) => acc + r.amount, 0);

    const handleExport = () => {
        if (filteredReceipts.length === 0){
            alert("No data available to export for this period");
            return;
        }

        const worksheetData = filteredReceipts.map(r => ({
            "Date": r.date || new Date(r.created_at).toLocaleDateString(),
            "Merchant": r.merchant_name,
            "Category": r.category,
            "Amount": r.amount,
            "Currency": r.currency || 'MYR',
            "Description": r.description || '',
            "Type": r.type
        }));

        // generate workbook
        const worksheet = XLSX.utils.json_to_sheet(worksheetData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Expenses");

        //filename
        const fileName = `SmartSpend_${selectedMonth}_${new Date().getFullYear()}.xlsx`;
        XLSX.writeFile(workbook, fileName);
    
    }
    const openIncomeEntry = () => {
    setEditingRecord({
        merchant_name: 'Source/Employer',
        amount: 0,
        currency: 'MYR',
        category: 'Salary', // Default income category
        description: '',
        date: new Date().toISOString().split('T')[0],
        type: 'income',
        isNew: true
    });
};

    return (
        <div className="flex min-h-screen bg-[#f9fafb]">
            {/* Navigation Sidebar */}
            <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

            {/* Main Content Area */}
            <main className="flex-1 p-8 md:p-16 overflow-y-auto">
                <div className="max-w-5xl mx-auto">
                    
                    {activeTab === 'dashboard' ? (
                        <Dashboard receipts={receipts} />
                    ) : (
                        <div className="animate-in fade-in duration-500">
                            {/* 1. FIXED HEADER: Uses totalSpent, not 'r' */}
                            <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-16 gap-6">
                                <div>
                                    <h1 className="text-5xl font-black tracking-tighter text-slate-900">
                                        Records.
                                    </h1>
                                    <p className="text-slate-500 font-medium mt-1">
                                        {selectedMonth === 'All' ? 'Total' : selectedMonth} Summary: 
                                        <span className="text-slate-900 font-bold ml-2">
                                            MYR {totalSpent.toFixed(2)}
                                        </span>
                                    </p>
                                </div>

                                {/* Controls Group */}
                                <div className="flex flex-wrap items-center gap-3">
                                    <select 
                                        value={selectedMonth}
                                        onChange={(e) => setSelectedMonth(e.target.value)}
                                        className="bg-white border-none rounded-xl px-4 font-bold text-slate-600 shadow-sm focus:ring-2 focus:ring-indigo-500 h-[56px] min-w-[140px]"
                                    >
                                        <option value="All">All Time</option>
                                        {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map(m => (
                                            <option key={m} value={m}>{m}</option>
                                        ))}
                                    </select>

                                    <div className="flex gap-2">
                                        <button onClick={() => setIsUploadOpen(true)} className="bg-indigo-600 text-white px-6 py-4 rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all h-[56px]">
                                            Scan
                                        </button>
                                        <button onClick={openManualEntry} className="bg-white text-indigo-600 px-6 py-4 rounded-2xl font-bold border border-indigo-50 shadow-sm hover:bg-slate-50 transition-all h-[56px]">
                                            + Manual
                                        </button>
                                    </div>

                                    <div className="flex gap-2">
                                        <button 
                                            onClick={openIncomeEntry}
                                            className="text-emerald-600 bg-emerald-50 px-5 py-4 rounded-2xl font-bold hover:bg-emerald-100 transition-all h-[56px] text-sm"
                                        >
                                            + Income
                                        </button>
                                        <button 
                                            onClick={handleExport}
                                            className="bg-white text-slate-500 px-5 py-4 rounded-2xl font-bold border border-slate-100 shadow-sm hover:bg-slate-50 transition-all h-[56px] text-sm"
                                        >
                                            Export
                                        </button>
                                    </div>
                                </div>
                            </header>

                            {/* 2. TRANSACTIONS LIST */}
                            {loading ? (
                                <div className="text-center py-20 animate-pulse text-slate-400 font-bold uppercase tracking-widest">
                                    Syncing...
                                </div>
                            ) : (
                                <div className="flex flex-col gap-4">
                                    {filteredReceipts.length > 0 ? (
                                        filteredReceipts.map(r => (
                                            <div key={r.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between group">
                                                <div className="flex items-center gap-6">
                                                    <div className="h-12 w-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 font-black text-xs uppercase">
                                                        {r.category?.substring(0, 2) || 'TX'}
                                                    </div>
                                                    <div>
                                                        <h2 className="text-lg font-bold text-slate-800 uppercase tracking-tight">{r.merchant_name}</h2>
                                                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-0.5">
                                                            {new Date(r.date || r.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-8">
                                                    <div className="text-right">
                                                        <span className="text-slate-300 font-bold text-sm mr-1">{r.currency || 'MYR'}</span>
                                                        {/* Amount logic correctly placed inside the loop */}
                                                        <span className={`text-2xl font-black ${r.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                                                            {r.type === 'income' ? '+' : '-'} {r.amount.toFixed(2)}
                                                        </span>
                                                    </div>
                                                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button onClick={() => setEditingRecord(r)} className="p-2 text-slate-400 hover:text-indigo-600"><span className="text-[10px] font-black uppercase">Edit</span></button>
                                                        <button onClick={() => deleteRecord(r.id)} className="p-2 text-slate-400 hover:text-red-500"><span className="text-[10px] font-black uppercase">Delete</span></button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-20 text-slate-300 italic font-medium">No records found.</div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </main>

            <UploadModal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} onUploadSuccess={handleAIResult} />
            {editingRecord && (
                <EditModal record={editingRecord} onClose={() => setEditingRecord(null)} onUpdateSuccess={fetchData} />
            )}
        </div>
    );
    }

export default App;