import React, {useState} from 'react';
import axios from 'axios'; // integrate backend

const UploadModal = ({ isOpen, onClose, onUploadSuccess }) => {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const apiEndpoint = 'http://localhost:8000';

    if (!isOpen) return null;

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0]; // files is in list
        if (selectedFile){
            setFile(selectedFile);
            setPreview(URL.createObjectURL(selectedFile));
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);

        setIsProcessing(true);

        try {
            const res = await axios.post(`${apiEndpoint}/upload`, formData);
            
            // CHECK: If the AI failed, the backend sends an 'error' key
            if (res.data.error) {
                alert("AI Error: " + res.data.error);
                return; // STOP here. Don't open the review modal.
            }

            onUploadSuccess(res.data); // Only call this if data is valid
            onClose();
            } catch (err) {
                alert("Server Error: " + err.message);
            } finally {
                setIsProcessing(false);
            }
        };
return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl animate-in fade-in zoom-in duration-300">
                <h2 className="text-2xl font-black tracking-tight mb-2 text-slate-900">Upload Receipt</h2>
                <p className="text-slate-500 text-sm mb-8 font-medium">AI will extract merchant and amount.</p>

                <div 
                    className="border-2 border-dashed border-slate-200 rounded-[2rem] h-64 flex flex-col items-center justify-center relative overflow-hidden bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                    onClick={() => document.getElementById('file-input').click()}
                >
                    {preview ? (
                        <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                        <div className="text-center">
                            <span className="text-4xl">📸</span>
                            <p className="text-slate-400 font-bold text-xs mt-4 tracking-widest uppercase">Click to select</p>
                        </div>
                    )}
                    <input id="file-input" type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                </div>

                <div className="grid grid-cols-2 gap-4 mt-8">
                    <button onClick={onClose} className="py-4 font-bold text-slate-400 hover:text-slate-600 transition-colors">Cancel</button>
                    <button 
                        onClick={handleUpload}
                        disabled={!file || isProcessing}
                        className="bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50"
                    >
                        {isProcessing ? "AI Thinking..." : "Analyze"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default UploadModal;