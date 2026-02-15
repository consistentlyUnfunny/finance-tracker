import React, { useState, useEffect } from 'react';
import axios from 'axios';

const EditModal = ({ record, onClose, onUpdateSuccess }) => {
    const [formData, setFormData] = useState({
        merchant_name: '',
        amount: 0,
        currency: 'MYR', 
        category: 'Others',
        description: '',
        date: new Date().toISOString().split('T')[0],
        type: 'expense' // 1. Added type to local state
    });
    
    const [isSaving, setIsSaving] = useState(false);
    const apiEndpoint = 'http://localhost:8000';

    // 2. Updated useEffect to capture the type from App.js
    useEffect(() => {
        if (record) {
            setFormData({
                merchant_name: record.merchant_name || '',
                amount: record.amount || 0,
                currency: record.currency || 'MYR',
                category: record.category || 'Others',
                description: record.description || '',
                date: record.date || new Date().toISOString().split('T')[0],
                type: record.type || 'expense' // CRITICAL: Pulls 'income' or 'expense'
            });
        }
    }, [record]);

    if (!record) return null;

    // 3. Dynamic Category Logic
    const incomeCategories = ["Salary", "Freelance", "Investments", "Gift", "Others"];
    const expenseCategories = ["Food", "Transport", "Utilities", "Entertainment", "Shopping", "Healthcare", "Others"];
    const currentCategories = formData.type === 'income' ? incomeCategories : expenseCategories;

    const handleSave = async () => {
        const rawAmount = formData.amount;
        if (rawAmount === '' || rawAmount === null || isNaN(rawAmount)) {
            alert("Amount cannot be empty.");
            return;
        }
        if (parseFloat(rawAmount) <= 0) {
            alert("Amount must be greater than 0.");
            return;
        }

        setIsSaving(true);
        try {
            if (record.isNew) {
                await axios.post(`${apiEndpoint}/records`, formData);
            } else {
                await axios.put(`${apiEndpoint}/update/${record.id}`, formData);
            }
            onUpdateSuccess();
            onClose();
        } catch (err) {
            alert("Save failed: " + err.message);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl animate-in fade-in zoom-in duration-300">
                
                {/* 4. Visual Header indicating Type */}
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-black tracking-tight text-slate-900">
                        {record.isNew ? "New Entry" : "Edit Record"}
                    </h2>
                    <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        formData.type === 'income' ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'
                    }`}>
                        {formData.type}
                    </span>
                </div>

                <div className="space-y-4 max-h-[60vh] overflow-y-auto px-2">
                    <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">
                            {formData.type === 'income' ? "Source" : "Merchant"}
                        </label>
                        <input 
                            className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500"
                            value={formData.merchant_name}
                            onChange={(e) => setFormData({...formData, merchant_name: e.target.value})}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Amount</label>
                            <input 
                                type="number"
                                className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-slate-700"
                                value={formData.amount}
                                onChange={(e) => setFormData({...formData, amount: parseFloat(e.target.value)})}
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Currency</label>
                            <input 
                                className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-slate-700"
                                value={formData.currency}
                                onChange={(e) => setFormData({...formData, currency: e.target.value.toUpperCase()})}
                            />
                        </div>
                    </div>

                    {/* 5. Updated Dynamic Category Dropdown */}
                    <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Category</label>
                        <select 
                            className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500"
                            value={formData.category}
                            onChange={(e) => setFormData({...formData, category: e.target.value})}
                        >
                            {currentCategories.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Description</label>
                        <textarea 
                            className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-slate-700"
                            rows="2"
                            value={formData.description}
                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                        />
                    </div>

                    <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Transaction Date</label>
                        <input 
                            type="date"
                            className="w-full bg-slate-50 border-none rounded-2xl p-4 mt-1 font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                            value={formData.date}
                            onChange={(e) => setFormData({...formData, date: e.target.value})}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-8">
                    <button onClick={onClose} className="py-4 font-bold text-slate-400 hover:text-slate-600">Cancel</button>
                    <button 
                        onClick={handleSave}
                        disabled={isSaving}
                        className={`${
                            formData.type === 'income' ? 'bg-emerald-600' : 'bg-indigo-600'
                        } text-white py-4 rounded-2xl font-bold shadow-xl transition-all active:scale-95 disabled:opacity-50`}
                    >
                        {isSaving ? "Saving..." : record.isNew ? "Confirm & Save" : "Update Record"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default EditModal;