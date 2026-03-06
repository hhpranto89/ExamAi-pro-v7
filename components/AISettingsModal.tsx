
import React, { useState, useEffect } from 'react';
import { 
  LucideSettings, LucideKey, LucideServer, LucideBot, LucideCheck, 
  LucideLoader2, LucideX, LucideExternalLink, LucideSave, LucideTriangleAlert,
  LucideSparkles, LucideGlobe, LucideDownload, LucideTrash2, LucideFolder, LucidePlay, LucideStopCircle
} from 'lucide-react';
import { AIConfig, AIProvider } from '../types';
import { validateConnection } from '../utils/aiService';
import { localAiManager, AVAILABLE_LOCAL_MODELS } from '../utils/LocalAiManager';

interface AISettingsModalProps {
  currentConfig: AIConfig | null;
  onSave: (config: AIConfig) => void;
  onClose: () => void;
  onRemove: () => void;
}

const PROVIDER_PRESETS = [
  { id: 'gemini', name: 'Google Gemini', type: 'gemini', url: '', model: 'gemini-3-flash-preview', desc: 'Best for reasoning & Bengali support' },
  { id: 'openai', name: 'OpenAI (ChatGPT)', type: 'openai', url: 'https://api.openai.com/v1', model: 'gpt-4o', desc: 'Standard for high quality' },
  { id: 'offline', name: 'Offline AI (Localhost)', type: 'custom', url: 'http://localhost:11434/v1', model: 'Llama-3.2-1B-Instruct-q4f16_1-MLC', desc: 'Run open-source models directly in browser via WebGPU' },
  { id: 'ollama', name: 'Ollama (Local)', type: 'custom', url: 'http://localhost:11434/v1', model: 'llama3', desc: 'Run open-source models locally' },
  { id: 'deepseek', name: 'DeepSeek', type: 'custom', url: 'https://api.deepseek.com', model: 'deepseek-chat', desc: 'High performance open model' },
  { id: 'groq', name: 'Groq', type: 'custom', url: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b', desc: 'Extremely fast inference' },
  { id: 'openrouter', name: 'OpenRouter', type: 'custom', url: 'https://openrouter.ai/api/v1', model: 'tngtech/deepseek-r1t2-chimera:free', desc: 'Aggregator for many models' },
  { id: 'custom', name: 'Custom / Other', type: 'custom', url: '', model: '', desc: 'Any OpenAI-compatible API' },
];

export const AISettingsModal: React.FC<AISettingsModalProps> = ({ currentConfig, onSave, onClose, onRemove }) => {
  // Determine initial selected preset based on config
  const getInitialPresetId = () => {
    if (!currentConfig) return 'gemini';
    if (currentConfig.provider === 'gemini') return 'gemini';
    if (currentConfig.provider === 'openai') return 'openai';
    
    // Check known URLs for custom providers
    if (currentConfig.baseUrl?.includes('localhost:11434')) {
        if (AVAILABLE_LOCAL_MODELS.some(m => m.id === currentConfig.model)) {
            return 'offline';
        }
        return 'ollama';
    }
    if (currentConfig.baseUrl?.includes('deepseek')) return 'deepseek';
    if (currentConfig.baseUrl?.includes('groq')) return 'groq';
    if (currentConfig.baseUrl?.includes('openrouter')) return 'openrouter';
    
    return 'custom';
  };

  const [selectedPresetId, setSelectedPresetId] = useState(getInitialPresetId());
  
  const [provider, setProvider] = useState<AIProvider>(currentConfig?.provider || 'gemini');
  const [apiKey, setApiKey] = useState(currentConfig?.apiKey || '');
  const [baseUrl, setBaseUrl] = useState(currentConfig?.baseUrl || '');
  const [model, setModel] = useState(currentConfig?.model || 'gemini-3-flash-preview');
  
  const [isValidating, setIsValidating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Offline AI State
  const [storagePath, setStoragePath] = useState<string>(() => {
    return localStorage.getItem('offline_storage_path') || 'Internal Storage / WebLLM Cache';
  });
  const [offlineModels, setOfflineModels] = useState(AVAILABLE_LOCAL_MODELS.map(m => ({
    id: m.id,
    name: m.name,
    size: m.size,
    params: m.parameters,
    status: localStorage.getItem(`model_downloaded_${m.id}`) === 'true' ? 'ready' : 'downloadable'
  })));
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});
  const [downloadStatus, setDownloadStatus] = useState<Record<string, string>>({});

  const handlePresetChange = (presetId: string) => {
    setSelectedPresetId(presetId);
    const preset = PROVIDER_PRESETS.find(p => p.id === presetId);
    if (preset) {
        setProvider(preset.type as AIProvider);
        if (preset.url) setBaseUrl(preset.url);
        if (preset.model) setModel(preset.model);
        // Clear API key if switching types significantly, unless it's just a preset change that might share keys
        if (presetId === 'ollama') setApiKey(''); // Ollama usually doesn't need a key
    }
  };

  const handleTestAndSave = async () => {
    setErrorMsg(null);
    
    // Allow empty key for local/custom providers (like Ollama)
    if (!apiKey && provider === 'gemini') {
        setErrorMsg("Google Gemini-এর জন্য API Key প্রয়োজন।");
        return;
    }
    if (!apiKey && provider === 'openai') {
        setErrorMsg("OpenAI-এর জন্য API Key প্রয়োজন।");
        return;
    }
    
    const config: AIConfig = { provider, apiKey, baseUrl, model };
    setIsValidating(true);
    
    const success = await validateConnection(config);
    setIsValidating(false);

    if (success) {
        onSave(config);
        onClose();
    } else {
        setErrorMsg("সংযোগ ব্যর্থ হয়েছে। সেটিংস বা মডেল নেম চেক করুন।");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xl rounded-2xl p-6 flex flex-col max-h-[90vh] overflow-y-auto">
        
        <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-extrabold text-gray-800 dark:text-white flex items-center gap-2">
                <LucideSettings className="text-indigo-600 dark:text-indigo-400" size={24}/>
                AI সেটআপ
            </h3>
            <button onClick={onClose} className="text-gray-400 hover:text-red-500 transition-colors">
                <LucideX size={24} />
            </button>
        </div>

        {/* Provider Preset Selection */}
        <div className="mb-5">
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Service Provider</label>
            <div className="relative">
                <select 
                    value={selectedPresetId}
                    onChange={(e) => handlePresetChange(e.target.value)}
                    className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-xl text-sm font-bold text-gray-800 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none appearance-none"
                >
                    {PROVIDER_PRESETS.map(preset => (
                        <option key={preset.id} value={preset.id}>{preset.name}</option>
                    ))}
                </select>
                <div className="absolute right-3 top-3.5 pointer-events-none text-gray-500">
                    <LucideGlobe size={16} />
                </div>
            </div>
            {/* Description */}
            <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-2 px-1">
                {PROVIDER_PRESETS.find(p => p.id === selectedPresetId)?.desc}
            </p>
        </div>

        {/* Config Fields */}
        {selectedPresetId !== 'offline' && (
            <div className="space-y-4 mb-6">
                {/* Base URL (Shown for Custom/OpenAI types except standard OpenAI which has fixed url usually, but we allow editing for custom) */}
                {provider !== 'gemini' && (
                    <div>
                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Base URL / API Endpoint</label>
                        <div className="relative">
                            <LucideServer className="absolute left-3 top-2.5 text-gray-400" size={16} />
                            <input 
                                type="text" 
                                value={baseUrl}
                                onChange={(e) => setBaseUrl(e.target.value)}
                                placeholder="https://api.openai.com/v1"
                                disabled={selectedPresetId === 'openai'} // Standard OpenAI URL usually doesn't change
                                className={`w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white ${selectedPresetId === 'openai' ? 'bg-gray-100 dark:bg-gray-800/50 text-gray-500' : ''}`}
                            />
                        </div>
                    </div>
                )}

                {/* API Key */}
                <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">
                        API Key 
                        {selectedPresetId === 'ollama' && <span className="text-gray-400 font-normal ml-1">(Optional for Local)</span>}
                    </label>
                    <div className="relative">
                        <LucideKey className="absolute left-3 top-2.5 text-gray-400" size={16} />
                        <input 
                            type="password" 
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            placeholder={provider === 'gemini' ? "AIza..." : "sk-..."}
                            className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                        />
                    </div>
                    {provider === 'gemini' && (
                        <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-600 dark:text-blue-400 flex items-center gap-1 mt-1 hover:underline">
                            Get Gemini Key <LucideExternalLink size={8} />
                        </a>
                    )}
                    {selectedPresetId === 'groq' && (
                        <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-600 dark:text-blue-400 flex items-center gap-1 mt-1 hover:underline">
                            Get Groq Key <LucideExternalLink size={8} />
                        </a>
                    )}
                </div>

                {/* Model Name */}
                <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Model Name</label>
                    <div className="relative">
                        <LucideBot className="absolute left-3 top-2.5 text-gray-400" size={16} />
                        <input 
                            type="text" 
                            value={model}
                            onChange={(e) => setModel(e.target.value)}
                            placeholder="gpt-4o, llama3, etc."
                            className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                        />
                    </div>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                        Examples: <span className="font-mono bg-gray-100 dark:bg-gray-800 px-1 rounded">gpt-4o</span>, <span className="font-mono bg-gray-100 dark:bg-gray-800 px-1 rounded">llama3</span>, <span className="font-mono bg-gray-100 dark:bg-gray-800 px-1 rounded">deepseek-chat</span>
                    </p>
                </div>
            </div>
        )}

        {/* Offline AI Model Manager */}
        {selectedPresetId === 'offline' && (
            <div className="mb-6 border-t border-gray-200 dark:border-gray-800 pt-4">
                <div className="flex justify-between items-center mb-3">
                    <h4 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <LucideBot size={18} className="text-emerald-500" />
                        Model Manager
                    </h4>
                </div>
                
                {/* Storage Picker */}
                <div className="mb-4 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                    <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Storage Location</label>
                    <div className="flex items-center gap-2">
                        <LucideFolder size={16} className="text-gray-400" />
                        <span className="text-xs text-gray-700 dark:text-gray-300 flex-1 truncate">{storagePath}</span>
                        <button 
                            onClick={async () => {
                                try {
                                    if ('showDirectoryPicker' in window) {
                                        const dirHandle = await (window as any).showDirectoryPicker();
                                        const newPath = `Local Directory: ${dirHandle.name}`;
                                        setStoragePath(newPath);
                                        localStorage.setItem('offline_storage_path', newPath);
                                        alert("Storage location updated! Note: Browsers securely manage the actual model files in IndexedDB for performance, but this sets your preferred logical path.");
                                    } else {
                                        alert("Your browser doesn't support directory selection. Models will be stored in the default browser cache.");
                                    }
                                } catch (err) {
                                    console.error(err);
                                }
                            }}
                            className="text-[10px] bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 px-2 py-1 rounded text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600"
                        >
                            Change
                        </button>
                    </div>
                </div>

                {/* Models List */}
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {offlineModels.map(m => (
                        <div key={m.id} className={`p-3 rounded-xl border ${model === m.id ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'} transition-colors`}>
                            <div className="flex justify-between items-start mb-1">
                                <span className="text-sm font-bold text-gray-800 dark:text-white">{m.name}</span>
                                {m.status === 'ready' && <span className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 px-2 py-0.5 rounded-full font-bold">Ready</span>}
                            </div>
                            <div className="text-[10px] text-gray-500 dark:text-gray-400 mb-2">
                                Size: {m.size} | Parameters: {m.params}
                            </div>
                            
                            <div className="flex items-center gap-2 mt-2">
                                {m.status === 'downloadable' && !downloadProgress[m.id] && (
                                    <button 
                                        onClick={async () => {
                                            setDownloadProgress(prev => ({...prev, [m.id]: 1}));
                                            try {
                                                await localAiManager.loadModel(m.id, (progress) => {
                                                    // progress.progress is between 0 and 1
                                                    setDownloadProgress(prev => ({...prev, [m.id]: Math.round(progress.progress * 100)}));
                                                    setDownloadStatus(prev => ({...prev, [m.id]: progress.text}));
                                                });
                                                localAiManager.markModelDownloaded(m.id);
                                                setOfflineModels(models => models.map(mod => mod.id === m.id ? {...mod, status: 'ready'} : mod));
                                            } catch (e: any) {
                                                console.error("Failed to download model:", e);
                                                alert(`Failed to download model: ${e.message || e}`);
                                            } finally {
                                                setDownloadProgress(prev => {
                                                    const newP = {...prev};
                                                    delete newP[m.id];
                                                    return newP;
                                                });
                                            }
                                        }}
                                        className="flex-1 flex items-center justify-center gap-1 text-xs bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 py-1.5 rounded-lg font-medium transition-colors"
                                    >
                                        <LucideDownload size={14} /> Download
                                    </button>
                                )}
                                
                                {downloadProgress[m.id] > 0 && (
                                    <div className="flex-1">
                                        <div className="flex justify-between text-[10px] text-gray-500 mb-1">
                                            <span className="truncate max-w-[150px]">{downloadStatus[m.id] || "Downloading..."}</span>
                                            <span>{Math.round(downloadProgress[m.id])}%</span>
                                        </div>
                                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                                            <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${downloadProgress[m.id]}%` }}></div>
                                        </div>
                                    </div>
                                )}

                                {m.status === 'ready' && (
                                    <>
                                        <button 
                                            onClick={() => setModel(m.id)}
                                            className={`flex-1 flex items-center justify-center gap-1 text-xs py-1.5 rounded-lg font-medium transition-colors ${model === m.id ? 'bg-emerald-600 text-white' : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300'}`}
                                        >
                                            <LucidePlay size={14} /> {model === m.id ? 'Selected' : 'Load'}
                                        </button>
                                        <button 
                                            onClick={() => {
                                                localStorage.removeItem(`model_downloaded_${m.id}`);
                                                setOfflineModels(models => models.map(mod => mod.id === m.id ? {...mod, status: 'downloadable'} : mod));
                                                if (model === m.id) setModel('');
                                            }}
                                            className="px-2 py-1.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                                            title="Delete Model"
                                        >
                                            <LucideTrash2 size={14} />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* Error Message */}
        {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-center gap-2 text-red-600 dark:text-red-400 text-xs font-bold">
                <LucideTriangleAlert size={16} />
                {errorMsg}
            </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 mt-auto">
             <button 
                onClick={handleTestAndSave}
                disabled={isValidating}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white py-2.5 rounded-xl font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-70 disabled:active:scale-100"
            >
                {isValidating ? <LucideLoader2 size={18} className="animate-spin" /> : <LucideSave size={18} />}
                {isValidating ? 'যাচাই করা হচ্ছে...' : 'সেভ করুন'}
            </button>
            {currentConfig && (
                <button 
                    onClick={onRemove}
                    className="px-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 border border-red-200 dark:border-red-900/30 rounded-xl font-bold text-sm"
                >
                    মুছে ফেলুন
                </button>
            )}
        </div>
      </div>
    </div>
  );
};