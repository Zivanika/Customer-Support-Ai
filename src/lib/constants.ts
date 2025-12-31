// E-commerce store configuration and knowledge base

export const STORE_CONFIG = {
  name: "TechStyle Co.",
  domain: "www.techstyle.com",
  email: "support@techstyle.com",
  phone: "+91 9876543210",
} as const;

export const STORE_KNOWLEDGE = {
  shipping: {
    domestic: {
      standard: "5-7 business days - FREE on orders over $50, otherwise $5.99",
      expedited: "2-3 business days - $12.99",
      overnight: "1 business day - $24.99",
    },
    international: {
      standard: "10-15 business days - Starting at $19.99",
      express: "5-7 business days - Starting at $39.99",
    },
    processingTime: "Orders are processed within 1-2 business days",
    cutoffTime: "Orders placed before 2 PM EST ship the same day",
    trackingInfo: "Tracking numbers are sent via email once the order ships",
    restrictions: "We currently ship to the US, Canada, UK, EU, and Australia",
  },
  returns: {
    window: "30 days from delivery date",
    condition: "Items must be unused, unworn, and in original packaging with tags attached",
    process: [
      "Log into your account and go to Order History",
      "Select the order and click 'Start Return'",
      "Print the prepaid return label",
      "Pack items securely and attach the label",
      "Drop off at any authorized carrier location",
    ],
    refundTime: "Refunds are processed within 5-7 business days after we receive the return",
    refundMethod: "Refunds are issued to the original payment method",
    exceptions: [
      "Final sale items (marked as such at checkout)",
      "Opened beauty or personal care products",
      "Customized or personalized items",
      "Gift cards",
    ],
    shippingCost: "Return shipping is FREE for US customers. International customers pay return shipping.",
  },
  exchanges: {
    available: true,
    process: "We offer free exchanges for size or color. Contact customer service or initiate through your account.",
    processing: "Exchanges are processed within 2-3 business days of receiving the original item",
  },
  contact: {
    email: "Available 24/7 - Response within 24 hours",
    phone: "Mon-Fri: 9 AM - 8 PM EST, Sat-Sun: 10 AM - 6 PM EST",
    chat: "Available during business hours",
  },
  products: {
    categories: [
      "Electronics & Gadgets",
      "Fashion & Accessories", 
      "Home & Living",
      "Sports & Outdoors",
      "Beauty & Personal Care",
    ],
    warranty: "Most electronics come with a 1-year manufacturer warranty",
    priceMatch: "We offer price matching within 14 days of purchase",
  },
  payments: {
    accepted: ["Visa", "Mastercard", "American Express", "Discover", "PayPal", "Apple Pay", "Google Pay"],
    security: "All payments are processed securely with SSL encryption",
    billing: "Your card is charged when the order ships",
  },
} as const;

export const MESSAGE_LIMITS = {
  minLength: 1,
  maxLength: 4000,
  warningLength: 3000,
} as const;

export const RATE_LIMITS = {
  messagesPerMinute: 10,
  messagesPerHour: 100,
} as const;

export const API_CONFIG = {
  openaiTimeout: 30000, // 30 seconds
  maxRetries: 2,
} as const;

