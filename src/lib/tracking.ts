// Global tracking utilities for The VitaHub
// Supports Meta Pixel (fbq), Google Analytics (gtag), TikTok Pixel (ttq), and Snapchat Pixel (snaptr)

export interface TrackedProduct {
  id: string;
  title: string;
  price: number;
  image?: string;
  quantity?: number;
}

export interface TrackedOrder {
  id: string;
  orderNumber: string;
  total: number;
  shippingFee: number;
  items: Array<{
    productId: string;
    title: string;
    price: number;
    quantity: number;
  }>;
}

// Check if debug logs are enabled (mina password check, aligns with ConsoleManager.tsx)
const isDebugEnabled = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem('debug_pwd') === 'mina';
  } catch {
    return false;
  }
};

const logDebug = (platform: string, event: string, data?: any) => {
  if (isDebugEnabled()) {
    // We bypass console suppression using direct console.info / console.log if ConsoleManager overrides them,
    // but here we just write to native print or write if we want to show it.
    // Since ConsoleManager overrides console.log, let's write to console.log anyway, or use alert/store.
    // Actually, window.console.info is standard. Let's just print to console.
    (console as any)._log ? (console as any)._log(`[Tracking - ${platform}] ${event}`, data) : console.log(`[Tracking - ${platform}] ${event}`, data);
  }
};

const BACKEND_API = process.env.NEXT_PUBLIC_API_URL || 'https://the-vitahub.com';

// Helper to read cookie values by name
const getCookie = (name: string): string | null => {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  if (match && match[2]) return decodeURIComponent(match[2]);
  return null;
};

// Helper to get or construct _fbc cookie from URL query parameter
const getFbc = (): string | null => {
  if (typeof window === 'undefined') return null;
  let fbc = getCookie('_fbc');
  if (fbc) return fbc;
  try {
    const params = new URLSearchParams(window.location.search);
    const fbclid = params.get('fbclid');
    if (fbclid) {
      fbc = `fb.1.${Date.now()}.${fbclid}`;
    }
  } catch (e) {}
  return fbc || null;
};

// Safe Meta Pixel dispatcher with fallback queuing
export const safeFbq = (action: string, eventName: string, params?: any, options?: any) => {
  if (typeof window === 'undefined') return;
  const w = window as any;

  const dispatch = (act: string, ev: string, p?: any, opt?: any) => {
    if (typeof w.fbq === 'function') {
      if (opt !== undefined && opt !== null) {
        w.fbq(act, ev, p, opt);
      } else if (p !== undefined && p !== null) {
        w.fbq(act, ev, p);
      } else {
        w.fbq(act, ev);
      }
    }
  };

  if (typeof w.fbq === 'function') {
    // Recover older events even if the fallback polling period already expired.
    while (w._fbqQueue && w._fbqQueue.length > 0) {
      const item = w._fbqQueue.shift();
      if (item) dispatch(item[0], item[1], item[2], item[3]);
    }
    dispatch(action, eventName, params, options);
  } else {
    w._fbqQueue = w._fbqQueue || [];
    w._fbqQueue.push([action, eventName, params, options]);
    const interval = setInterval(() => {
      if (typeof w.fbq === 'function') {
        clearInterval(interval);
        while (w._fbqQueue && w._fbqQueue.length > 0) {
          const item = w._fbqQueue.shift();
          if (item) {
            dispatch(item[0], item[1], item[2], item[3]);
          }
        }
      }
    }, 200);
    setTimeout(() => clearInterval(interval), 6000);
  }
};

// Safe Google Analytics (gtag) dispatcher with fallback queuing before gtag.js initializes
const resolveGaId = (): string => {
  if (process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID) {
    return process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID;
  }
  if (typeof window !== 'undefined' && typeof (window as any).__vhGaId === 'string') {
    return (window as any).__vhGaId;
  }
  return '';
};

export const safeGtag = (command: string, targetOrEvent: string, params?: any) => {
  if (typeof window === 'undefined') return;
  const w = window as any;
  if (typeof w.gtag === 'function') {
    while (w.__vhGaQueue && w.__vhGaQueue.length > 0) {
      const item = w.__vhGaQueue.shift();
      if (item) w.gtag(item[0], item[1], item[2]);
    }
    w.gtag(command, targetOrEvent, params);
  } else if (resolveGaId()) {
    w.__vhGaQueue = w.__vhGaQueue || [];
    w.__vhGaQueue.push([command, targetOrEvent, params]);
  }
};

// Helper to generate unique eventId for non-Purchase events
const generateEventId = (): string => {
  return 'evt_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
};

const sendEventToBackend = async (eventName: string, metadata?: any, eventId?: string) => {
  if (typeof window === 'undefined') return;
  try {
    const url = window.location.href;
    const fbp = getCookie('_fbp') || null;
    const fbc = getFbc() || null;
    let token: string | null = null;
    try {
      token = sessionStorage.getItem('vitamins_hub_auth_token') || localStorage.getItem('vitamins_hub_auth_token');
    } catch {
      token = null;
    }
    const headers: any = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const body = JSON.stringify({
      eventName,
      url,
      metadata,
      eventId,
      fbp,
      fbc
    });
    // Keep analytics calls alive across navigation/tab close while respecting browser 64 KiB keepalive cap.
    const bodyBytes = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(body).length : body.length * 3;

    // Use /api/analytics-events to avoid privacy-list filters while the backend keeps /api/pixel-events active.
    await fetch(`${BACKEND_API}/api/analytics-events`, {
      method: 'POST',
      headers,
      body,
      keepalive: bodyBytes <= 60000
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') return;
    console.error('Error sending pixel event to backend:', err);
  }
};

export type PageViewOptions = boolean | {
  skipFbq?: boolean;
  skipGtag?: boolean;
  eventId?: string;
};

/**
 * Sends a PageView event to all configured pixels
 */
export const trackPageView = (url: string, optionsOrSkipFbq: PageViewOptions = false) => {
  if (typeof window === 'undefined') return;

  const opts = typeof optionsOrSkipFbq === 'boolean' ? { skipFbq: optionsOrSkipFbq } : (optionsOrSkipFbq || {});
  const skipFbq = Boolean(opts.skipFbq);
  const skipGtag = Boolean(opts.skipGtag);
  const eventId = opts.eventId || generateEventId();

  sendEventToBackend('PageView', { path: url }, eventId);

  // Meta (Facebook)
  if (!skipFbq) {
    safeFbq('track', 'PageView', {}, { eventID: eventId });
    logDebug('Meta', 'PageView', { url, eventId });
  }

  // Google Analytics
  const gaId = resolveGaId();
  if (!skipGtag && gaId) {
    safeGtag('event', 'page_view', { page_path: url });
    logDebug('Google', 'PageView', { url, gaId });
  }

  // TikTok
  if (typeof (window as any).ttq?.page === 'function') {
    (window as any).ttq.page();
    logDebug('TikTok', 'PageView', { url });
  }

  // Snapchat
  if (typeof (window as any).snaptr === 'function') {
    (window as any).snaptr('track', 'PAGE_VIEW');
    logDebug('Snapchat', 'PAGE_VIEW', { url });
  }
};

/**
 * Track ViewContent when a user visits a product detail page
 */
export const trackViewContent = (product: TrackedProduct) => {
  if (typeof window === 'undefined' || !product) return;

  const eventId = generateEventId();

  // Store internal analytics; Meta delivery happens through fbq below.
  sendEventToBackend('ViewContent', product, eventId);

  const value = Number(product.price) || 0;
  const currency = 'EGP';

  // Meta (Facebook)
  const productId = String(product.id);
  safeFbq('track', 'ViewContent', {
    content_name: product.title,
    content_ids: [productId],
    content_type: 'product',
    contents: [{
      id: productId,
      quantity: 1,
      item_price: value,
    }],
    value,
    currency,
  }, { eventID: eventId });
  logDebug('Meta', 'ViewContent', { id: productId, title: product.title, value, eventId });

  // Google Analytics
  safeGtag('event', 'view_item', {
    currency,
    value,
    items: [{
      item_id: product.id,
      item_name: product.title,
      price: value,
      quantity: 1
    }]
  });
  if (resolveGaId()) {
    logDebug('Google', 'view_item', { id: product.id, title: product.title, value });
  }

  // TikTok
  if (typeof (window as any).ttq?.track === 'function') {
    (window as any).ttq.track('ViewContent', {
      contents: [{
        content_id: product.id,
        content_name: product.title,
        content_type: 'product',
        price: value,
        quantity: 1
      }],
      value,
      currency,
    });
    logDebug('TikTok', 'ViewContent', { id: product.id, title: product.title, value });
  }

  // Snapchat
  if (typeof (window as any).snaptr === 'function') {
    (window as any).snaptr('track', 'VIEW_CONTENT', {
      price: value,
      currency,
      item_ids: [product.id]
    });
    logDebug('Snapchat', 'VIEW_CONTENT', { id: product.id, title: product.title, value });
  }
};

/**
 * Track Search when a user searches for products or terms
 */
export const trackSearch = (searchQuery: string) => {
  if (typeof window === 'undefined' || !searchQuery?.trim()) return;

  const query = searchQuery.trim();
  const eventId = generateEventId();

  // Store internal analytics; Meta delivery happens through fbq below.
  sendEventToBackend('Search', { search_string: query }, eventId);

  // Meta (Facebook)
  safeFbq('track', 'Search', {
    search_string: query,
  }, { eventID: eventId });
  logDebug('Meta', 'Search', { search_string: query, eventId });

  // Google Analytics
  safeGtag('event', 'search', {
    search_term: query
  });
  if (resolveGaId()) {
    logDebug('Google', 'search', { search_term: query });
  }

  // TikTok
  if (typeof (window as any).ttq?.track === 'function') {
    (window as any).ttq.track('Search', {
      query
    });
    logDebug('TikTok', 'Search', { query });
  }

  // Snapchat
  if (typeof (window as any).snaptr === 'function') {
    (window as any).snaptr('track', 'SEARCH', {
      search_string: query
    });
    logDebug('Snapchat', 'SEARCH', { query });
  }
};

/**
 * Track AddToCart when a product is added to cart
 */
export const trackAddToCart = (product: TrackedProduct) => {
  if (typeof window === 'undefined' || !product) return;

  const eventId = generateEventId();

  // Store internal analytics; Meta delivery happens through fbq below.
  sendEventToBackend('AddToCart', product, eventId);

  const value = Number(product.price) || 0;
  const quantity = Number(product.quantity) || 1;
  const totalValue = value * quantity;
  const currency = 'EGP';

  // Meta (Facebook)
  const productId = String(product.id);
  safeFbq('track', 'AddToCart', {
    content_name: product.title,
    content_ids: [productId],
    content_type: 'product',
    contents: [{
      id: productId,
      quantity,
      item_price: value,
    }],
    value: totalValue,
    currency,
  }, { eventID: eventId });
  logDebug('Meta', 'AddToCart', { id: productId, title: product.title, value: totalValue, quantity, eventId });

  // Google Analytics
  safeGtag('event', 'add_to_cart', {
    currency,
    value: totalValue,
    items: [{
      item_id: product.id,
      item_name: product.title,
      price: value,
      quantity
    }]
  });
  if (resolveGaId()) {
    logDebug('Google', 'add_to_cart', { id: product.id, title: product.title, value: totalValue, quantity });
  }

  // TikTok
  if (typeof (window as any).ttq?.track === 'function') {
    (window as any).ttq.track('AddToCart', {
      contents: [{
        content_id: product.id,
        content_name: product.title,
        content_type: 'product',
        price: value,
        quantity
      }],
      value: totalValue,
      currency,
    });
    logDebug('TikTok', 'AddToCart', { id: product.id, title: product.title, value: totalValue, quantity });
  }

  // Snapchat
  if (typeof (window as any).snaptr === 'function') {
    (window as any).snaptr('track', 'ADD_CART', {
      price: totalValue,
      currency,
      item_ids: [product.id]
    });
    logDebug('Snapchat', 'ADD_CART', { id: product.id, title: product.title, value: totalValue });
  }
};

/**
 * Track AddToWishlist when a product is added to wishlist
 */
export const trackAddToWishlist = (product: TrackedProduct) => {
  if (typeof window === 'undefined' || !product) return;

  const eventId = generateEventId();

  // Store internal analytics; Meta delivery happens through fbq below.
  sendEventToBackend('AddToWishlist', product, eventId);

  const value = Number(product.price) || 0;
  const currency = 'EGP';

  // Meta (Facebook)
  const productId = String(product.id);
  safeFbq('track', 'AddToWishlist', {
    content_name: product.title,
    content_ids: [productId],
    content_type: 'product',
    contents: [{
      id: productId,
      quantity: 1,
      item_price: value,
    }],
    value,
    currency,
  }, { eventID: eventId });
  logDebug('Meta', 'AddToWishlist', { id: productId, title: product.title, value, eventId });

  // Google Analytics
  safeGtag('event', 'add_to_wishlist', {
    currency,
    value,
    items: [{
      item_id: product.id,
      item_name: product.title,
      price: value,
      quantity: 1
    }]
  });
  if (resolveGaId()) {
    logDebug('Google', 'add_to_wishlist', { id: product.id, title: product.title, value });
  }

  // TikTok
  if (typeof (window as any).ttq?.track === 'function') {
    (window as any).ttq.track('AddToWishlist', {
      contents: [{
        content_id: product.id,
        content_name: product.title,
        content_type: 'product',
        price: value,
        quantity: 1
      }],
      value,
      currency,
    });
    logDebug('TikTok', 'AddToWishlist', { id: product.id, title: product.title, value });
  }

  // Snapchat
  if (typeof (window as any).snaptr === 'function') {
    (window as any).snaptr('track', 'ADD_TO_WISHLIST', {
      price: value,
      currency,
      item_ids: [product.id]
    });
    logDebug('Snapchat', 'ADD_TO_WISHLIST', { id: product.id, title: product.title, value });
  }
};

/**
 * Track InitiateCheckout when the user begins checking out
 */
export const trackInitiateCheckout = (cart: TrackedProduct[], total: number) => {
  if (typeof window === 'undefined' || !cart || cart.length === 0) return;

  const eventId = generateEventId();

  // Store internal analytics; Meta delivery happens through fbq below.
  sendEventToBackend('InitiateCheckout', { cart, total }, eventId);

  const value = Number(total) || 0;
  const currency = 'EGP';
  const itemIds = cart.map(i => String(i.id));

  // Meta (Facebook)
  const contents = cart.map(i => ({
    id: String(i.id),
    quantity: Number(i.quantity) || 1,
    item_price: Number(i.price) || 0,
  }));
  safeFbq('track', 'InitiateCheckout', {
    content_ids: itemIds,
    content_type: 'product',
    contents,
    value,
    currency,
    num_items: cart.reduce((acc, i) => acc + (Number(i.quantity) || 1), 0),
  }, { eventID: eventId });
  logDebug('Meta', 'InitiateCheckout', { itemIds, value, eventId });

  // Google Analytics
  safeGtag('event', 'begin_checkout', {
    currency,
    value,
    items: cart.map(i => ({
      item_id: i.id,
      item_name: i.title,
      price: Number(i.price) || 0,
      quantity: Number(i.quantity) || 1
    }))
  });
  if (resolveGaId()) {
    logDebug('Google', 'begin_checkout', { itemIds, value });
  }

  // TikTok
  if (typeof (window as any).ttq?.track === 'function') {
    (window as any).ttq.track('InitiateCheckout', {
      contents: cart.map(i => ({
        content_id: i.id,
        content_name: i.title,
        content_type: 'product',
        price: Number(i.price) || 0,
        quantity: Number(i.quantity) || 1
      })),
      value,
      currency,
    });
    logDebug('TikTok', 'InitiateCheckout', { itemIds, value });
  }

  // Snapchat
  if (typeof (window as any).snaptr === 'function') {
    (window as any).snaptr('track', 'START_CHECKOUT', {
      price: value,
      currency,
      item_ids: itemIds
    });
    logDebug('Snapchat', 'START_CHECKOUT', { itemIds, value });
  }
};

/**
 * Track Purchase when an order is successfully completed
 */
export const trackPurchase = (order: TrackedOrder) => {
  if (typeof window === 'undefined' || !order) return;

  // Use the saved order identifier as a stable event ID (also usable by a future CAPI integration).
  const eventId = order.orderNumber || order.id || ('ORD_' + Date.now());

  // Send to backend database for analytics
  sendEventToBackend('Purchase', order, eventId);

  const value = Number(order.total) || 0;
  const currency = 'EGP';
  const rawItems = Array.isArray(order.items) ? order.items : [];
  const itemIds = rawItems
    .map(i => String(i.productId || (i as any).id || ''))
    .filter(Boolean);

  // Meta (Facebook)
  const contents = rawItems.map(i => ({
    id: String(i.productId || (i as any).id || ''),
    quantity: Number(i.quantity) || 1,
    item_price: Number(i.price) || 0,
  }));
  safeFbq('track', 'Purchase', {
    content_ids: itemIds,
    content_type: 'product',
    contents,
    value,
    currency,
    num_items: rawItems.reduce((acc, i) => acc + (Number(i.quantity) || 1), 0),
    ...(order.orderNumber ? { order_id: order.orderNumber } : {}),
  }, { eventID: eventId });
  logDebug('Meta', 'Purchase', { transactionId: order.orderNumber, itemIds, value, eventId });

  // Google Analytics
  safeGtag('event', 'purchase', {
    transaction_id: order.orderNumber,
    value,
    currency,
    tax: 0,
    shipping: Number(order.shippingFee) || 0,
    items: rawItems.map(i => ({
      item_id: String(i.productId || (i as any).id || ''),
      item_name: i.title,
      price: Number(i.price) || 0,
      quantity: Number(i.quantity) || 1
    }))
  });
  if (resolveGaId()) {
    logDebug('Google', 'purchase', { transactionId: order.orderNumber, itemIds, value });
  }

  // TikTok
  if (typeof (window as any).ttq?.track === 'function') {
    (window as any).ttq.track('CompletePayment', {
      contents: rawItems.map(i => ({
        content_id: String(i.productId || (i as any).id || ''),
        content_name: i.title,
        content_type: 'product',
        price: Number(i.price) || 0,
        quantity: Number(i.quantity) || 1
      })),
      value,
      currency,
    });
    logDebug('TikTok', 'CompletePayment', { transactionId: order.orderNumber, itemIds, value });
  }

  // Snapchat
  if (typeof (window as any).snaptr === 'function') {
    (window as any).snaptr('track', 'PURCHASE', {
      price: value,
      currency,
      transaction_id: order.orderNumber,
      item_ids: itemIds
    });
    logDebug('Snapchat', 'PURCHASE', { transactionId: order.orderNumber, itemIds, value });
  }
};

