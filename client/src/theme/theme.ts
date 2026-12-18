'use client';

import { alpha, createTheme } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface TypeBackground {
    sunken: string;
  }

  interface TypographyVariants {
    mono: React.CSSProperties;
    kicker: React.CSSProperties;
  }

  interface TypographyVariantsOptions {
    mono?: React.CSSProperties;
    kicker?: React.CSSProperties;
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    mono: true;
    kicker: true;
  }
}

const SANS = 'var(--font-geist), ui-sans-serif, system-ui, sans-serif';
const MONO = 'var(--font-geist-mono), ui-monospace, SFMono-Regular, monospace';

/**
 * Brand colors. Primary is the "signature" indigo used for actions the human takes;
 * warning (amber) is reserved for actions waiting on a human, success for executed ones.
 */
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#4338e0', light: '#6d64f0', dark: '#2f25b8', contrastText: '#ffffff' },
        secondary: { main: '#0f172a', contrastText: '#ffffff' },
        success: { main: '#13804b' },
        warning: { main: '#b65c00' },
        error: { main: '#c8312b' },
        info: { main: '#1d6fd1' },
        background: { default: '#f5f6f8', paper: '#ffffff', sunken: '#eef0f4' },
        text: { primary: '#0d1117', secondary: '#565f6e', disabled: '#9aa2af' },
        divider: '#e3e6eb',
      },
    },
    dark: {
      palette: {
        primary: { main: '#8f88ff', light: '#b0abff', dark: '#6b62f5', contrastText: '#0b0a1f' },
        secondary: { main: '#e7eaf0', contrastText: '#0b0d12' },
        success: { main: '#4cc38a' },
        warning: { main: '#f0a54a' },
        error: { main: '#ff7a70' },
        info: { main: '#6aa8ff' },
        background: { default: '#0b0d12', paper: '#12151c', sunken: '#0e1016' },
        text: { primary: '#eceef3', secondary: '#9aa3b2', disabled: '#5f6878' },
        divider: '#232834',
      },
    },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: SANS,
    h1: { fontWeight: 650, letterSpacing: '-0.035em', lineHeight: 1.05 },
    h2: { fontWeight: 650, letterSpacing: '-0.03em', lineHeight: 1.1 },
    h3: { fontWeight: 650, letterSpacing: '-0.025em', lineHeight: 1.15 },
    h4: { fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.2 },
    h5: { fontWeight: 600, letterSpacing: '-0.015em' },
    h6: { fontWeight: 600, letterSpacing: '-0.01em', fontSize: '1.05rem' },
    subtitle1: { fontWeight: 500 },
    subtitle2: { fontWeight: 600 },
    body1: { lineHeight: 1.6 },
    body2: { lineHeight: 1.55 },
    button: { fontWeight: 600, textTransform: 'none', letterSpacing: 0 },
    mono: { fontFamily: MONO, fontSize: '0.8125rem' },
    kicker: {
      fontFamily: MONO,
      fontSize: '0.6875rem',
      fontWeight: 500,
      letterSpacing: '0.12em',
      textTransform: 'uppercase',
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { WebkitFontSmoothing: 'antialiased', textRendering: 'optimizeLegibility' },
        '::selection': { backgroundColor: 'rgba(67, 56, 224, 0.18)' },
      },
    },
    MuiTypography: {
      defaultProps: { variantMapping: { mono: 'span', kicker: 'p' } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 999, paddingInline: 18 },
        sizeLarge: { paddingBlock: 11, fontSize: '0.95rem' },
        sizeSmall: { paddingInline: 12 },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: 10 } },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { root: { borderRadius: 14 } },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, borderRadius: 8 },
        sizeSmall: { height: 22, fontSize: '0.72rem' },
      },
    },
    MuiTextField: {
      defaultProps: { fullWidth: true },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.vars.palette.background.paper,
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 1.5 },
        }),
      },
    },
    MuiTooltip: {
      defaultProps: { arrow: true },
      styleOverrides: { tooltip: { fontSize: '0.75rem', fontWeight: 500 } },
    },
    MuiMenu: {
      styleOverrides: {
        paper: ({ theme }) => ({
          marginTop: 6,
          border: `1px solid ${theme.vars.palette.divider}`,
          boxShadow: `0 18px 50px -18px ${alpha('#000', 0.35)}`,
        }),
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: ({ theme }) => ({
          borderRadius: 16,
          border: `1px solid ${theme.vars.palette.divider}`,
          boxShadow: `0 24px 60px -20px ${alpha('#000', 0.4)}`,
        }),
      },
    },
    MuiListItemButton: {
      styleOverrides: { root: { borderRadius: 10 } },
    },
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({ borderColor: theme.vars.palette.divider }),
        head: ({ theme }) => ({
          fontFamily: MONO,
          fontSize: '0.6875rem',
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          color: theme.vars.palette.text.secondary,
          fontWeight: 500,
        }),
      },
    },
  },
});
