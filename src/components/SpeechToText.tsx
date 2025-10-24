import React, { useCallback, useMemo, useRef, useState } from "react";

export type SpeechToTextProps = {
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
  downloadFileName?: string;
  className?: string;
  onResult?: (finalText: string, interimText: string) => void;
  onError?: (error: string) => void;
  onListeningChange?: (isListening: boolean) => void;
};

const defaultLang = "en-US";

function SpeechToText({
  lang = defaultLang,
  continuous = true,
  interimResults = true,
  downloadFileName = "Voice_as_text.txt",
  className,
  onResult,
  onError,
  onListeningChange,
}: SpeechToTextProps) {
  const [text, setText] = useState("");
  const [finalText, setFinalText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const SpeechRecognitionCtor = useMemo(() => {
    const w = window as unknown as Window;
    return w.SpeechRecognition || w.webkitSpeechRecognition;
  }, []);

  const emitListening = useCallback(
    (val: boolean) => {
      setIsListening(val);
      onListeningChange?.(val);
    },
    [onListeningChange]
  );

  const start = useCallback(() => {
    const Ctor = SpeechRecognitionCtor;
    if (!Ctor) {
      alert("Speech Recognition not supported in this browser. Please use Chrome.");
      return;
    }

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      let final = "";
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0].transcript;
        if (res.isFinal) final += transcript + " ";
        else interim += transcript;
      }
      setFinalText(final);
      setText(final + interim);
      onResult?.(final.trim(), interim.trim());
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error("Speech recognition error:", event.error);
      emitListening(false);
      onError?.(String(event.error));
    };

    recognition.onend = () => {
      emitListening(false);
    };

    recognition.start();
    recognitionRef.current = recognition;
    emitListening(true);
  }, [SpeechRecognitionCtor, lang, continuous, interimResults, onResult, onError, emitListening]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    emitListening(false);
  }, [emitListening]);

  const handleStart = useCallback(() => {
    setText("");
    setFinalText("");
    start();
  }, [start]);

  const saveTextToFile = useCallback(() => {
    const textToSave = (finalText.trim() || text.trim());
    if (!textToSave) {
      alert("No text to save!");
      return;
    }
    const blob = new Blob([textToSave], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = downloadFileName;
    a.click();
    URL.revokeObjectURL(a.href);
  }, [finalText, text, downloadFileName]);

  const clearText = useCallback(() => {
    setText("");
    setFinalText("");
  }, []);

  return (
    <div className={className ?? "container"}>
      <header className="App-header">
        <h1>🎙️ React Speech to Text</h1>
      </header>

      <main>
        <textarea
          className="text-area"
          value={text}
          readOnly
          placeholder="Speak something... it will appear here."
        />

        <div className="buttons">
          {!isListening ? (
            <button onClick={handleStart} className="button start">
              🎤 Start Listening
            </button>
          ) : (
            <button onClick={stop} className="button stop">
              🛑 Stop Listening
            </button>
          )}
          <button
            onClick={saveTextToFile}
            className="button save"
            disabled={!text.trim()}
          >
            💾 Save as Text
          </button>
          <button
            onClick={clearText}
            className="button clear"
            disabled={!text.trim()}
          >
            🗑️ Clear
          </button>
        </div>

        <div className="info">
          <p>
            Browser:{" "}
            {navigator.userAgent.includes("Chrome")
              ? "Chrome (Recommended)"
              : "Other (Support may vary)"}
          </p>
          <p>Tip: Speak clearly into your microphone.</p>
        </div>
      </main>
    </div>
  );
}

export default SpeechToText;
