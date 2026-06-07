// client/src/components/VoiceMic.jsx
// Floating voice mic button for admin panels.
// States: idle (grey) / listening (red pulse) / processing (spinner) / speaking (blue wave)
import { useState, useEffect, useLocation } from 'react';
import { useVoiceInterface } from '../hooks/useVoiceInterface';

export function VoiceMic() {
  const { isListening, isSpeaking, transcript, response, startListening, stopListening, processCommand } = useVoiceInterface();
  const [processing, setProcessing] = useState(false);
  const [showDialog, setShowDialog] = useState(false);

  // Get current page from URL
  const currentPage = window.location.pathname;

  useEffect(() => {
    if (transcript && !isListening && !processing) {
      setProcessing(true);
      processCommand(transcript, currentPage).finally(() => setProcessing(false));
    }
  }, [transcript, isListening]);

  const handleClick = () => {
    if (isSpeaking) return;
    if (isListening) {
      stopListening();
    } else {
      setShowDialog(true);
      startListening();
    }
  };

  const state = isSpeaking ? 'speaking' : processing ? 'processing' : isListening ? 'listening' : 'idle';

  const stateStyles = {
    idle:       'bg-gray-400 hover:bg-gray-500',
    listening:  'bg-red-500 animate-pulse',
    processing: 'bg-yellow-500',
    speaking:   'bg-blue-500',
  };

  const stateIcons = {
    idle:       '🎤',
    listening:  '🔴',
    processing: '⏳',
    speaking:   '🔊',
  };

  return (
    <>
      <button
        onClick={handleClick}
        className={`fixed bottom-24 right-4 z-50 w-14 h-14 rounded-full shadow-lg text-white text-xl flex items-center justify-center transition-all ${stateStyles[state]}`}
        title={state === 'idle' ? 'Tap to speak' : state}
      >
        {stateIcons[state]}
      </button>

      {showDialog && (
        <div className="fixed bottom-44 right-4 z-50 bg-white rounded-xl shadow-xl p-4 w-72 border border-gray-200">
          <div className="text-sm font-medium text-gray-700 mb-2">
            {isListening ? '🎤 Listening…' : processing ? '⏳ Processing…' : isSpeaking ? '🔊 Speaking…' : '✅ Done'}
          </div>
          {transcript && (
            <div className="text-xs text-gray-500 mb-1">You: {transcript}</div>
          )}
          {response && (
            <div className="text-sm text-gray-800">{response}</div>
          )}
          <button
            onClick={() => setShowDialog(false)}
            className="mt-2 text-xs text-gray-400 hover:text-gray-600"
          >
            Dismiss
          </button>
        </div>
      )}
    </>
  );
}
