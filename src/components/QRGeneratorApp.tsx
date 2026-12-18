import { AdSlot } from "../AdSlot";
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import DownloadIcon from '@mui/icons-material/Download';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import LanguageIcon from '@mui/icons-material/Language';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import SecurityIcon from '@mui/icons-material/Security';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { getDocumentPage, type DocumentPageContent, type DocumentPageKey } from '../content/documentPages';
import { MarkdownArticle } from './MarkdownArticle';
import { ModeToggle, type ModeValue } from './ui/ModeToggle';
import { TextInput } from './ui/TextInput';
import { PrimaryButton } from './ui/PrimaryButton';

type QRMode = ModeValue;
type AppRoute = 'generator' | DocumentPageKey;

const routePaths: Record<AppRoute, string> = {
  generator: '/',
  policy: '/policy/',
  faq: '/faq/',
};

function routeFromPath(pathname: string): AppRoute {
  const normalized = pathname.replace(/\/+$/u, '') + '/';
  if (normalized === routePaths.policy) return 'policy';
  if (normalized === routePaths.faq) return 'faq';
  return 'generator';
}

interface HeaderNavButtonProps {
  active: boolean;
  icon: ReactElement;
  label: string;
  href: string;
  onClick: (event: ReactMouseEvent) => void;
}

function HeaderNavButton({ active, icon, label, href, onClick }: HeaderNavButtonProps) {
  return (
    <Tooltip title={label}>
      <Button
        component="a"
        href={href}
        aria-label={label}
        aria-current={active ? 'page' : undefined}
        onClick={onClick}
        startIcon={icon}
        variant={active ? 'contained' : 'outlined'}
        sx={{
          minWidth: { xs: 42, md: 'auto' },
          width: { xs: 42, md: 'auto' },
          height: 42,
          px: { xs: 0, md: 1.75 },
          borderColor: active ? 'primary.main' : 'divider',
          color: active ? 'primary.contrastText' : 'text.primary',
          backgroundColor: active
            ? 'primary.main'
            : 'color-mix(in srgb, var(--mui-palette-background-paper) 92%, transparent)',
          '&:hover': {
            borderColor: 'primary.main',
            backgroundColor: active ? 'primary.dark' : 'grey.100',
          },
          '& .MuiButton-startIcon': {
            m: { xs: 0, md: '0 8px 0 -4px' },
          },
        }}
      >
        <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
          {label}
        </Box>
      </Button>
    </Tooltip>
  );
}

interface DocumentPageViewProps {
  page: DocumentPageContent;
  updatedLabel: string;
}

function DocumentPageView({ page, updatedLabel }: DocumentPageViewProps) {
  return (
    <Paper
      component="main"
      sx={{
        p: { xs: 2.25, sm: 3, md: 4 },
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 24px 70px color-mix(in srgb, var(--mui-palette-common-black) 12%, transparent)',
      }}
    >
      <Stack spacing={3}>
        <Stack spacing={1.25} alignItems="center" textAlign="center">
          <Typography component="h1" variant="h4" sx={{ fontSize: { xs: 27, sm: 36 } }}>
            {page.title}
          </Typography>
          <Typography sx={{ color: 'text.secondary', lineHeight: 1.7 }}>{page.description}</Typography>
          {page.updated ? (
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
              {updatedLabel}: {page.updated}
            </Typography>
          ) : null}
        </Stack>

        <Divider />
        <MarkdownArticle markdown={page.body} />
      </Stack>
    </Paper>
  );
}

export function QRGeneratorApp() {
  const { t, i18n } = useTranslation();
  const muiTheme = useTheme();
  const isMobile = useMediaQuery(muiTheme.breakpoints.down('sm'));
  const [route, setRoute] = useState<AppRoute>(() => routeFromPath(window.location.pathname));
  const [mode, setMode] = useState<QRMode>('wifi');
  const [ssid, setSsid] = useState('');
  const [password, setPassword] = useState('');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [urlError, setUrlError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const qrSize = isMobile ? 256 : 320;
  const activeLocale = i18n.resolvedLanguage === 'en' || i18n.language === 'en' ? 'en' : 'ja';
  const documentPageKey: DocumentPageKey | null = route === 'generator' ? null : route;
  const documentPage = documentPageKey ? getDocumentPage(activeLocale, documentPageKey) : null;

  useEffect(() => {
    const handlePopState = () => {
      setRoute(routeFromPath(window.location.pathname));
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.documentElement.lang = activeLocale;
    document.title = documentPage
      ? `${documentPage.title} | ${t('app.title')}`
      : `${t('app.title')} | ${t('app.subtitle')}`;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = new URL(routePaths[route], canonical.href).href;
    const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (canonical && ogUrl) ogUrl.content = canonical.href;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) description.content = documentPage?.description ?? t('app.subtitle');
  }, [activeLocale, documentPage, route, t]);

  useEffect(() => {
    if (mode === 'wifi' && ssid.trim()) {
      generateWiFiQR();
    } else if (mode === 'url' && url.trim()) {
      setUrlError('');
      generateURLQR();
    } else if (mode === 'text' && text.trim()) {
      generateTextQR();
    }
  }, [mode, ssid, password, url, text, qrSize]);

  const navigateTo = (nextRoute: AppRoute, event?: ReactMouseEvent) => {
    // The nav items are real <a href> so crawlers can follow them and each
    // route resolves to its own pre-rendered HTML. Intercept ordinary clicks
    // for client-side routing, but let modified clicks (new tab, etc.) pass.
    if (event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      event.preventDefault();
    }

    const nextPath = routePaths[nextRoute];
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // `qrcode` is ~50 kB, only needed once the user actually generates a code,
  // so it is dynamically imported to keep it out of the initial bundle.
  const renderQRCode = async (value: string) => {
    if (!canvasRef.current) return;

    try {
      const { default: QRCode } = await import('qrcode');
      await QRCode.toCanvas(canvasRef.current, value, {
        width: qrSize,
        margin: 2,
        color: {
          dark: '#172326',
          light: '#FFFFFF',
        },
      });
    } catch (err) {
      console.error('QR generation failed:', err);
    }
  };

  const generateWiFiQR = () => {
    const encryption = password ? 'WPA' : 'nopass';
    void renderQRCode(`WIFI:T:${encryption};S:${ssid};P:${password};H:false;;`);
  };

  const generateURLQR = () => {
    if (!url.trim()) return;

    let fullUrl = url.trim();
    if (!fullUrl.startsWith('http://') && !fullUrl.startsWith('https://')) {
      fullUrl = `https://${fullUrl}`;
    }

    try {
      new URL(fullUrl);
      setUrlError('');
    } catch {
      setUrlError(t('error.invalid_url'));
      return;
    }

    void renderQRCode(fullUrl);
  };

  const generateTextQR = () => {
    const value = text.trim();
    if (!value) return;

    void renderQRCode(value);
  };

  const downloadQR = () => {
    if (!canvasRef.current || !shouldShowQR) return;

    const dataUrl = canvasRef.current.toDataURL('image/png');
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().slice(0, 10);
    link.download = `qr-${mode}-${timestamp}.png`;
    link.href = dataUrl;
    link.click();
  };

  const toggleLanguage = () => {
    const nextLocale = activeLocale === 'ja' ? 'en' : 'ja';
    window.localStorage.setItem('qr-locale', nextLocale);
    i18n.changeLanguage(nextLocale);
  };

  const handleModeChange = (newMode: QRMode) => {
    setMode(newMode);
    setUrlError('');
  };

  const trimmedSsid = ssid.trim();
  const trimmedUrl = url.trim();
  const trimmedText = text.trim();
  const trimmedPassword = password.trim();
  const hasWifiInput = mode === 'wifi' && Boolean(trimmedSsid);
  const hasUrlInput = mode === 'url' && Boolean(trimmedUrl) && !urlError;
  const hasTextInput = mode === 'text' && Boolean(trimmedText);
  const shouldShowQR = hasWifiInput || hasUrlInput || hasTextInput;
  const canTogglePassword = Boolean(trimmedPassword);

  const passwordIcon = showPassword ? (
    <VisibilityOffIcon sx={{ fontSize: 18 }} />
  ) : (
    <VisibilityIcon sx={{ fontSize: 18 }} />
  );

  const generatorPanel = (
    <Paper
      component="main"
      sx={{
        p: { xs: 2, sm: 3 },
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 24px 70px color-mix(in srgb, var(--mui-palette-common-black) 12%, transparent)',
      }}
    >
      <Stack spacing={3}>
        <Stack
          spacing={2}
          alignItems="center"
          textAlign="center"
        >
          <Box sx={{ maxWidth: 640 }}>
            <Typography component="h1" variant="h4" sx={{ fontSize: { xs: 26, sm: 34 } }}>
              {t('app.heading')}
            </Typography>
          </Box>
        </Stack>

        <Divider />

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 352px' },
            gap: { xs: 3, md: 4 },
            alignItems: 'start',
          }}
        >
          <Stack spacing={2.5}>
            <ModeToggle
              defaultMode={mode}
              labels={{
                wifi: t('mode.wifi'),
                url: t('mode.url'),
                text: t('mode.text'),
              }}
              onChange={handleModeChange}
            />

            {mode === 'wifi' ? (
              <Stack spacing={2}>
                <TextInput
                  id="ssid-input"
                  label={t('label.ssid')}
                  placeholder={t('placeholder.ssid')}
                  required
                  value={ssid}
                  onChange={setSsid}
                />
                <TextInput
                  id="password-input"
                  label={t('label.password')}
                  placeholder={t('placeholder.password')}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={setPassword}
                  trailingIcon={canTogglePassword ? passwordIcon : undefined}
                  trailingIconLabel={
                    showPassword ? t('action.hide_password') : t('action.show_password')
                  }
                  onTrailingIconClick={
                    canTogglePassword ? () => setShowPassword((prev) => !prev) : undefined
                  }
                />
              </Stack>
            ) : mode === 'url' ? (
              <TextInput
                id="url-input"
                label={t('label.url')}
                placeholder={t('placeholder.url')}
                value={url}
                onChange={setUrl}
                error={urlError}
              />
            ) : (
              <TextInput
                id="text-input"
                label={t('label.text')}
                placeholder={t('placeholder.text')}
                value={text}
                onChange={setText}
                multiline
                minRows={4}
                maxRows={8}
              />
            )}

            <PrimaryButton onClick={downloadQR} disabled={!shouldShowQR}>
              <Stack direction="row" spacing={1} alignItems="center" justifyContent="center">
                <DownloadIcon sx={{ fontSize: 20 }} />
                <span>{t('action.download')}</span>
              </Stack>
            </PrimaryButton>
          </Stack>

          <Box
            sx={{
              border: '1px solid',
              borderColor: 'divider',
              backgroundColor: '#fff',
              mx: 'auto',
              width: '100%',
              maxWidth: 352,
              gridTemplateColumns: 'minmax(0, 1fr)',
              p: 2,
              display: 'grid',
              placeItems: 'center',
              boxShadow: 'inset 0 0 0 8px rgba(20, 108, 108, 0.04)',
            }}
          >
            <Box
              sx={{
                width: qrSize,
                aspectRatio: '1',
                maxWidth: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {shouldShowQR ? (
                <Box
                  component="canvas"
                  ref={canvasRef}
                  aria-label={t('qr.preview')}
                  sx={{ maxWidth: '100%', maxHeight: '100%' }}
                />
              ) : (
                <Stack
                  spacing={1}
                  sx={{
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    pointerEvents: 'none',
                    px: 3,
                  }}
                >
                  <Box
                    sx={{
                      width: 54,
                      height: 54,
                      borderRadius: 999,
                      display: 'grid',
                      placeItems: 'center',
                      color: 'primary.main',
                      backgroundColor: 'rgba(20, 108, 108, 0.10)',
                    }}
                  >
                    <QrCode2Icon />
                  </Box>
                  <Typography sx={{ fontSize: 13, color: '#172326', fontWeight: 800 }}>
                    {t('qr.preview')}
                  </Typography>
                </Stack>
              )}
            </Box>
          </Box>
        </Box>
      </Stack>
    </Paper>
  );

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background:
          'radial-gradient(circle at top left, color-mix(in srgb, var(--mui-palette-primary-main) 14%, transparent), transparent 34%), linear-gradient(180deg, var(--mui-palette-background-default) 0%, color-mix(in srgb, var(--mui-palette-background-default) 88%, var(--mui-palette-primary-main) 12%) 100%)',
      }}
    >
      <AppBar
        position="sticky"
        color="transparent"
        sx={{
          borderBottom: '1px solid',
          borderColor: 'divider',
          backgroundColor:
            'color-mix(in srgb, var(--mui-palette-background-paper) 88%, transparent)',
          backdropFilter: 'blur(18px)',
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: { xs: 64, sm: 72 }, gap: 1.5 }}>
            <ButtonBase
              component="a"
              href={routePaths.generator}
              onClick={(event: ReactMouseEvent) => navigateTo('generator', event)}
              aria-label={t('nav.generator')}
              sx={{ borderRadius: 2, flexGrow: 1, minWidth: 0, justifyContent: 'flex-start' }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                <Box
                  sx={{
                    width: { xs: 38, sm: 42 },
                    height: { xs: 38, sm: 42 },
                    borderRadius: 999,
                    display: 'grid',
                    placeItems: 'center',
                    color: 'primary.contrastText',
                    backgroundColor: 'primary.main',
                    boxShadow:
                      '0 12px 28px color-mix(in srgb, var(--mui-palette-primary-main) 28%, transparent)',
                    flexShrink: 0,
                  }}
                >
                  <QrCode2Icon />
                </Box>
                <Box sx={{ minWidth: 0, textAlign: 'left' }}>
                  <Typography
                    component="div"
                    sx={{
                      fontWeight: 900,
                      lineHeight: 1.1,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {t('app.title')}
                  </Typography>
                </Box>
              </Stack>
            </ButtonBase>

            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
              <HeaderNavButton
                active={route === 'generator'}
                icon={<HomeRoundedIcon />}
                label={t('nav.generator')}
                href={routePaths.generator}
                onClick={(event) => navigateTo('generator', event)}
              />
              <HeaderNavButton
                active={route === 'policy'}
                icon={<SecurityIcon />}
                label={t('nav.policy')}
                href={routePaths.policy}
                onClick={(event) => navigateTo('policy', event)}
              />
              <HeaderNavButton
                active={route === 'faq'}
                icon={<HelpOutlineIcon />}
                label={t('nav.faq')}
                href={routePaths.faq}
                onClick={(event) => navigateTo('faq', event)}
              />
              <Tooltip title={t('action.toggle_language')}>
                <IconButton
                  onClick={toggleLanguage}
                  aria-label={t('action.toggle_language')}
                  sx={{
                    width: 42,
                    height: 42,
                    border: '1px solid',
                    borderColor: 'divider',
                    backgroundColor:
                      'color-mix(in srgb, var(--mui-palette-background-paper) 92%, transparent)',
                    color: 'text.primary',
                    '&:hover': { borderColor: 'primary.main', backgroundColor: 'grey.100' },
                  }}
                >
                  <Stack spacing={0} alignItems="center" sx={{ lineHeight: 1 }}>
                    <LanguageIcon sx={{ fontSize: 17 }} />
                    <Box component="span" sx={{ fontSize: 10, fontWeight: 900 }}>
                      {activeLocale === 'ja' ? 'EN' : 'JA'}
                    </Box>
                  </Stack>
                </IconButton>
              </Tooltip>
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: { xs: 2.5, md: 4 } }}>
        <Box sx={{ width: '100%', maxWidth: 960, mx: 'auto' }}>
          {documentPage && documentPageKey ? (
            <DocumentPageView
              page={documentPage}
              updatedLabel={t('page.updated')}
            />
          ) : (
            <>
              {generatorPanel}
              <AdSlot />
            </>
          )}
        </Box>
      </Container>
    </Box>
  );
}
