import React, { useState, useRef, useEffect } from 'react';
import {
  Play, Code, Eye, Save, Download, History, Settings,
  Zap, Copy, RefreshCw, AlertCircle, CheckCircle,
  Loader2, Maximize2, Minimize2, Split
} from 'lucide-react';

const CodeGeneratorPlatform = () => {
  const [idea, setIdea] = useState('');
  const [modifyPrompt, setModifyPrompt] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isModifying, setIsModifying] = useState(false);
  const [viewMode, setViewMode] = useState('split');
  const [isPreviewMaximized, setIsPreviewMaximized] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [projectTitle, setProjectTitle] = useState('Untitled Project');
  const [status, setStatus] = useState('ready');
  const [apiUsage, setApiUsage] = useState(25);

  const iframeRef = useRef(null);

  // Automatically render preview in iframe
  useEffect(() => {
    if (iframeRef.current && generatedCode) {
      const doc = iframeRef.current.contentDocument || iframeRef.current.contentWindow.document;
      doc.open();
      doc.write(generatedCode);
      doc.close();
    }
  }, [generatedCode]);

  // Scroll preview into view when new code is generated
  useEffect(() => {
    if (generatedCode && iframeRef.current && viewMode === 'preview') {
      iframeRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [generatedCode, viewMode]);

  const handleGenerateCode = async () => {
    if (!idea.trim()) return;

    setIsGenerating(true);
    setStatus('generating');

    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/generate-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: idea })
      });

      const data = await response.json();
      if (!response.ok) {
        setStatus('error');
        alert(`Error: ${data.error}`);
        return;
      }

      setGeneratedCode(data.code || '// No code returned');
      setStatus('ready');
      setApiUsage(prev => prev + 10);
    } catch (err) {
      console.error('❌ Error:', err);
      alert('Network error while generating code.');
      setStatus('error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleModifyCode = async () => {
    if (!modifyPrompt.trim() || !generatedCode) return;

    setIsModifying(true);
    setStatus('modifying');

    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/modify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: generatedCode, instruction: modifyPrompt })
      });

      const data = await response.json();
      if (!response.ok) {
        setStatus('error');
        alert(`Error: ${data.error}`);
        return;
      }

      setGeneratedCode(data.modifiedCode || generatedCode);
      setModifyPrompt('');
      setStatus('ready');
      setApiUsage(prev => prev + 5);
    } catch (err) {
      console.error('❌ Error:', err);
      alert('Network error while modifying code.');
      setStatus('error');
    } finally {
      setIsModifying(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatedCode)
      .then(() => alert('✅ Code copied to clipboard!'))
      .catch(() => alert('❌ Failed to copy code.'));
  };

  const handleDownloadCode = () => {
    const blob = new Blob([generatedCode], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${projectTitle.replace(/\s+/g, '_') || 'code'}.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const StatusIndicator = ({ status }) => {
    const statusConfig = {
      ready: { icon: CheckCircle, color: 'text-green-500', text: 'Ready' },
      generating: { icon: Loader2, color: 'text-blue-500', text: 'Generating...' },
      modifying: { icon: RefreshCw, color: 'text-orange-500', text: 'Modifying...' },
      error: { icon: AlertCircle, color: 'text-red-500', text: 'Error Occurred' }
    };

    const config = statusConfig[status] || statusConfig['ready'];
    const Icon = config.icon;

    return (
      <div className="flex items-center gap-2">
        <Icon className={`w-4 h-4 ${config.color} ${['generating', 'modifying'].includes(status) ? 'animate-spin' : ''}`} />
        <span className={`text-sm ${config.color}`}>{config.text}</span>
      </div>
    );
  };

  const isMockMode = process.env.REACT_APP_USE_MOCK_OPENAI === 'true';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-800">CodeGen AI</h1>
              {isMockMode && (
                <span className="ml-2 px-2 py-1 text-xs bg-yellow-200 text-yellow-800 rounded">
                  Mock Mode
                </span>
              )}
            </div>
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              className="px-3 py-1 text-sm bg-gray-100 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="Project Title"
            />
          </div>
          <div className="flex items-center gap-3">
            <StatusIndicator status={status} />
            <div className="hidden md:flex items-center gap-2 text-sm text-gray-600">
              <span>API Usage:</span>
              <div className="w-20 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-green-400 to-blue-500" style={{ width: `${apiUsage}%` }} />
              </div>
              <span>{apiUsage}%</span>
            </div>
            <button onClick={() => setShowHistory(!showHistory)} className="p-2 hover:bg-gray-100 rounded-lg">
              <History className="w-5 h-5 text-gray-600" />
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-lg">
              <Settings className="w-5 h-5 text-gray-600" />
            </button>
            <button className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 flex items-center gap-2">
              <Save className="w-4 h-4" /> Save
            </button>
          </div>
        </div>
      </header>

      {/* Input Area */}
      <div className="bg-white border-b p-6">
        <div className="max-w-5xl mx-auto flex flex-col gap-4">
          <div className="flex flex-col md:flex-row gap-4">
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Describe your website idea..."
              className="flex-1 p-4 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
              rows={3}
            />
            <button
              onClick={handleGenerateCode}
              disabled={isGenerating || !idea.trim()}
              className="h-fit px-6 py-4 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg hover:from-purple-600 hover:to-blue-600 disabled:opacity-50 transition flex items-center gap-2"
            >
              {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
              {isGenerating ? 'Generating...' : 'Generate Code'}
            </button>
          </div>

          {generatedCode && (
            <div className="flex flex-col md:flex-row gap-4 border-t pt-4">
              <input
                type="text"
                value={modifyPrompt}
                onChange={(e) => setModifyPrompt(e.target.value)}
                placeholder="e.g., Change theme to dark mode, add navbar..."
                className="flex-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                onClick={handleModifyCode}
                disabled={isModifying || !modifyPrompt.trim()}
                className="h-fit px-4 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 transition flex items-center gap-2"
              >
                {isModifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                {isModifying ? 'Modifying...' : 'Modify'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Code View & Preview */}
      <div className="flex-1 flex">
        {showHistory && (
          <aside className="w-64 bg-white border-r p-4">
            <h3 className="text-sm font-semibold mb-3">History</h3>
            {[1, 2, 3].map((v) => (
              <div key={v} className="bg-gray-100 p-2 rounded mb-2 text-sm">
                Version {v}
              </div>
            ))}
          </aside>
        )}

        <div className="flex-1 flex flex-col">
          <div className="bg-white border-b p-3 flex justify-between">
            <div className="flex items-center gap-2">
              {['split', 'code', 'preview'].map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`p-2 rounded-lg transition ${viewMode === mode ? 'bg-purple-100 text-purple-600' : 'hover:bg-gray-100'}`}
                >
                  {mode === 'split' ? <Split className="w-4 h-4" /> :
                    mode === 'code' ? <Code className="w-4 h-4" /> :
                      <Eye className="w-4 h-4" />}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleCopyCode} className="p-2 hover:bg-gray-100 rounded"><Copy className="w-4 h-4" /></button>
              <button onClick={handleDownloadCode} className="p-2 hover:bg-gray-100 rounded"><Download className="w-4 h-4" /></button>
              <button onClick={() => setIsPreviewMaximized(!isPreviewMaximized)} className="p-2 hover:bg-gray-100 rounded">
                {isPreviewMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex-1 flex">
            {(viewMode === 'split' || viewMode === 'code') && (
              <div className={`${viewMode === 'split' ? 'w-1/2' : 'w-full'} bg-gray-900`}>
                <div className="text-sm text-white px-4 py-2 bg-gray-800">Generated Code</div>
                <pre className="p-4 text-sm text-gray-200 overflow-auto whitespace-pre-wrap">{generatedCode}</pre>
              </div>
            )}
            {(viewMode === 'split' || viewMode === 'preview') && (
              <div className={`${viewMode === 'split' ? 'w-1/2' : 'w-full'} border-l bg-white`}>
                <iframe ref={iframeRef} className="w-full h-full border-0 rounded" title="Live Preview" sandbox="allow-scripts allow-same-origin" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodeGeneratorPlatform;
