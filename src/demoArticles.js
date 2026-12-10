// Synthetic help-centre articles for a fictional shop, used only by
// POST /api/demo-search. Nothing here comes from KONECT or any customer.
const DEMO_ARTICLES = [
  {
    articleId: 'demo-001',
    title: 'How do I track my order?',
    category: 'Orders',
    slug: 'track-my-order',
    body: 'Sign in, open Orders and choose the order. Select Track to see its delivery status and the courier\'s tracking number. Tracking appears within 24 hours of dispatch.',
  },
  {
    articleId: 'demo-002',
    title: 'Refund policy',
    category: 'Billing',
    slug: 'refund-policy',
    body: 'Unused items can be returned within 14 days of delivery for a full refund. Refunds go back to the original payment method within 5 to 7 working days after the return is received.',
  },
  {
    articleId: 'demo-003',
    title: 'Returning an item',
    category: 'Orders',
    slug: 'returning-an-item',
    body: 'To return an item, open Orders, choose the order and select Return. Print the return label, pack the item in its original packaging and drop it at any partner pickup point.',
  },
  {
    articleId: 'demo-004',
    title: 'Delivery zones and times',
    category: 'Delivery',
    slug: 'delivery-zones',
    body: 'We deliver within the city in 1 to 2 working days and to other regions in 3 to 5 working days. Delivery is free on orders over the free-delivery threshold shown at checkout.',
  },
  {
    articleId: 'demo-005',
    title: 'Accepted payment methods',
    category: 'Billing',
    slug: 'payment-methods',
    body: 'You can pay by debit or credit card, bank transfer or pay on delivery. Card payments are processed by our payment provider; we never store full card numbers.',
  },
  {
    articleId: 'demo-006',
    title: 'Resetting your password',
    category: 'Account',
    slug: 'reset-password',
    body: 'On the sign-in page choose Forgot password and enter the email address on your account. Follow the link in the email within 30 minutes to set a new password.',
  },
  {
    articleId: 'demo-007',
    title: 'Opening hours and contacting support',
    category: 'Support',
    slug: 'contact-support',
    body: 'Support is available Monday to Saturday, 8am to 6pm. Use live chat on the website or open a support ticket from your account, and an agent will reply within one working day.',
  },
  {
    articleId: 'demo-008',
    title: 'Product warranty',
    category: 'Products',
    slug: 'product-warranty',
    body: 'Electronics carry a 12-month warranty against manufacturing faults. To make a claim, open a support ticket with your order number and a photo or short description of the fault.',
  },
];

module.exports = { DEMO_ARTICLES };
