const slot = import.meta.env.VITE_ADSENSE_SLOT?.trim();

export function AdSlot() {
  if (!slot || !/^\d{10}$/.test(slot)) return null;
  return <template data-ad-slot={slot} />;
}
