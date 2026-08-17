import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { Card, Input, Alert } from "@/components/primitives";
import { Button } from "@/components/Button";
import { useConnectivityStore } from "@/store/connectivityStore";
import { useTranslation } from "@/i18n";
import { SOSButton } from "@/components/SOSButton";
import { useAuthStore } from "@/store/authStore";
import { 
  MessageSquare, Mic, MicOff, Volume2, VolumeX, Send, ArrowRight, User, Stethoscope, RefreshCw 
} from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Message {
  role: "user" | "assistant";
  content: string;
  suggestedAction?: "SOS" | "BOOK_GP" | "VIDEO_CONSULT" | "CONTINUE";
  specialization?: string;
  isEmergency?: boolean;
}

export default function JeevanSetuAssistantPage() {
  const isOnline = useConnectivityStore((s) => s.isOnline);
  const navigate = useNavigate();
  const t = useTranslation();
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hello! I am your JeevanSetu Health Assistant. I can help navigate your healthcare queries, explain common symptoms, and recommend medical specialties. How can I help you today?",
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);

  // Speech Recognition (Web Speech API)
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = t.common.offline.includes("ऑफलाइन") ? "hi-IN" : "en-US";

        rec.onresult = (event: any) => {
          const text = event.results[0][0].transcript;
          if (text) {
            setInputText(text);
          }
        };

        rec.onerror = (e: any) => {
          console.error("Speech recognition error", e);
          setVoiceError("Voice input is currently unavailable. Please type your message.");
          setIsListening(false);
        };

        rec.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = rec;
      }
    }
  }, [t]);

  // Scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Clean up speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // API Call Mutation
  const chatMutation = useMutation({
    mutationFn: async (payload: { message: string; history: Message[] }) => {
      const res = await api.post("/ai/chat", payload);
      return res.data.data;
    },
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          suggestedAction: data.suggestedAction,
          specialization: data.specialization,
          isEmergency: data.isEmergency,
        },
      ]);
    },
    onError: (err) => {
      console.error("Assistant chat error", err);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I am having trouble connecting to my knowledge base right now. Please check your internet connection.",
        },
      ]);
    },
  });

  const handleSend = () => {
    if (!inputText.trim()) return;
    if (chatMutation.isPending) return;

    const userMessage: Message = { role: "user", content: inputText.trim() };
    const updatedHistory = [...messages, userMessage];
    setMessages(updatedHistory);
    setInputText("");

    chatMutation.mutate({
      message: userMessage.content,
      history: updatedHistory.slice(1), // omit the initial welcome message
    });
  };

  const handleMicToggle = () => {
    setVoiceError("");
    if (!recognitionRef.current) {
      setVoiceError("Voice input is currently unavailable in this browser. Please type your message.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const speakMessage = (text: string, index: number) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (playingIndex === index) {
      window.speechSynthesis.cancel();
      setPlayingIndex(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.onend = () => setPlayingIndex(null);
    utterance.onerror = () => setPlayingIndex(null);

    setPlayingIndex(index);
    window.speechSynthesis.speak(utterance);
  };

  // Resolve direct Patient ID for SOS triggers
  const myPatientRecordQuery = useQuery({
    queryKey: ["my-patient-record-assistant", useAuthStore.getState().user?.id],
    queryFn: () => api.get("/patients").then((r) => r.data.data?.[0]),
  });

  return (
    <div className="mx-auto flex h-[calc(100vh-130px)] max-w-4xl flex-col pb-4">
      <div className="flex shrink-0 items-center justify-between border-b border-gray-100 pb-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            🤖 JeevanSetu Health Assistant
          </h1>
          <p className="text-xs text-gray-500">Triage guidance and doctor directory navigation assistance.</p>
        </div>
      </div>

      {voiceError && <Alert variant="warning">{voiceError}</Alert>}

      {/* Messages Window */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1 select-text">
        {messages.map((msg, index) => {
          const isUser = msg.role === "user";
          return (
            <div key={index} className={`flex gap-3 max-w-[85%] ${isUser ? "ml-auto flex-row-reverse" : "mr-auto"}`}>
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                isUser ? "bg-brand-50 border-brand-200" : "bg-gray-50 border-gray-200"
              }`}>
                {isUser ? <User className="h-4.5 w-4.5 text-brand-600" /> : <MessageSquare className="h-4.5 w-4.5 text-gray-500" />}
              </div>

              <div className="space-y-3">
                <div className={`rounded-2xl p-4 shadow-sm border text-sm leading-relaxed ${
                  isUser 
                    ? "bg-brand-600 text-white border-brand-700 rounded-tr-none" 
                    : "bg-white text-gray-800 border-gray-150 rounded-tl-none"
                }`}>
                  <p className="whitespace-pre-line">{msg.content}</p>

                  {/* Read Aloud control for assistant responses */}
                  {!isUser && (
                    <button 
                      onClick={() => speakMessage(msg.content, index)}
                      className="mt-2.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 hover:text-brand-600 transition-colors"
                    >
                      {playingIndex === index ? (
                        <>
                          <VolumeX className="h-3 w-3" /> Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3 w-3" /> Read Aloud
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Suggested Action Cards */}
                {!isUser && msg.suggestedAction === "BOOK_GP" && (
                  <Card className="p-3 border-l-4 border-brand-500 shadow-sm flex items-center justify-between gap-4">
                    <div className="text-xs">
                      <p className="font-bold text-gray-800">Recommend Specialization</p>
                      <p className="text-gray-500 mt-0.5">{msg.specialization || "General Physician"}</p>
                    </div>
                    <Button 
                      size="sm" 
                      className="flex items-center gap-1 font-bold text-xs"
                      onClick={() => navigate(`/patient/appointments/new?specialization=${encodeURIComponent(msg.specialization || "General Physician")}`)}
                    >
                      <span>Find Doctor</span>
                      <ArrowRight className="h-3 w-3" />
                    </Button>
                  </Card>
                )}

                {!isUser && msg.suggestedAction === "SOS" && (
                  <Card className="p-4 border-l-4 border-rose-600 bg-rose-50/20 shadow-sm space-y-3">
                    <p className="text-xs font-bold text-rose-700">🚨 EMERGENCY SYSTEM DETECTED</p>
                    <p className="text-xs text-gray-600 leading-normal">
                      The assistant detected potentially severe symptoms. If you or someone nearby requires immediate critical care, trigger the emergency alert.
                    </p>
                    {myPatientRecordQuery.data?._id ? (
                      <SOSButton patientId={myPatientRecordQuery.data._id} size="banner" />
                    ) : (
                      <Alert variant="error">Could not load Patient ID to launch SOS.</Alert>
                    )}
                  </Card>
                )}
              </div>
            </div>
          );
        })}

        {chatMutation.isPending && (
          <div className="flex gap-3 max-w-[85%]">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-50 border border-gray-200">
              <RefreshCw className="h-4 w-4 animate-spin text-gray-400" />
            </div>
            <div className="rounded-2xl p-4 bg-gray-50 border border-gray-150 rounded-tl-none">
              <div className="flex gap-1.5 items-center">
                <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="h-2 w-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input controls */}
      <div className="shrink-0 pt-2 border-t border-gray-100 bg-white">
        {!isOnline ? (
          <div className="rounded-2xl bg-rose-50/50 p-4 border border-rose-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-rose-700">🔴 Offline: Health Assistant requires active network connectivity.</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => navigate("/patient/appointments/new")}>
                Find Doctor Directory
              </Button>
              {myPatientRecordQuery.data?._id && (
                <SOSButton patientId={myPatientRecordQuery.data._id} size="banner" />
              )}
            </div>
          </div>
        ) : (
          <div className="flex gap-2 items-center">
            <button
              onClick={handleMicToggle}
              className={`tap-target flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all shadow-sm border ${
                isListening 
                  ? "bg-rose-50 text-rose-600 border-rose-300 animate-pulse" 
                  : "bg-gray-50 text-gray-500 border-gray-250 hover:bg-gray-100"
              }`}
              title="Voice Input"
            >
              {isListening ? <MicOff className="h-4.5 w-4.5" /> : <Mic className="h-4.5 w-4.5" />}
            </button>
            
            <input
              type="text"
              placeholder={isListening ? "Listening..." : "Type your query here..."}
              value={inputText}
              disabled={isListening}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSend();
              }}
              className="flex-1 rounded-xl border border-gray-250 p-2.5 text-sm focus:border-brand-500 focus:ring-brand-500 disabled:bg-gray-50"
            />

            <Button
              className="h-10 w-10 shrink-0 flex items-center justify-center rounded-xl p-0"
              disabled={!inputText.trim() || chatMutation.isPending}
              onClick={handleSend}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
