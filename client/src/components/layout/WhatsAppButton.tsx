import { MessageCircle } from 'lucide-react';

/**
 * Fixed WhatsApp support button (CLAUDE.md §11). Renders ONLY when a real
 * number is configured via `VITE_WHATSAPP_NUMBER` — we never hardcode a
 * placeholder business number. The number should be in international format
 * without `+` or spaces (e.g. 923001234567) for the `wa.me` deep link.
 */
export function WhatsAppButton() {
  const number = import.meta.env.VITE_WHATSAPP_NUMBER?.replace(/[^\d]/g, '');
  if (!number) return null;

  return (
    <a
      href={`https://wa.me/${number}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
    >
      <MessageCircle className="h-7 w-7" />
    </a>
  );
}
