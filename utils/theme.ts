// Premium Theme - Carefully curated color palette
// Inspired by modern fintech and shopping apps like Cred, Zepto, Blinkit

export const theme = {
  colors: {
    // Primary - Warm Coral/Salmon for main actions (friendly, inviting)
    primary: '#FF6B6B',
    primaryLight: '#FF8E8E',
    primaryDark: '#E85555',

    // Secondary - Fresh Mint for success/totals (positive, money-related)
    secondary: '#2ED573',
    secondaryLight: '#7BED9F',
    secondaryDark: '#26AB5F',

    // Accent - Warm Gold for highlights
    accent: '#FFA502',
    accentLight: '#FFB933',

    // Background - Deep charcoal with subtle warmth
    background: '#1A1A2E',    // Deep navy-black
    surface: '#16213E',       // Rich navy for cards
    surfaceLight: '#0F3460',  // Lighter navy for inputs

    // Text hierarchy
    text: '#FFFFFF',
    textSecondary: '#E0E0E0',
    textMuted: '#8B8B9E',

    // Semantic colors
    danger: '#FF4757',
    dangerLight: '#FF6B7A',
    warning: '#FECA57',
    info: '#54A0FF',

    // Special surfaces
    cardGradientStart: '#16213E',
    cardGradientEnd: '#1A1A2E',
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },

  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 9999,
  },

  fonts: {
    regular: 'System',
    medium: 'System',
    bold: 'System',
  },

  shadows: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 2,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 4,
    },
    lg: {
      shadowColor: '#FF6B6B',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.25,
      shadowRadius: 12,
      elevation: 8,
    },
  },
};

export type Theme = typeof theme;
