/**
 * Converts technical backend, Stripe, or network errors into clear,
 * everyday messages that any shopper can understand.
 */
export function getFriendlyErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const raw =
    typeof err === 'string'
      ? err
      : err?.response?.data?.message || err?.response?.data?.error || err?.message || '';

  const text = String(raw).trim();
  const lower = text.toLowerCase();

  if (!text) return fallback;

  // Network / server reachability issues
  if (
    lower.includes('network error') ||
    lower.includes('failed to fetch') ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('timeout')
  ) {
    return "We couldn't reach our servers. Please check your internet connection and try again.";
  }

  // Stripe technical / configuration errors (hide internal IDs like pi_...)
  if (
    lower.includes('no such payment_intent') ||
    lower.includes('no such payment') ||
    lower.includes('api key') ||
    lower.includes('publishable key') ||
    lower.includes('secret key') ||
    lower.includes('payment_intent') ||
    lower.includes('client_secret') ||
    lower.includes('stripe')
  ) {
    return "We couldn't process your payment right now. Please try again in a few moments or contact support.";
  }

  // Card validation errors (keep helpful card guidance)
  if (lower.includes('card number is incomplete')) return 'Please enter your complete card number.';
  if (lower.includes('expiration date is incomplete') || lower.includes('expiry')) {
    return 'Please enter a valid expiration date.';
  }
  if (lower.includes('security code is incomplete') || lower.includes('cvc')) {
    return 'Please enter the 3- or 4-digit security code on your card.';
  }
  if (lower.includes('postal code')) return 'Please check your card details and try again.';
  if (lower.includes('declined') || lower.includes('insufficient funds')) {
    return 'Your card was declined. Please check your details or try another payment method.';
  }

  // Generic HTTP / runtime / database / auth config errors
  if (
    lower.includes('request failed with status code 5') ||
    lower.includes('internal server error') ||
    lower.includes('secretorprivatekey') ||
    lower.includes('jwt') ||
    lower.includes('database') ||
    lower.includes('sql') ||
    lower.includes('syntax') ||
    lower.includes('cannot read properties') ||
    lower.includes('undefined')
  ) {
    return fallback;
  }

  if (lower.includes('request failed with status code 401') || lower.includes('unauthorized')) {
    return 'Your session has expired. Please sign in again.';
  }

  if (lower.includes('request failed with status code 403') || lower.includes('forbidden')) {
    return "You don't have permission to perform this action.";
  }

  if (lower.includes('request failed with status code 404')) {
    return "We couldn't find what you were looking for. Please refresh and try again.";
  }

  return text;
}
