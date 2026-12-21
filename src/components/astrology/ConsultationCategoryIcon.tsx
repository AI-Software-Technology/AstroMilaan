import React from 'react';

export type ConsultationCategoryId =
  | 'all'
  | 'vedic'
  | 'love'
  | 'career'
  | 'marriage'
  | 'health'
  | 'education'
  | 'tarot'
  | 'numerology'
  | 'vastu';

export interface CategoryThemeTokens {
  badgeBg: string;
  badgeBorder: string;
  hoverBorder: string;
}

export const CATEGORY_ICON_THEMES: Record<ConsultationCategoryId, CategoryThemeTokens> = {
  all: {
    badgeBg: 'bg-[#FFF5D6]',
    badgeBorder: 'border-[#F2CE6D]',
    hoverBorder: 'hover:border-[#D99A26]',
  },
  vedic: {
    badgeBg: 'bg-[#FFF1E6]',
    badgeBorder: 'border-[#FDBA74]',
    hoverBorder: 'hover:border-[#EA580C]',
  },
  love: {
    badgeBg: 'bg-[#FFF0F4]',
    badgeBorder: 'border-[#FDA4AF]',
    hoverBorder: 'hover:border-[#E11D48]',
  },
  career: {
    badgeBg: 'bg-[#EFF6FF]',
    badgeBorder: 'border-[#93C5FD]',
    hoverBorder: 'hover:border-[#1D4ED8]',
  },
  marriage: {
    badgeBg: 'bg-[#FDF2F6]',
    badgeBorder: 'border-[#F4A2B8]',
    hoverBorder: 'hover:border-[#9F1239]',
  },
  health: {
    badgeBg: 'bg-[#ECFDF5]',
    badgeBorder: 'border-[#86EFAC]',
    hoverBorder: 'hover:border-[#15803D]',
  },
  education: {
    badgeBg: 'bg-[#EEF2FF]',
    badgeBorder: 'border-[#A5B4FC]',
    hoverBorder: 'hover:border-[#4338CA]',
  },
  tarot: {
    badgeBg: 'bg-[#F5F3FF]',
    badgeBorder: 'border-[#C4B5FD]',
    hoverBorder: 'hover:border-[#7E22CE]',
  },
  numerology: {
    badgeBg: 'bg-[#F0FDFA]',
    badgeBorder: 'border-[#5EEAD4]',
    hoverBorder: 'hover:border-[#0F766E]',
  },
  vastu: {
    badgeBg: 'bg-[#F4F7EB]',
    badgeBorder: 'border-[#BEF264]',
    hoverBorder: 'hover:border-[#3F6212]',
  },
};

interface ConsultationCategoryIconProps {
  categoryId: ConsultationCategoryId;
  active?: boolean;
  className?: string;
}

export const ConsultationCategoryIcon: React.FC<ConsultationCategoryIconProps> = ({
  categoryId,
  active = false,
  className = 'w-5 h-5',
}) => {
  const goldPrimary = '#FFC43D';
  const goldSoft = '#FFE8A3';

  switch (categoryId) {
    case 'all': {
      const stroke = active ? goldPrimary : '#B4730A';
      const fill = active ? 'rgba(255, 196, 61, 0.28)' : 'rgba(255, 196, 61, 0.42)';
      const star = active ? goldSoft : '#D97706';
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="3.5" width="7" height="7" rx="2" fill={fill} stroke={stroke} strokeWidth="1.7" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="2" fill={fill} stroke={stroke} strokeWidth="1.7" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="2" fill={fill} stroke={stroke} strokeWidth="1.7" />
          <path
            d="M17 13.5L18.1 15.9L20.5 17L18.1 18.1L17 20.5L15.9 18.1L13.5 17L15.9 15.9L17 13.5Z"
            fill={star}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case 'vedic': {
      const stroke = active ? goldPrimary : '#C2410C';
      const accent = active ? goldSoft : '#F59E0B';
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.25" stroke={accent} strokeWidth="1.2" strokeDasharray="2 2.2" />
          <path
            d="M6.8 9.2C7.8 8 9.9 7.8 11 8.9C11.9 9.8 11.4 11.5 9.8 12.1C11.7 12.4 12.5 14 11.8 15.6C11 17.2 8.4 17.7 6.5 16.5C5.7 16 5.2 15.2 5 14.3"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11.6 12.6C12.8 11.7 14.3 11.5 15.6 12.2C17.2 13.1 17.7 15.4 16.4 16.7C15.4 17.7 13.7 17.5 13 16.4"
            stroke={stroke}
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M12.2 7.5C13.6 8.6 15.8 8.6 17.2 7.5"
            stroke={accent}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="14.7" cy="5.8" r="1.15" fill={stroke} />
        </svg>
      );
    }

    case 'love': {
      const primary = active ? goldPrimary : '#E11D48';
      const soft = active ? 'rgba(255, 196, 61, 0.25)' : 'rgba(251, 113, 133, 0.28)';
      const spark = active ? goldSoft : '#FB7185';
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M11.5 19.6L4.8 13.3C3 11.6 3 8.7 4.7 6.9C6.4 5.2 9.2 5.3 10.9 7L12 8.1L13.1 7C14.8 5.3 17.6 5.2 19.3 6.9C21 8.7 21 11.6 19.2 13.3L12.5 19.6C12.2 19.9 11.8 19.9 11.5 19.6Z"
            fill={soft}
            stroke={primary}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M8.4 9.5C7.8 9.8 7.4 10.4 7.4 11.1"
            stroke={spark}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M18.8 3.6L19.3 4.8L20.5 5.3L19.3 5.8L18.8 7L18.3 5.8L17.1 5.3L18.3 4.8L18.8 3.6Z"
            fill={spark}
          />
        </svg>
      );
    }

    case 'career': {
      const primary = active ? goldPrimary : '#1D4ED8';
      const secondary = active ? goldSoft : '#3B82F6';
      const fill = active ? 'rgba(255, 196, 61, 0.24)' : 'rgba(59, 130, 246, 0.22)';
      const star = active ? '#FFFDF7' : '#F59E0B';
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="14.5" width="3.5" height="5.5" rx="1" fill={fill} stroke={primary} strokeWidth="1.5" />
          <rect x="10.25" y="11" width="3.5" height="9" rx="1" fill={fill} stroke={primary} strokeWidth="1.5" />
          <rect x="16.5" y="7.5" width="3.5" height="12.5" rx="1" fill={fill} stroke={primary} strokeWidth="1.5" />
          <path
            d="M4.5 10.5L10.5 6.5L14.5 8L19.2 4"
            stroke={secondary}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16.2 4H19.4V7.2"
            stroke={star}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case 'marriage': {
      const ringA = active ? goldPrimary : '#9F1239';
      const ringB = active ? goldSoft : '#E11D48';
      const gemFill = active ? '#FFFDF7' : '#FDE68A';
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="9.2" cy="14.4" r="5" stroke={ringA} strokeWidth="1.75" />
          <circle cx="15" cy="14.4" r="5" stroke={ringB} strokeWidth="1.75" />
          <path
            d="M12 4.2L14.4 6.6L12 9.2L9.6 6.6L12 4.2Z"
            fill={gemFill}
            stroke={ringA}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path d="M12 2.2V3.2" stroke={ringB} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M8 4.4L8.8 5.1" stroke={ringB} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M16 4.4L15.2 5.1" stroke={ringB} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    }

    case 'health': {
      const primary = active ? goldPrimary : '#15803D';
      const pulse = active ? goldSoft : '#16A34A';
      const fill = active ? 'rgba(255, 196, 61, 0.2)' : 'rgba(34, 197, 94, 0.18)';
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 19.6L5.1 13.1C3.3 11.4 3.3 8.5 5 6.8C6.7 5.1 9.5 5.2 11.2 6.9L12 7.8L12.8 6.9C14.5 5.2 17.3 5.1 19 6.8C20.7 8.5 20.7 11.4 18.9 13.1L12 19.6Z"
            fill={fill}
            stroke={primary}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M6.8 12H9.3L10.7 9.6L12.7 14.3L14.2 12H17.2"
            stroke={pulse}
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    case 'education': {
      const primary = active ? goldPrimary : '#4338CA';
      const fill = active ? 'rgba(255, 196, 61, 0.24)' : 'rgba(99, 102, 241, 0.2)';
      const tassel = active ? goldSoft : '#D97706';
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 4.5L3 9L12 13.5L21 9L12 4.5Z"
            fill={fill}
            stroke={primary}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M6.5 11.2V15.8C6.5 17.2 9 18.8 12 18.8C15 18.8 17.5 17.2 17.5 15.8V11.2"
            stroke={primary}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M19.8 9.8V15.2" stroke={tassel} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="19.8" cy="16.4" r="1.2" fill={tassel} />
        </svg>
      );
    }

    case 'tarot': {
      const primary = active ? goldPrimary : '#7E22CE';
      const secondary = active ? goldSoft : '#A855F7';
      const fill = active ? 'rgba(255, 196, 61, 0.22)' : 'rgba(168, 85, 247, 0.18)';
      const star = active ? '#FFFDF7' : '#D97706';
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="4.5"
            y="5"
            width="9.2"
            height="14"
            rx="1.8"
            transform="rotate(-10 4.5 5)"
            stroke={secondary}
            strokeWidth="1.5"
          />
          <rect
            x="9.5"
            y="4.5"
            width="10"
            height="15"
            rx="2"
            fill={fill}
            stroke={primary}
            strokeWidth="1.7"
          />
          <path
            d="M14.5 8.2L15.3 10.2L17.3 11L15.3 11.8L14.5 13.8L13.7 11.8L11.7 11L13.7 10.2L14.5 8.2Z"
            fill={star}
          />
          <path
            d="M12.5 16.3H16.5"
            stroke={primary}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    }

    case 'numerology': {
      const primary = active ? goldPrimary : '#0F766E';
      const ring = active ? goldSoft : '#14B8A6';
      const fill = active ? 'rgba(255, 196, 61, 0.2)' : 'rgba(20, 184, 166, 0.16)';
      const dot = active ? '#FFFDF7' : '#D97706';
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.8" fill={fill} stroke={ring} strokeWidth="1.5" />
          <circle cx="12" cy="9.6" r="2.7" stroke={primary} strokeWidth="1.85" />
          <path
            d="M14.7 9.6C14.7 13.5 13 16.4 9.7 17.3"
            stroke={primary}
            strokeWidth="1.85"
            strokeLinecap="round"
          />
          <circle cx="6.2" cy="6.2" r="1.1" fill={dot} />
          <circle cx="18.2" cy="17.8" r="1.1" fill={dot} />
        </svg>
      );
    }

    case 'vastu': {
      const primary = active ? goldPrimary : '#3F6212';
      const accent = active ? goldSoft : '#65A30D';
      const fill = active ? 'rgba(255, 196, 61, 0.22)' : 'rgba(101, 163, 13, 0.18)';
      const compass = active ? '#FFFDF7' : '#D97706';
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M3.5 11L12 4.2L20.5 11"
            stroke={primary}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6 10.2V19.2C6 19.6 6.4 20 6.8 20H17.2C17.6 20 18 19.6 18 19.2V10.2"
            fill={fill}
            stroke={primary}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M12 11.2L13.3 14.1L16.2 15.2L13.3 16.3L12 19L10.7 16.3L7.8 15.2L10.7 14.1L12 11.2Z"
            fill={compass}
            stroke={accent}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        </svg>
      );
    }
  }
};
