/**
 * Demo dataset for local development.
 * Requires: database/001_schema.sql + database/002_seed_core.sql applied.
 */
import 'dotenv/config';
import mysql from 'mysql2/promise';
import { randomUUID } from 'crypto';
import { loadEnv } from '../src/config/env.js';

const PASSWORD_HASH =
  '$2b$12$IPErglqGwo/2ScvM5.r54OKMKSB43qG1v7tHYcpSLVQFudikD4Hsq'; /* Password123! */

async function main() {
  const env = loadEnv();
  const pool = env.DATABASE_URL
    ? mysql.createPool(env.DATABASE_URL)
    : mysql.createPool({
        host: env.DB_HOST,
        port: env.DB_PORT,
        user: env.DB_USER,
        password: env.DB_PASSWORD,
        database: env.DB_NAME,
        namedPlaceholders: true,
      });

  const tenantSlug = 'wefundyourfuture';
  const [[existing]] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT id FROM tenants WHERE slug = ? LIMIT 1`,
    [tenantSlug]
  );
  if (existing) {
    console.log('Demo tenant already exists, skipping seed-demo.');
    await pool.end();
    return;
  }

  const tenantUuid = randomUUID();
  const [tRes] = await pool.execute<mysql.ResultSetHeader>(
    `INSERT INTO tenants (uuid, name, slug, legal_name, logo_url, support_email, support_phone, primary_color, secondary_color, accent_color, status, plan_code, theme_json)
     VALUES (?, ?, ?, ?, '/spatial-demo/tenant-logo.svg', ?, ?, '#0f3d3e', '#1b4d4f', '#c9a227', 'ACTIVE', 'ENTERPRISE', JSON_OBJECT('font', 'Inter'))`,
    [
      tenantUuid,
      'WeFundYourFuture',
      tenantSlug,
      'WeFundYourFuture Financial Services Pvt Ltd',
      'care@wefundyourfuture.in',
      '+91-80-0000-0000',
    ]
  );
  const tenantId = tRes.insertId;

  const superEmail = 'superadmin@platform.local';
  const adminEmail = 'admin@wefundyourfuture.in';
  const managerEmail = 'events@wefundyourfuture.in';
  const studentEmail = 'student.demo@example.com';

  async function addUser(email: string, fn: string, ln: string, tid: number | null) {
    const uuid = randomUUID();
    const [h] = await pool.execute<mysql.ResultSetHeader>(
      `INSERT INTO users (uuid, tenant_id, first_name, last_name, full_name, email, password_hash, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [uuid, tid, fn, ln, `${fn} ${ln}`, email, PASSWORD_HASH]
    );
    return h.insertId;
  }

  const superId = await addUser(superEmail, 'Platform', 'SuperAdmin', null);
  const adminId = await addUser(adminEmail, 'Ananya', 'Iyer', tenantId);
  const managerId = await addUser(managerEmail, 'Rahul', 'Mehta', tenantId);
  const studentId = await addUser(studentEmail, 'Demo', 'Student', tenantId);

  const [[superRole]] = await pool.query<mysql.RowDataPacket[]>(`SELECT id FROM roles WHERE code = 'SUPER_ADMIN'`);
  const [[taRole]] = await pool.query<mysql.RowDataPacket[]>(`SELECT id FROM roles WHERE code = 'TENANT_ADMIN'`);
  const [[emRole]] = await pool.query<mysql.RowDataPacket[]>(`SELECT id FROM roles WHERE code = 'EVENT_MANAGER'`);
  const [[stRole]] = await pool.query<mysql.RowDataPacket[]>(`SELECT id FROM roles WHERE code = 'STUDENT'`);

  await pool.execute(`INSERT INTO user_roles (user_id, role_id, tenant_id) VALUES (?, ?, NULL)`, [superId, superRole.id]);
  await pool.execute(`INSERT INTO user_roles (user_id, role_id, tenant_id) VALUES (?, ?, ?)`, [adminId, taRole.id, tenantId]);
  await pool.execute(`INSERT INTO user_roles (user_id, role_id, tenant_id) VALUES (?, ?, ?)`, [managerId, emRole.id, tenantId]);
  await pool.execute(`INSERT INTO user_roles (user_id, role_id, tenant_id) VALUES (?, ?, ?)`, [studentId, stRole.id, tenantId]);

  const eventSlug = 'virtual-education-loan-expo-india';
  const eventUuid = randomUUID();
  const [eRes] = await pool.execute<mysql.ResultSetHeader>(
    `INSERT INTO events (uuid, tenant_id, title, slug, short_description, long_description, banner_url, start_datetime, end_datetime, timezone, venue_type, visibility, registration_required, status, support_email, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Asia/Kolkata', 'VIRTUAL', 'PUBLIC', 1, 'PUBLISHED', 'events@wefundyourfuture.in', ?)`,
    [
      eventUuid,
      tenantId,
      'Virtual Education Loan Expo India',
      eventSlug,
      'Compare lenders, speak to counsellors, and plan your study abroad journey with confidence.',
      'A calm, guided virtual venue for students and parents exploring education loans for India and overseas study.',
      '/spatial-demo/event-hero.svg',
      '2026-05-10 10:00:00',
      '2026-05-10 18:00:00',
      adminId,
    ]
  );
  const eventId = eRes.insertId;

  const zones = [
    ['Main Stage & Webinars', 'main-stage', 'WEBINAR', 'Keynotes and lender panels'],
    ['Lender Marketplace', 'lender-marketplace', 'EXHIBIT', 'Explore lender booths'],
    ['Counselling Lounge', 'counselling-lounge', 'COUNSEL', '1:1 guidance rooms'],
    ['Parent Support', 'parent-support', 'SUPPORT', 'Dedicated help for families'],
    ['Documentation Hub', 'documentation-hub', 'DOCS', 'Checklists and paperwork help'],
  ] as const;

  const zoneIds: number[] = [];
  for (let i = 0; i < zones.length; i++) {
    const [z] = await pool.execute<mysql.ResultSetHeader>(
      `INSERT INTO event_zones (uuid, tenant_id, event_id, name, slug, zone_type, short_description, sort_order, is_featured, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'ACTIVE', ?)`,
      [randomUUID(), tenantId, eventId, zones[i][0], zones[i][1], zones[i][2], zones[i][3], i, adminId]
    );
    zoneIds.push(z.insertId);
  }

  const partnerNames = ['Summit Education Finance', 'ScholarBridge Loans', 'GlobalStudy Credit', 'Pragati Student Loans'] as const;
  const partnerIds: number[] = [];
  for (const pn of partnerNames) {
    const [p] = await pool.execute<mysql.ResultSetHeader>(
      `INSERT INTO partners (uuid, tenant_id, name, partner_type, short_description, logo_url, status) VALUES (?, ?, ?, 'LENDER', ?, ?, 'ACTIVE')`,
      [
        randomUUID(),
        tenantId,
        pn,
        `${pn} offers transparent education loans for India and abroad.`,
        pn.startsWith('Summit')
          ? '/spatial-demo/partner-se.svg'
          : pn.startsWith('Scholar')
            ? '/spatial-demo/partner-sb.svg'
            : pn.startsWith('Global')
              ? '/spatial-demo/partner-gs.svg'
              : '/spatial-demo/partner-pr.svg',
      ]
    );
    partnerIds.push(p.insertId);
  }

  const boothBanners = [
    '/spatial-demo/booth-banner-a.svg',
    '/spatial-demo/booth-banner-b.svg',
    '/spatial-demo/booth-banner-c.svg',
    '/spatial-demo/booth-banner-d.svg',
  ] as const;
  const partnerLogos = [
    '/spatial-demo/partner-se.svg',
    '/spatial-demo/partner-sb.svg',
    '/spatial-demo/partner-gs.svg',
    '/spatial-demo/partner-pr.svg',
  ] as const;

  const boothSpecs = [
    { name: 'Summit Education Finance', slug: 'summit-education-finance', zone: 1, partner: 0, bi: 0 },
    { name: 'ScholarBridge Loans', slug: 'scholarbridge-loans', zone: 1, partner: 1, bi: 1 },
    { name: 'GlobalStudy Credit', slug: 'globalstudy-credit', zone: 1, partner: 2, bi: 2 },
    { name: 'Pragati Student Loans', slug: 'pragati-student-loans', zone: 1, partner: 3, bi: 3 },
    { name: 'Refinance & Top-up Desk', slug: 'refinance-desk', zone: 1, partner: 0, bi: 0 },
    { name: 'International Programs Desk', slug: 'international-programs', zone: 1, partner: 2, bi: 2 },
  ];

  const boothIds: number[] = [];
  for (let i = 0; i < boothSpecs.length; i++) {
    const b = boothSpecs[i];
    const zid = zoneIds[b.zone];
    const pid = partnerIds[b.partner] ?? null;
    const [row] = await pool.execute<mysql.ResultSetHeader>(
      `INSERT INTO booths (uuid, tenant_id, event_id, zone_id, partner_id, name, slug, banner_url, logo_url, short_description, join_type, join_link, backup_join_link, join_instructions,
        start_datetime, end_datetime, moderator_name, moderator_email, booth_status, sort_order, is_featured, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PLATFORM_LIVE', NULL, NULL, ?, '2026-05-10 11:00:00', '2026-05-10 17:00:00', ?, ?, 'LIVE', ?, ?, 'ACTIVE', ?)`,
      [
        randomUUID(),
        tenantId,
        eventId,
        zid,
        pid,
        b.name,
        b.slug,
        boothBanners[b.bi % boothBanners.length],
        partnerLogos[b.partner % partnerLogos.length],
        `Speak with ${b.name} about eligibility, rates, and documentation.`,
        'Keep your documents ready: KYC, admission letter, and fee schedule.',
        'Priya Nambiar',
        'priya.nambiar@wefundyourfuture.in',
        i,
        i < 3 ? 1 : 0,
        adminId,
      ]
    );
    boothIds.push(row.insertId);
  }

  const roomSpecs = [
    { name: 'Senior Counsellor — Study Abroad', slug: 'counsellor-study-abroad', zone: 2, type: 'COUNSELLOR' },
    { name: 'Domestic Programs Desk', slug: 'counsellor-domestic', zone: 2, type: 'COUNSELLOR' },
    { name: 'Parent Help Room', slug: 'parent-help-room', zone: 3, type: 'PARENT_HELP' },
    { name: 'Documentation Support', slug: 'documentation-support', zone: 4, type: 'SUPPORT' },
  ];

  const roomIds: number[] = [];
  for (let i = 0; i < roomSpecs.length; i++) {
    const rm = roomSpecs[i];
    const [row] = await pool.execute<mysql.ResultSetHeader>(
      `INSERT INTO rooms (uuid, tenant_id, event_id, zone_id, name, slug, room_type, short_description, join_type, join_link, backup_join_link, join_instructions,
        start_datetime, end_datetime, moderator_name, room_status, sort_order, is_featured, queue_enabled, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PLATFORM_LIVE', NULL, NULL, ?, '2026-05-10 10:30:00', '2026-05-10 17:30:00', ?, 'LIVE', ?, 1, 1, 'ACTIVE', ?)`,
      [
        randomUUID(),
        tenantId,
        eventId,
        zoneIds[rm.zone],
        rm.name,
        rm.slug,
        rm.type,
        'Join for a structured conversation and next-step guidance.',
        'Please use headphones and keep your camera on for verification.',
        'WeFund Counselling Team',
        i,
        adminId,
      ]
    );
    roomIds.push(row.insertId);
  }

  const speakerIds: number[] = [];
  const speakers = [
    ['Aditi Rao', 'Head of Student Lending', 'Summit Education Finance'],
    ['Vikram Singh', 'Director', 'ScholarBridge Loans'],
    ['Meera Krishnan', 'Chief Counsellor', 'WeFundYourFuture'],
    ['Jonathan Dsouza', 'VP Credit', 'GlobalStudy Credit'],
  ] as const;
  for (const [fn, title, co] of speakers) {
    const [s] = await pool.execute<mysql.ResultSetHeader>(
      `INSERT INTO speakers (uuid, tenant_id, full_name, title, company_name, status) VALUES (?, ?, ?, ?, ?, 'ACTIVE')`,
      [randomUUID(), tenantId, fn, title, co]
    );
    speakerIds.push(s.insertId);
  }

  const sessionSpecs = [
    {
      title: 'Opening: Navigating Education Loans in 2026',
      slug: 'opening-keynote',
      z: 0,
      start: '2026-05-10 10:15:00',
      end: '2026-05-10 10:45:00',
    },
    {
      title: 'Collateral vs Non-collateral: What Families Should Know',
      slug: 'collateral-panel',
      z: 0,
      start: '2026-05-10 11:00:00',
      end: '2026-05-10 11:45:00',
    },
    {
      title: 'Study Abroad: Forex, Fees, and Loan Disbursement',
      slug: 'study-abroad-disbursement',
      z: 0,
      start: '2026-05-10 13:00:00',
      end: '2026-05-10 13:40:00',
    },
    {
      title: 'Documentation Deep Dive',
      slug: 'documentation-deep-dive',
      z: 4,
      start: '2026-05-10 14:00:00',
      end: '2026-05-10 14:30:00',
    },
    {
      title: 'Closing Q&A with Lenders',
      slug: 'closing-qa',
      z: 0,
      start: '2026-05-10 17:00:00',
      end: '2026-05-10 17:45:00',
    },
  ];

  const sessionIds: number[] = [];
  for (let i = 0; i < sessionSpecs.length; i++) {
    const s = sessionSpecs[i];
    const [row] = await pool.execute<mysql.ResultSetHeader>(
      `INSERT INTO sessions (uuid, tenant_id, event_id, zone_id, title, slug, session_type, speaker_label, start_datetime, end_datetime, timezone,
        join_type, join_link, backup_join_link, session_status, is_featured, sort_order, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, 'WEBINAR', ?, ?, ?, 'Asia/Kolkata', 'PLATFORM_LIVE', NULL, NULL, 'SCHEDULED', 1, ?, 'ACTIVE', ?)`,
      [
        randomUUID(),
        tenantId,
        eventId,
        zoneIds[s.z],
        s.title,
        s.slug,
        speakers[i % speakers.length][0],
        s.start,
        s.end,
        i,
        adminId,
      ]
    );
    sessionIds.push(row.insertId);
  }

  await pool.execute(
    `INSERT INTO session_speakers (session_id, speaker_id, sort_order) VALUES (?, ?, 0), (?, ?, 0)`,
    [sessionIds[0], speakerIds[0], sessionIds[1], speakerIds[1]]
  );

  await pool.execute(
    `INSERT INTO event_sections (event_id, section_type, title, subtitle, sort_order, is_visible, config_json)
     VALUES
     (?, 'HERO', 'Plan your education loan with clarity', 'Trusted lenders, counsellors, and documentation support — all in one calm virtual venue.', 0, 1, JSON_OBJECT('ctaRegister', true)),
     (?, 'HIGHLIGHTS', 'Why attend', NULL, 1, 1, JSON_OBJECT('items', JSON_ARRAY('Compare lenders side by side', 'Speak to counsellors in dedicated rooms', 'Download checklists instantly'))),
     (?, 'LENDERS', 'Featured lenders', NULL, 2, 1, JSON_OBJECT('partnerIds', JSON_ARRAY(${partnerIds.join(',')})))`,
    [eventId, eventId, eventId]
  );

  const faqs = [
    ['Eligibility', 'Who can apply for an education loan?', 'Students admitted to recognized institutions with a co-borrower may apply. Exact criteria vary by lender.'],
    ['Rates', 'How are interest rates determined?', 'Rates depend on institution, course, collateral, and credit profile. Representatives can share indicative ranges.'],
    ['Documents', 'What documents should I keep ready?', 'KYC, income proof, admission letter, fee structure, and academic records are commonly required.'],
    ['Disbursement', 'When is the loan disbursed?', 'Disbursement is typically tied to fee milestones and institution verification.'],
  ];
  for (let i = 0; i < faqs.length; i++) {
    await pool.execute(
      `INSERT INTO faqs (tenant_id, event_id, category, question, answer, sort_order, is_visible, created_by) VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
      [tenantId, eventId, faqs[i][0], faqs[i][1], faqs[i][2], i, adminId]
    );
  }

  await pool.execute(
    `INSERT INTO announcements (tenant_id, event_id, title, message, announcement_type, priority, is_visible, created_by)
     VALUES (?, ?, 'Welcome', 'Start in the lobby to see today’s highlights and recommended next steps.', 'INFO', 10, 1, ?),
            (?, ?, 'Counsellor rooms are live', 'Queue-friendly counselling is available in the Counselling Lounge.', 'INFO', 5, 1, ?)`,
    [tenantId, eventId, adminId, tenantId, eventId, adminId]
  );

  await pool.execute(
    `INSERT INTO lead_forms (uuid, tenant_id, event_id, name, slug, form_type, title, description, success_message, submit_button_label, is_default, status, created_by)
     VALUES (?, ?, ?, 'Booth interest', 'booth-interest', 'BOOTH', 'Tell us how we can help', 'Share a few details and a lender representative will follow up.', 'Thank you — we will contact you shortly.', 'Submit', 1, 'ACTIVE', ?)`,
    [randomUUID(), tenantId, eventId, adminId]
  );
  const [[lf]] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT id FROM lead_forms WHERE event_id = ? AND slug = 'booth-interest' LIMIT 1`,
    [eventId]
  );
  const formId = lf.id as number;

  await pool.execute(
    `INSERT INTO lead_form_fields (form_id, field_key, field_label, field_type, sort_order, is_required, is_active)
     VALUES
     (?, 'intake', 'Preferred intake', 'SELECT', 0, 0, 1),
     (?, 'amount', 'Approximate loan amount (INR)', 'NUMBER', 1, 0, 1),
     (?, 'message', 'Your question', 'TEXTAREA', 2, 1, 1)`,
    [formId, formId, formId]
  );
  await pool.execute(`UPDATE lead_form_fields SET options_json = JSON_ARRAY('Fall 2026','Spring 2027','Not sure') WHERE form_id = ? AND field_key = 'intake'`, [
    formId,
  ]);

  await pool.execute(
    `INSERT INTO event_registrations (uuid, tenant_id, event_id, user_id, registration_type, full_name, email, phone, country, city, study_destination, course_interest, funding_required, consent_accepted, registration_status)
     VALUES (?, ?, ?, ?, 'STUDENT', 'Aarav Shah', 'aarav.shah@example.com', '+91-9000000001', 'India', 'Bengaluru', 'United Kingdom', 'MSc Data Science', 1, 1, 'REGISTERED')`,
    [randomUUID(), tenantId, eventId, studentId]
  );

  await pool.execute(
    `INSERT INTO lead_submissions (uuid, tenant_id, event_id, form_id, booth_id, full_name, email, phone, payload_json, submission_status)
     VALUES (?, ?, ?, ?, ?, 'Kiara Bose', 'kiara.bose@example.com', '+91-9000000002', JSON_OBJECT('message','Need guidance on co-borrower requirements'), 'NEW')`,
    [randomUUID(), tenantId, eventId, formId, boothIds[0]]
  );

  await pool.execute(
    `INSERT INTO callback_requests (tenant_id, event_id, room_id, requested_for_type, requested_for_id, full_name, email, phone, preferred_time, status)
     VALUES (?, ?, ?, 'ROOM', ?, 'Neha Gupta', 'neha.gupta@example.com', '+91-9000000003', 'Evening after 6pm IST', 'NEW')`,
    [tenantId, eventId, roomIds[0], roomIds[0]]
  );

  await pool.execute(
    `INSERT INTO booth_representatives (booth_id, name, email, title, sort_order) VALUES (?, 'Rohit Malhotra', 'rohit.m@example.com', 'Relationship Manager', 0)`,
    [boothIds[0]]
  );

  console.log('Demo seed complete.');
  console.log(`Tenant slug: ${tenantSlug}`);
  console.log(`Event slug: ${eventSlug}`);
  console.log(`Super admin: ${superEmail} / Password123!`);
  console.log(`Tenant admin: ${adminEmail} / Password123!`);
  console.log(`Student: ${studentEmail} / Password123!`);

  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
