const clientToken = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;

export function PaymentTestModeBanner() {
  if (!clientToken?.startsWith('pk_test_')) return null;
  return (
    <div className="w-full bg-orange-100 border-b border-orange-300 px-4 py-2 text-center text-xs sm:text-sm text-orange-800">
      🧪 Test mode — koi real paisa nahi kategi. Test card: <span className="font-mono font-semibold">4242 4242 4242 4242</span> (koi bhi future date & 3-digit CVC)
    </div>
  );
}
