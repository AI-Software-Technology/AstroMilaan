import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { MatchCard } from './MatchCard';
import { ImageWithFallback } from '../common/ImageWithFallback';

type RequestTab = 'received' | 'sent' | 'accepted' | 'pending';

export const RequestsView: React.FC = () => {
  const { 
    profiles, 
    user, 
    setIsMembershipModalOpen, 
    acceptConnectionRequest, 
    declineConnectionRequest,
    withdrawConnectionRequest,
    openPartnerChat,
    startPartnerCall,
    showToast
  } = useApp();

  const [activeTab, setActiveTab] = useState<RequestTab>('received');

  const received = profiles.filter(p => p.connectionStatus === 'request_received');
  const sent = profiles.filter(p => p.connectionStatus === 'request_sent');
  const accepted = profiles.filter(p => p.connectionStatus === 'accepted');

  const remainingRequests = user.connectionMembership.requestAllowance - user.connectionMembership.requestsUsed;

  const handleWithdrawRequest = (profileName: string, id: string) => {
    withdrawConnectionRequest(id);
  };

  return (
    <div className="w-full bg-[#FAF9F8] py-8 lg:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
              Connection Management
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-neutral-900 mt-1">
              Requests & Connected Partners
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 max-w-xl mt-1 leading-relaxed">
              Mutual connection ensures respectful, verified interactions. Once accepted, private messaging and 2-minute trial calls are unlocked.
            </p>
          </div>

          {/* Request Allowance Card */}
          <div className="bg-white border border-rose-200 rounded-xl p-4 shadow-2xs flex items-center justify-between gap-6 shrink-0">
            <div>
              <span className="text-[10px] text-neutral-500 uppercase font-bold block">Free Allowance Remaining</span>
              <span className="font-mono text-xl font-bold text-[#BB0647]">
                {remainingRequests} / {user.connectionMembership.requestAllowance}
              </span>
            </div>
            <button
              onClick={() => setIsMembershipModalOpen(true)}
              className="px-3.5 py-2 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Get More Requests
            </button>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-2 border-b border-rose-200/60 pb-2 text-xs">
          <button
            onClick={() => setActiveTab('received')}
            className={`px-4 py-2 rounded-lg font-medium transition-all cursor-pointer ${
              activeTab === 'received' 
                ? 'bg-[#E90058] text-white font-semibold shadow-xs' 
                : 'text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            Requests Received ({received.length})
          </button>

          <button
            onClick={() => setActiveTab('sent')}
            className={`px-4 py-2 rounded-lg font-medium transition-all cursor-pointer ${
              activeTab === 'sent' 
                ? 'bg-[#E90058] text-white font-semibold shadow-xs' 
                : 'text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            Requests Sent ({sent.length})
          </button>

          <button
            onClick={() => setActiveTab('accepted')}
            className={`px-4 py-2 rounded-lg font-medium transition-all cursor-pointer ${
              activeTab === 'accepted' 
                ? 'bg-[#E90058] text-white font-semibold shadow-xs' 
                : 'text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            Connected Partners ({accepted.length})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'received' && (
          <div className="space-y-4">
            {received.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {received.map(profile => (
                  <div key={profile.id} className="bg-white rounded-xl border border-rose-200 p-5 space-y-4 shadow-xs">
                    <div className="flex items-center gap-4">
                      <ImageWithFallback src={profile.photoUrl} alt={`Portrait of ${profile.name}`} fallbackTitle={profile.name} className="w-16 h-16 rounded-xl object-cover border border-neutral-200 shrink-0" />
                      <div>
                        <h4 className="font-serif text-lg font-medium text-neutral-900">{profile.name}</h4>
                        <p className="text-xs text-neutral-500">{profile.age} yrs · {profile.location.split(',')[0]}</p>
                        <p className="text-xs text-neutral-700 font-medium mt-0.5">{profile.occupation}</p>
                      </div>
                    </div>

                    <p className="text-xs text-neutral-600 line-clamp-2 italic">“{profile.bio}”</p>

                    <div className="pt-2 border-t border-neutral-100 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => acceptConnectionRequest(profile.id)}
                        className="py-2 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold cursor-pointer text-center"
                      >
                        Accept Request
                      </button>
                      <button
                        onClick={() => declineConnectionRequest(profile.id)}
                        className="py-2 rounded-lg border border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-xs font-medium cursor-pointer text-center"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-neutral-200 p-12 text-center max-w-md mx-auto space-y-2">
                <h4 className="font-serif text-lg font-medium text-neutral-900">No Pending Requests Received</h4>
                <p className="text-xs text-neutral-500">When interested prospects request to connect, they will appear here for your review.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'sent' && (
          <div className="space-y-4">
            {sent.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sent.map(profile => (
                  <div key={profile.id} className="bg-white rounded-xl border border-neutral-200 p-5 space-y-4 shadow-xs">
                    <div className="flex items-center gap-4">
                      <ImageWithFallback src={profile.photoUrl} alt={`Portrait of ${profile.name}`} fallbackTitle={profile.name} className="w-16 h-16 rounded-xl object-cover border border-neutral-200 shrink-0" />
                      <div>
                        <h4 className="font-serif text-lg font-medium text-neutral-900">{profile.name}</h4>
                        <p className="text-xs text-neutral-500">{profile.age} yrs · {profile.location.split(',')[0]}</p>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-medium border border-amber-200 inline-block mt-1">
                          Awaiting Recipient Response
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
                      <span className="text-neutral-500">Sent via Demo Allowance</span>
                      <button
                        onClick={() => handleWithdrawRequest(profile.name, profile.id)}
                        className="text-neutral-500 hover:text-rose-600 font-medium cursor-pointer"
                      >
                        Withdraw Request
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-neutral-200 p-12 text-center max-w-md mx-auto space-y-2">
                <h4 className="font-serif text-lg font-medium text-neutral-900">No Outgoing Requests Pending</h4>
                <p className="text-xs text-neutral-500">Explore Discover Matches to send introductory connection requests.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'accepted' && (
          <div className="space-y-4">
            {accepted.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {accepted.map(profile => (
                  <div key={profile.id} className="bg-white rounded-xl border border-emerald-200 p-5 space-y-4 shadow-xs">
                    <div className="flex items-center gap-4">
                      <ImageWithFallback src={profile.photoUrl} alt={`Portrait of ${profile.name}`} fallbackTitle={profile.name} className="w-16 h-16 rounded-xl object-cover border border-neutral-200 shrink-0" />
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-serif text-lg font-medium text-neutral-900">{profile.name}</h4>
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        </div>
                        <p className="text-xs text-neutral-500">{profile.occupation} · {profile.location.split(',')[0]}</p>
                        <span className="text-[11px] text-emerald-700 font-semibold mt-0.5 block">
                          Connected Partner
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-neutral-100 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => openPartnerChat(profile)}
                        className="py-2 rounded-lg border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-800 transition-colors cursor-pointer text-center"
                      >
                        Private Chat
                      </button>
                      <button
                        onClick={() => startPartnerCall(profile, 'video')}
                        className="py-2 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer text-center"
                      >
                        Video Call (2m Trial)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-neutral-200 p-12 text-center max-w-md mx-auto space-y-2">
                <h4 className="font-serif text-lg font-medium text-neutral-900">No Accepted Connections Yet</h4>
                <p className="text-xs text-neutral-500">Mutual connections enable real-time messaging and free trial audio/video calls.</p>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};
