// SYNTHETIC DEMONSTRATION CONTENT. Not official KONECT Worksuite
// documentation and not taken from any customer's knowledge base.
//
// Help-centre style articles about KONECT Worksuite, used only by the public
// POST /api/demo-search endpoint. They describe capabilities found in the
// product; where a detail (prices, timings, limits) is not documented, the
// article says so rather than giving a figure. `keywords` lists extra words
// people use for the topic, to help keyword matching.

const DEMO_CORPUS_NOTICE = 'Synthetic demonstration content, not official KONECT Worksuite documentation.';

const article = (n, category, slug, title, keywords, body) => ({
  articleId: `demo-${String(n).padStart(3, '0')}`, title, category, slug, keywords, body,
});

const DEMO_ARTICLES = [
  // CRM
  article(1, 'CRM', 'contacts-and-leads', 'What is the difference between a lead and a contact?',
    ['lead', 'contact', 'prospect', 'customer', 'convert', 'qualify', 'person', 'record'],
    'Every person in the CRM is a contact record with a type of either lead or contact. Use lead for someone you are still qualifying and contact for an established customer or relationship. Changing the type converts a lead into a contact without creating a duplicate record. Contacts also carry a status (new, active, inactive or closed) that you can filter and report on.'),
  article(2, 'CRM', 'import-export-contacts', 'How do I import or export contacts with a CSV file?',
    ['import', 'export', 'csv', 'spreadsheet', 'excel', 'list', 'upload', 'bulk', 'migrate', 'contact', 'customer', 'download'],
    'Open Contacts and use Import to upload a CSV file; save a spreadsheet from Excel or Google Sheets as CSV first. Standard columns map to contact fields, and custom fields can be imported using either the field label or its custom key as the column header. Rows with problems, such as an invalid option in a dropdown field, are reported individually while the valid rows are still imported. Export produces a CSV that includes custom fields. The available documentation does not specify a maximum file size.'),
  article(3, 'CRM', 'duplicate-contacts', 'How do I merge duplicate contacts?',
    ['duplicate', 'merge', 'combine', 'dedupe', 'same', 'contact', 'twice'],
    'Open one of the duplicate contacts and use Merge to combine it with the other record, so its history stays on a single contact. Contacts created from chats, WhatsApp, email and imports are matched to existing records by email address where one is available, which reduces duplicates.'),
  article(4, 'CRM', 'accounts-companies', 'How do I link contacts to a company account?',
    ['account', 'company', 'organisation', 'organization', 'business', 'link', 'b2b'],
    'Create an account for the company in the CRM, then link its contacts and deals to it. The account page brings together the people, deals and activity for that company, which is useful for business-to-business sales.'),
  article(5, 'CRM', 'deals-and-pipelines', 'How do deals and sales pipelines work?',
    ['deal', 'pipeline', 'stage', 'opportunity', 'sale', 'won', 'lost', 'kanban', 'forecast'],
    'A deal represents a sales opportunity and moves through the stages of a pipeline. You can create several pipelines with their own stages, for example one per product line. A deal is open until it is marked won or lost. Moving, winning or losing a deal can trigger workflow rules, and deal values feed pipeline reports.'),
  article(6, 'CRM', 'custom-fields', 'Can I add custom fields to contacts, deals and tickets?',
    ['custom', 'field', 'extra', 'property', 'attribute', 'dropdown', 'layout', 'form'],
    'Yes. Admins can define custom fields for CRM records and for Desk tickets, including text, long text, number, currency, date, dropdown, multi-select, checkbox, email, phone and URL fields. Page layouts control where fields appear on a record. Custom fields can be included in CSV imports and exports and in reports.'),
  article(7, 'CRM', 'activities-timeline', 'Where can I see the history of a customer?',
    ['history', 'timeline', 'activity', 'log', 'note', 'call', 'interaction', 'customer', 'record'],
    'Each contact, account, deal and ticket has an activity timeline. It records calls, notes, emails, meetings, tasks, chats, tickets, deal updates and campaign emails, along with activity added automatically by workflows, chat and the website assistant. Add a note or log a call from the record to keep the history complete.'),

  // Help Desk
  article(8, 'Help Desk', 'create-tickets', 'How are support tickets created?',
    ['ticket', 'create', 'new', 'support', 'request', 'case', 'issue', 'complaint', 'source'],
    'Tickets can be created manually by an agent or automatically from customer messages. Supported sources are email, the customer portal, live chat, WhatsApp, Instagram, Facebook, phone, manual entry and API. Each ticket gets a reference number, a priority (low, medium, high or urgent) and a status.'),
  article(9, 'Help Desk', 'ticket-statuses', 'What do the ticket statuses mean?',
    ['status', 'new', 'open', 'pending', 'resolved', 'closed', 'lifecycle', 'ticket', 'state'],
    'A ticket moves through five statuses: new when it arrives, open while an agent is working on it, pending while you are waiting on the customer or a third party, resolved when the issue is fixed, and closed when no further work is expected. Status changes can trigger workflow rules.'),
  article(10, 'Help Desk', 'ticket-assignment', 'How are tickets assigned to agents?',
    ['assign', 'assignment', 'agent', 'route', 'routing', 'distribute', 'queue', 'owner', 'balance', 'workload', 'auto'],
    'When a ticket is not assigned by hand, KONECT assigns it automatically to the active agent with Desk access who has the fewest open tickets. If the ticket belongs to a department, only that department\'s members are considered. Agents can also reassign tickets, and workflow rules or SLA escalation can reassign them.'),
  article(11, 'Help Desk', 'departments-queues', 'How do I set up departments and ticket queues?',
    ['department', 'queue', 'team', 'group', 'inbox', 'view', 'billing', 'technical'],
    'Departments group agents, for example Billing or Technical Support. A ticket can belong to a department, which limits automatic assignment to that department\'s members and lets agents work from a department queue. Imported and demo tickets are placed in the default department so they are never missing from queue views.'),
  article(12, 'Help Desk', 'sla-policies', 'How do SLA policies work?',
    ['sla', 'service', 'level', 'agreement', 'response', 'resolution', 'target', 'deadline', 'escalation', 'escalate', 'overdue', 'breach', 'urgent', 'ticket', 'priority', 'hour'],
    'An SLA policy sets a first-response target and a resolution target, in hours, for each priority: low, medium, high and urgent. A policy can count business hours only. Escalation rules act when a response or resolution target is missed: notify someone, reassign the ticket, or escalate it. A missed target also fires the "SLA breached" workflow trigger. The targets themselves are chosen by your team; the documentation does not prescribe values.'),
  article(13, 'Help Desk', 'knowledge-base-articles', 'How do I publish knowledge base articles?',
    ['knowledge', 'base', 'article', 'faq', 'help', 'centre', 'center', 'publish', 'draft', 'internal', 'public', 'portal'],
    'Knowledge base articles have a status of draft, published or archived, and a visibility of public or internal. Public published articles can be shown to customers in the help centre and portal; internal articles are for staff only. Articles are organised into categories. Separately, an article must be approved for AI before the AI assistant can use it in answers.'),
  article(14, 'Help Desk', 'customer-portal', 'How do customers follow their tickets in the portal?',
    ['portal', 'customer', 'self', 'service', 'sign', 'magic', 'link', 'follow', 'track', 'ticket'],
    'Customers can open the customer portal to submit tickets and follow the ones they have raised. They sign in with a one-time magic link sent to their email address instead of a password.'),
  article(15, 'Help Desk', 'csat-and-macros', 'Can I measure customer satisfaction and reuse replies?',
    ['csat', 'satisfaction', 'survey', 'rating', 'feedback', 'macro', 'template', 'reply', 'canned'],
    'Desk can collect customer satisfaction (CSAT) feedback on tickets, and a submitted rating can trigger workflow rules. Macros let agents apply saved replies and ticket actions in one step, which keeps answers consistent.'),

  // Omnichannel
  article(16, 'Omnichannel', 'whatsapp-connect', 'How do I connect WhatsApp?',
    ['whatsapp', 'connect', 'number', 'business', 'cloud', 'api', 'meta', 'signup', 'setup', 'routing'],
    'Each organisation connects its own WhatsApp Business number through the WhatsApp Cloud API using Meta\'s Embedded Signup. Incoming messages for a number can be routed to Desk as tickets, to the Social inbox, or first to a bot flow that hands over to a person when needed. Messaging costs are between your business and Meta; KONECT does not resell WhatsApp messages.'),
  article(17, 'Omnichannel', 'whatsapp-24-hour-window', 'Why can\'t I send a normal WhatsApp message to a customer?',
    ['whatsapp', '24', 'hour', 'window', 'template', 'approved', 'cannot', 'send', 'blocked', 'outside', 'message'],
    'WhatsApp only allows free-form messages within 24 hours of the customer\'s last message to your number. Outside that window you must send a message template approved by Meta. Templates are created and synced from KONECT and reviewed by Meta. KONECT also respects customer opt-outs and marketing opt-in before any send.'),
  article(18, 'Omnichannel', 'facebook-instagram-inbox', 'How do I manage Facebook and Instagram messages?',
    ['facebook', 'instagram', 'messenger', 'dm', 'dms', 'direct', 'message', 'reply', 'inbox', 'social', 'unified', 'page'],
    'Connect your Facebook Page and Instagram business account in Social. Their messages arrive in the unified Social inbox, and conversations can be turned into Desk tickets when they need support follow-up. Meta page connections cannot refresh themselves silently: if a connection expires or is revoked, KONECT flags it and you reconnect it.'),
  article(19, 'Omnichannel', 'tiktok-and-other-social', 'Which social networks can I publish to, and does TikTok have an inbox?',
    ['tiktok', 'linkedin', 'youtube', 'google', 'business', 'profile', 'publish', 'post', 'schedule', 'social', 'network', 'comment'],
    'Social supports publishing to Facebook, Instagram, TikTok, LinkedIn, YouTube and Google Business Profile. TikTok is publish-only: its API offers no comments or direct-message inbox, so TikTok conversations do not appear in KONECT. YouTube comments are not yet available in the inbox either.'),
  article(20, 'Omnichannel', 'email-to-ticket', 'Can customer emails become tickets?',
    ['email', 'inbox', 'support', 'address', 'forward', 'ticket', 'reply', 'thread', 'mail'],
    'Yes. Desk can turn emails sent to your support address into tickets, and replies continue the same ticket thread. Outgoing email is sent through KONECT\'s own email service; you can verify your own sending domain so emails carry your brand. The exact mailbox setup steps depend on your plan and configuration and are not detailed in this demo content.'),

  // Live Chat
  article(21, 'Live Chat', 'website-chat-widget', 'How do I add live chat to my website?',
    ['live', 'chat', 'widget', 'website', 'embed', 'snippet', 'install', 'web', 'iq', 'site'],
    'Live chat is part of Web IQ. Create a widget, copy its embed snippet and paste it into your website. You can save several widgets, for example one per site or brand, each with its own key. Agents answer chats from the Web IQ workspace, and visitors are tracked so agents can see which pages they have viewed.'),
  article(22, 'Live Chat', 'pre-chat-and-proactive', 'Can I ask visitors for details before a chat or start chats automatically?',
    ['pre', 'chat', 'form', 'proactive', 'trigger', 'greeting', 'visitor', 'engage', 'popup', 'lead', 'capture'],
    'A pre-chat form can ask visitors for details such as name and email before the chat starts, which also creates or updates their contact record. Proactive triggers open a chat invitation automatically based on visitor behaviour: the page they are on, time on the site, scrolling, exit intent, an abandoned cart or a returning visit, optionally limited to desktop, mobile or tablet. Canned responses help agents answer common questions quickly.'),
  article(23, 'Live Chat', 'chat-to-ticket-and-bots', 'Can a chat become a ticket, and can a bot answer first?',
    ['chat', 'ticket', 'convert', 'bot', 'chatbot', 'kbot', 'flow', 'handoff', 'handover', 'human', 'person', 'agent', 'guided', 'conversation'],
    'Agents can convert a chat into a Desk ticket so follow-up is tracked. Guided Conversation bot flows can greet visitors, ask questions, look up records, call your own systems and hand the conversation to a human agent when needed. The same bot flows can run on the website and on WhatsApp.'),

  // AI assistant
  article(24, 'AI Assistant', 'ai-assistant-answers', 'How does the AI assistant answer questions from my knowledge base?',
    ['ai', 'assistant', 'answer', 'knowledge', 'retrieval', 'rag', 'bot', 'chatbot', 'question', 'source', 'grounded', 'guess', 'accurate', 'hallucinate'],
    'The AI assistant searches your knowledge base for the passages most relevant to a question and answers from them. It only uses articles that are published, public and approved for AI, and only content from your own organisation. If nothing relevant is found it says so instead of guessing, and it can show the articles an answer came from. You can set the assistant\'s name and tone.'),
  article(25, 'AI Assistant', 'ai-not-using-article', 'Why is the AI assistant not using my article?',
    ['ai', 'assistant', 'article', 'missing', 'ignore', 'not', 'using', 'wrong', 'answer', 'approve', 'index', 'indexed', 'troubleshoot'],
    'Check that the article is published, has public visibility and has been approved for AI. After an article is approved or edited it is indexed in the background, so a change can take a short while to be used; the documentation does not specify an exact time. Very short articles give the assistant little to work with, so a clear question-and-answer style article works best.'),
  article(26, 'AI Assistant', 'ai-controls-and-limits', 'How do I control which AI features are switched on?',
    ['ai', 'settings', 'switch', 'enable', 'disable', 'turn', 'off', 'limit', 'quota', 'daily', 'usage', 'audit', 'privacy', 'copilot'],
    'AI has a master switch for the organisation and a switch per feature, such as the website assistant, Desk AI, CRM AI and Analytics AI. Each feature has a daily usage limit, and usage is shown on the Usage and Audit page. Desk AI can run as a copilot that only suggests, or in hybrid or automatic modes limited to the channels, hours and categories you choose. AI access also depends on your plan; this demo content does not list plan prices.'),
  article(27, 'AI Assistant', 'crm-and-analytics-ai', 'What can AI do in the CRM and in analytics?',
    ['ai', 'crm', 'score', 'scoring', 'lead', 'deal', 'stale', 'suggest', 'analytics', 'ask', 'report', 'natural', 'language'],
    'CRM AI scores leads and deals using rules your organisation can adjust, and highlights stale or idle deals. By default it only makes suggestions; it writes to records only for the fields an admin explicitly allows. Analytics AI lets permitted users ask questions about their data in plain language and get a report in response.'),

  // Email campaigns
  article(28, 'Email Campaigns', 'create-campaign', 'How do I send an email campaign?',
    ['email', 'campaign', 'newsletter', 'broadcast', 'send', 'schedule', 'marketing', 'blast', 'customer', 'subscriber', 'sms', 'whatsapp'],
    'Create a campaign, choose the channel (email, SMS or WhatsApp), pick the audience, write the message or start from a template, then send it now or schedule it. Email is sent through KONECT\'s own email service against your plan\'s monthly email allowance; SMS uses your own connected SMS gateway, and WhatsApp campaigns need an approved template. This demo content does not state allowance sizes or prices.'),
  article(29, 'Email Campaigns', 'audience-segments', 'How do I target a specific audience or segment?',
    ['audience', 'segment', 'segmentation', 'target', 'list', 'tag', 'filter', 'group', 'recipient'],
    'Choose a campaign\'s audience by selecting a customer segment or one or more contact tags. Segments are managed in Customers: a static segment is a list of contacts you pick, and a dynamic segment uses rules on customer intelligence data and updates its membership as records change. Contacts who have unsubscribed are not sent marketing email.'),
  article(30, 'Email Campaigns', 'unsubscribe-and-domain', 'How do unsubscribes and sender domains work?',
    ['unsubscribe', 'opt', 'out', 'domain', 'sender', 'spf', 'dkim', 'verify', 'deliverability', 'brand', 'spam'],
    'Marketing emails include an unsubscribe link, and unsubscribed contacts are excluded from later campaigns. You can verify your own sending domain so campaigns are sent under your brand; the DNS records to add are shown in KONECT during verification. Deliverability rates are not guaranteed by the documentation.'),

  // Workflows
  article(31, 'Workflows', 'workflow-rules', 'How do I automate tasks with workflows?',
    ['workflow', 'automation', 'automate', 'automatically', 'automatic', 'rule', 'trigger', 'action', 'condition', 'webhook'],
    'A workflow rule has a trigger, optional conditions and one or more actions. Triggers include a contact being created or changing status, a deal being created, changing stage, won or lost, a ticket being created, changing status, breaching its SLA or receiving CSAT feedback, a task becoming overdue, a social message arriving, a meeting being scheduled or completed, a campaign being sent, and a landing-page form being submitted. Actions can create a task, update a field, send an email, call a webhook, notify a user or team, or add a note.'),

  // Analytics
  article(32, 'Analytics', 'reports-and-dashboards', 'How do I build reports and dashboards?',
    ['report', 'reporting', 'analytics', 'dashboard', 'chart', 'metric', 'kpi', 'builder', 'export', 'performance', 'ticket', 'deal', 'campaign', 'social'],
    'The Report Builder creates reports from CRM, Desk, Campaigns and Social data, including your custom fields, and reports can be added to dashboards. Analytics AI can also build a report from a plain-language question. The available documentation does not specify scheduled email delivery of reports.'),

  // Projects and tasks
  article(33, 'Projects & Tasks', 'tasks-and-projects', 'Can I manage tasks and projects in KONECT?',
    ['task', 'project', 'todo', 'reminder', 'due', 'overdue', 'follow', 'up', 'management', 'plan'],
    'Tasks are supported as CRM activities: create a task on a contact, deal, account or ticket, give it a due date, and use the "task overdue" workflow trigger to follow up. Workflow rules can also create tasks automatically. A separate project management module is not part of the documented product; the available documentation does not describe projects, milestones or time tracking.'),

  // Invoicing
  article(34, 'Invoicing', 'invoicing', 'Can I create and send invoices?',
    ['invoice', 'invoicing', 'bill', 'billing', 'quote', 'payment', 'receipt', 'charge', 'paystack', 'subscription', 'price', 'pricing', 'cost', 'plan'],
    'Customer invoicing is not part of the documented product: the available documentation does not describe creating or sending invoices to your customers. Billing in KONECT refers to your own KONECT subscription, which is paid through Paystack. Plan prices are not listed in this demo content; check the pricing page for current details.'),

  // Integrations
  article(35, 'Integrations', 'api-webhooks-integrations', 'Does KONECT have an API, webhooks or integrations?',
    ['api', 'webhook', 'integration', 'integrate', 'connect', 'zapier', 'developer', 'zoom', 'termii', 'sms', 'gateway', 'third', 'party'],
    'KONECT connects to WhatsApp, Facebook, Instagram, TikTok, LinkedIn, YouTube and Google Business Profile, to Zoom for meetings, and to SMS through Termii or a custom SMS gateway you configure. Workflow rules can call your own systems with a webhook action, and bot flows can call an external API during a conversation. The available documentation does not describe a general public REST API or API keys for customers, or a Zapier integration.'),

  // Troubleshooting
  article(36, 'Troubleshooting', 'troubleshooting-common', 'Something is not working: what should I check first?',
    ['troubleshoot', 'problem', 'error', 'working', 'broken', 'fix', 'issue', 'access', 'permission', 'role', 'module', 'see', 'visible', 'hidden', 'disconnected', 'reconnect', 'missing', 'showing', 'appear', 'widget', 'stopped', 'arriving', 'receiving', 'message'],
    'If a page or module is missing, ask an admin to check your role permissions and module access. If WhatsApp, Facebook or Instagram messages stop arriving, check Settings for a connection that needs reconnecting. If a WhatsApp message will not send, the customer may be outside the 24-hour window, so use an approved template. If the chat widget does not appear, confirm the embed snippet is on the page and the widget is active. If the AI assistant cannot answer, check that the right articles are published, public and approved for AI.'),
];

module.exports = { DEMO_ARTICLES, DEMO_CORPUS_NOTICE };
