/**
 * E.V.E Code Panel - Python code execution sandbox
 */
import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Code, Play, Loader2, Terminal, Copy, Check, Trash2 } from 'lucide-react';
import { getModeColor } from './ModeSwitch';
import * as api from '../services/api';

export const CodePanel = ({ mode }) => {
  const [code, setCode] = useState('# Écrivez votre code Python ici\nprint("Bonjour depuis E.V.E!")');
  const [output, setOutput] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [examples, setExamples] = useState([]);
  const [showExamples, setShowExamples] = useState(false);
  
  const modeColor = getModeColor(mode);

  const executeCode = useCallback(async () => {
    if (!code.trim() || isExecuting) return;
    
    try {
      setIsExecuting(true);
      setOutput(null);
      
      const result = await api.executeCode(code, 'python', 10);
      
      setOutput({
        success: result.success,
        text: result.output || result.error,
        time: result.execution_time
      });
    } catch (err) {
      console.error('Execution error:', err);
      setOutput({
        success: false,
        text: 'Erreur de connexion au serveur',
        time: 0
      });
    } finally {
      setIsExecuting(false);
    }
  }, [code, isExecuting]);

  const loadExamples = useCallback(async () => {
    try {
      const data = await api.getCodeExamples();
      setExamples(data.examples);
      setShowExamples(true);
    } catch (err) {
      console.error('Failed to load examples:', err);
    }
  }, []);

  const copyOutput = useCallback(() => {
    if (output?.text) {
      navigator.clipboard.writeText(output.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [output]);

  const clearAll = useCallback(() => {
    setCode('');
    setOutput(null);
  }, []);

  const handleKeyDown = useCallback((e) => {
    // Ctrl+Enter to execute
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      executeCode();
    }
    // Tab to indent
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      setCode(code.substring(0, start) + '    ' + code.substring(end));
      setTimeout(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 4;
      }, 0);
    }
  }, [code, executeCode]);

  return (
    <div 
      className="h-full flex flex-col bg-black/50 backdrop-blur-xl border border-cyan-500/20 rounded-sm overflow-hidden"
      data-testid="code-panel"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-cyan-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Code size={14} style={{ color: modeColor }} />
          <span className="font-rajdhani text-sm font-semibold tracking-wider text-slate-300">
            SANDBOX PYTHON
          </span>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            onClick={loadExamples}
            className="font-mono text-[10px] text-slate-500 hover:text-cyan-400"
          >
            Exemples
          </motion.button>
          <motion.button
            onClick={clearAll}
            className="p-1.5 rounded-sm text-slate-500 hover:text-red-400"
            whileHover={{ scale: 1.05 }}
            data-testid="clear-code-btn"
          >
            <Trash2 size={12} />
          </motion.button>
        </div>
      </div>

      {/* Examples Dropdown */}
      {showExamples && examples.length > 0 && (
        <div className="px-2 py-2 border-b border-cyan-500/10 bg-slate-900/50">
          <div className="flex flex-wrap gap-1">
            {examples.map((ex, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setCode(ex.code);
                  setShowExamples(false);
                }}
                className="px-2 py-1 rounded-sm font-mono text-[10px] text-slate-400 
                  bg-slate-800/50 border border-slate-700/50 hover:border-cyan-500/30 
                  hover:text-cyan-400 transition-colors"
              >
                {ex.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Code Editor */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 relative">
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="# Écrivez votre code Python..."
            spellCheck="false"
            className="w-full h-full p-4 bg-transparent font-mono text-sm text-slate-200
              placeholder-slate-600 resize-none focus:outline-none"
            style={{ 
              tabSize: 4,
              caretColor: modeColor
            }}
            data-testid="code-input"
          />
          
          {/* Line numbers hint */}
          <div className="absolute bottom-2 right-2 font-mono text-[9px] text-slate-600">
            Ctrl+Enter pour exécuter
          </div>
        </div>

        {/* Execute Button */}
        <div className="px-4 py-2 border-t border-cyan-500/10">
          <motion.button
            onClick={executeCode}
            disabled={isExecuting || !code.trim()}
            className="w-full py-2 rounded-sm font-rajdhani font-semibold tracking-wider
              flex items-center justify-center gap-2
              disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              backgroundColor: `${modeColor}20`,
              borderColor: modeColor,
              borderWidth: '1px',
              color: modeColor
            }}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            data-testid="execute-code-btn"
          >
            {isExecuting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                EXÉCUTION...
              </>
            ) : (
              <>
                <Play size={14} />
                EXÉCUTER
              </>
            )}
          </motion.button>
        </div>
      </div>

      {/* Output */}
      {output && (
        <div className={`border-t ${output.success ? 'border-green-500/30' : 'border-red-500/30'}`}>
          <div className="px-4 py-2 flex items-center justify-between bg-slate-900/50">
            <div className="flex items-center gap-2">
              <Terminal size={12} className={output.success ? 'text-green-400' : 'text-red-400'} />
              <span className={`font-mono text-[10px] ${output.success ? 'text-green-400' : 'text-red-400'}`}>
                {output.success ? 'SUCCÈS' : 'ERREUR'}
              </span>
              {output.time > 0 && (
                <span className="font-mono text-[10px] text-slate-500">
                  ({output.time.toFixed(3)}s)
                </span>
              )}
            </div>
            <motion.button
              onClick={copyOutput}
              className="p-1 rounded text-slate-500 hover:text-slate-300"
              whileHover={{ scale: 1.1 }}
              data-testid="copy-output-btn"
            >
              {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
            </motion.button>
          </div>
          <pre className="px-4 py-3 font-mono text-xs text-slate-300 whitespace-pre-wrap max-h-32 overflow-y-auto bg-black/30">
            {output.text}
          </pre>
        </div>
      )}
    </div>
  );
};

export default CodePanel;
