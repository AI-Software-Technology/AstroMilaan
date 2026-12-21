import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/mockData';
import { ImageWithFallback } from '../common/ImageWithFallback';

export const AstrologerLiveSessionsView: React.FC = () => {
  const {
    isLiveBroadcasting,
    startLiveBroadcast,
    endLiveBroadcast,
    liveSessions,
    currentAstrologer
  } = useApp();

  const [broadcastTopic, setBroadcastTopic] = useState('Planetary Transits & Practical Remedies for Career Growth');
  const [isStarting, setIsStarting] = useState(false);
  const [simulatedChat, setSimulatedChat] = useState<{ user: string; text: string; time: string }[]>([
    { user: 'Kunal Verma', text: 'Namaste Acharyaji! Favorable blessings from Delhi.', time: 'Just now' },
    { user: 'Megha Sen', text: 'Does Jupiter in 10th house reduce Saturn aspect stress?', time: '1m ago' },
    { user: 'Deepak Rao', text: 'Watching with family. Very insightful discussion.', time: '2m ago' }
  ]);
  const [commentInput, setCommentInput] = useState('');

  const handleStartBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTopic.trim()) return;

    setIsStarting(true);
    setTimeout(() => {
      setIsStarting(false);
      startLiveBroadcast(broadcastTopic.trim());
    }, 400);
  };

  const handleSendHostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    setSimulatedChat(prev => [
      ...prev,
      { user: `${currentAstrologer.name} (Host)`, text: commentInput.trim(), time: 'Just now' }
    ]);
    setCommentInput('');
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-neutral-200">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
            Live Stream Broadcast Studio
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            Host live interactive discourse sessions for followers and answer customer planetary questions in real time.
          </p>
        </div>

        <span className="text-[11px] px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 self-start sm:self-auto">
          ✦ Simulated Live Broadcast Studio (Demo Mode)
        </span>
      </div>

      {/* Main Broadcast Container */}
      {isLiveBroadcasting ? (
        <div className="bg-neutral-900 text-white rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
          
          {/* Live indicator header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-red-600 text-white text-xs font-bold uppercase tracking-wider animate-pulse flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-white" />
                Live On Air
              </span>
              <div>
                <h2 className="font-serif text-lg font-medium text-white">{broadcastTopic}</h2>
                <p className="text-xs text-neutral-400">Host: {currentAstrologer.name}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="text-xs text-neutral-400 block">Audience</span>
                <span className="font-mono text-emerald-400 font-bold text-sm">👁 248 Viewers</span>
              </div>
              <button
                onClick={endLiveBroadcast}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
              >
                End Live Broadcast
              </button>
            </div>
          </div>

          {/* Broadcast Studio Viewport */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Camera Viewport (Simulated feed) */}
            <div className="lg:col-span-2 relative aspect-video bg-neutral-950 rounded-xl overflow-hidden border border-neutral-800 flex items-center justify-center">
              <ImageWithFallback
                src={ASSETS.astroLiveSession}
                alt="Live Astrology Broadcast Studio Feed"
                fallbackTitle="Live Broadcast Feed"
                fallbackCategory="Astrology Studio"
                className="w-full h-full object-cover opacity-85"
              />
              <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-xs px-3 py-1 rounded-full text-[11px] font-mono text-emerald-300 border border-emerald-500/30">
                1080p HD · 60fps · Audio 320kbps
              </div>
              <div className="absolute bottom-4 left-4 right-4 bg-gradient-to-t from-black/90 to-transparent p-4 rounded-b-xl">
                <p className="text-xs font-semibold text-amber-200">
                  Practitioner Video Active: Microphone & Camera Active
                </p>
                <p className="text-[11px] text-neutral-300">
                  Addressing questions on Rahu/Ketu transits and Dasha timing.
                </p>
              </div>
            </div>

            {/* Audience Live Chat Feed */}
            <div className="bg-neutral-950 rounded-xl border border-neutral-800 flex flex-col h-[320px] lg:h-auto">
              <div className="p-3 border-b border-neutral-800 text-xs font-semibold text-neutral-300">
                Viewer Questions & Chat (Simulated)
              </div>
              
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
                {simulatedChat.map((msg, idx) => (
                  <div key={idx} className="bg-neutral-900/80 p-2 rounded-lg border border-neutral-800 space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-amber-300">{msg.user}</span>
                      <span className="text-neutral-500">{msg.time}</span>
                    </div>
                    <p className="text-neutral-200 leading-snug">{msg.text}</p>
                  </div>
                ))}
              </div>

              {/* Host comment input */}
              <form onSubmit={handleSendHostComment} className="p-2 border-t border-neutral-800 flex gap-2">
                <input
                  type="text"
                  value={commentInput}
                  onChange={e => setCommentInput(e.target.value)}
                  placeholder="Post answer into chat..."
                  className="flex-1 px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 text-xs text-white outline-hidden focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-[#FFC43D] text-[#29252A] font-semibold text-xs cursor-pointer"
                >
                  Post
                </button>
              </form>
            </div>

          </div>

        </div>
      ) : (
        /* Broadcast Setup Screen */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          <div className="lg:col-span-2 bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-6 space-y-6">
            <div className="space-y-1">
              <h2 className="font-serif text-xl font-medium text-neutral-900">
                Start a New Live Broadcast
              </h2>
              <p className="text-xs text-neutral-600">
                Broadcast directly to clients and users browsing the Astrology platform. Viewers can post real-time horary queries.
              </p>
            </div>

            <form onSubmit={handleStartBroadcast} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Session Topic / Theme *
                </label>
                <input
                  type="text"
                  value={broadcastTopic}
                  onChange={e => setBroadcastTopic(e.target.value)}
                  placeholder="e.g. Navigating Saturn Retrograde in Aquarius"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                  required
                />
              </div>

              <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-xs space-y-2 text-neutral-700">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Camera / Feed:</span>
                  <span className="font-medium text-neutral-900">Virtual Jyotish Studio (Active)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Target Audience:</span>
                  <span className="font-medium text-neutral-900">All Astrology Platform Customers</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Technology:</span>
                  <span className="font-medium text-neutral-900">Simulated Low-Latency WebRTC Stream</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isStarting}
                className="w-full py-3 rounded-xl bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-xs flex items-center justify-center gap-2"
              >
                {isStarting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-[#29252A] border-t-transparent rounded-full animate-spin" />
                    <span>Connecting Studio...</span>
                  </>
                ) : (
                  <span>Go Live Now (Start Broadcast) →</span>
                )}
              </button>
            </form>
          </div>

          {/* Upcoming Sessions Roster */}
          <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-5 space-y-4 text-xs">
            <h3 className="font-serif text-base font-medium text-neutral-900">
              Scheduled Live Broadcasts
            </h3>

            <div className="space-y-3">
              {liveSessions.map(sess => (
                <div key={sess.id} className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-neutral-900 text-xs truncate max-w-[160px]">
                      {sess.topic}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded capitalize ${
                      sess.status === 'live' ? 'bg-red-100 text-red-800' : 'bg-neutral-200 text-neutral-700'
                    }`}>
                      {sess.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    Host: {sess.astrologerName} · {sess.scheduledTime}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-neutral-400 italic">
              Notice: All streaming feeds, audience counts, and chat queries are simulated for platform evaluation.
            </p>
          </div>

        </div>
      )}

    </div>
  );
};
