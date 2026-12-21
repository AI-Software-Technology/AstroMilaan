import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AstrologerRoute } from '../../types';

export const AstrologerNotificationsView: React.FC = () => {
  const {
    astrologerNotifications,
    markAstrologerNotificationRead,
    markAllAstrologerNotificationsRead,
    navigateAstrologer
  } = useApp();

  const [filterType, setFilterType] = useState<'all' | 'unread'>('all');

  const filteredNotifs = astrologerNotifications.filter(n => {
    if (filterType === 'unread') return !n.read;
    return true;
  });

  const handleNotificationClick = (id: string, actionRoute?: AstrologerRoute) => {
    markAstrologerNotificationRead(id);
    if (actionRoute) {
      navigateAstrologer(actionRoute);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'request': return '📥';
      case 'consultation': return '📅';
      case 'rating': return '★';
      case 'payout': return '₹';
      default: return '✦';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-neutral-200">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
            Practitioner Notifications
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            Real-time updates regarding new consultation requests, upcoming appointment reminders, ratings, and payout settlements.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {astrologerNotifications.some(n => !n.read) && (
            <button
              onClick={markAllAstrologerNotificationsRead}
              className="px-3 py-1.5 rounded-lg border border-neutral-300 hover:bg-neutral-50 text-xs font-medium text-neutral-700 cursor-pointer"
            >
              ✓ Mark All as Read
            </button>
          )}

          <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg text-xs">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1 font-medium rounded-md transition-colors cursor-pointer ${
                filterType === 'all' ? 'bg-white text-neutral-900 shadow-2xs font-semibold' : 'text-neutral-600'
              }`}
            >
              All ({astrologerNotifications.length})
            </button>
            <button
              onClick={() => setFilterType('unread')}
              className={`px-3 py-1 font-medium rounded-md transition-colors cursor-pointer ${
                filterType === 'unread' ? 'bg-white text-neutral-900 shadow-2xs font-semibold' : 'text-neutral-600'
              }`}
            >
              Unread ({astrologerNotifications.filter(n => !n.read).length})
            </button>
          </div>
        </div>
      </div>

      {filteredNotifs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-neutral-200/90 p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-neutral-100 text-neutral-400 mx-auto flex items-center justify-center text-xl">
            🔔
          </div>
          <h2 className="font-serif text-xl font-medium text-neutral-900">
            No Notifications
          </h2>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            You're all caught up! New alerts about client bookings and session reminders will appear here.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs divide-y divide-neutral-100 overflow-hidden">
          {filteredNotifs.map(notif => (
            <div
              key={notif.id}
              onClick={() => handleNotificationClick(notif.id, notif.actionRoute)}
              className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors cursor-pointer text-xs ${
                notif.read ? 'bg-white hover:bg-neutral-50/70' : 'bg-[#FFF6DF]/40 hover:bg-[#FFF6DF]/60'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 border ${
                  notif.read
                    ? 'bg-neutral-100 text-neutral-600 border-neutral-200'
                    : 'bg-[#FFF6DF] text-[#85420E] border-[#FFC43D]'
                }`}>
                  {getNotificationIcon(notif.type)}
                </div>

                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className={`font-semibold text-xs truncate ${notif.read ? 'text-neutral-900' : 'text-neutral-950 font-bold'}`}>
                      {notif.title}
                    </h3>
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-[#E90058] shrink-0" />
                    )}
                  </div>
                  <p className="text-neutral-600 leading-relaxed font-sans">
                    {notif.message}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-neutral-400 pt-0.5">
                    <span>{notif.timestamp}</span>
                    {notif.actionRoute && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#85420E] font-medium hover:underline">
                          Open section →
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {!notif.read && (
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    markAstrologerNotificationRead(notif.id);
                  }}
                  className="text-[11px] text-neutral-400 hover:text-neutral-700 cursor-pointer p-1 shrink-0"
                  title="Mark as read"
                >
                  ✓
                </button>
              )}
            </div>
          ))}
        </div>
      )}

    </div>
  );
};
