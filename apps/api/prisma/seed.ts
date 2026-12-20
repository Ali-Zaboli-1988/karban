/**
 * Karban seed — realistic, FICTIONAL data so the app never looks empty.
 *
 *   npm run seed                      # default scale
 *   SEED_SCALE=3 npm run seed         # ~3x more jobs/seekers
 *   SEED_RESET=1 npm run seed         # delete previous seed rows (isSeed=true) first
 *
 * Safe by design: every generated user/company/job has isSeed=true so it can be hidden or purged.
 * Refuses to run when NODE_ENV=production unless SEED_FORCE=1.
 * Phone numbers use the reserved-looking prefix +98900000xxxx: they are fake — change before using SMS in staging.
 */
import { Prisma, PrismaClient, Role, WorkType, RemoteType, RemotePreference, CompanySize, JobStatus, ApplicationStatus, VerificationStatus, BannedWordKind, PlanTarget, ProfileVisibility, Gender } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { normalizeFa, slugify } from '../src/common/normalize-fa';
import { computeMatch } from '../src/matching/score';

const prisma = new PrismaClient();
const SCALE = Math.max(1, Number(process.env.SEED_SCALE ?? 1));
const DEV_PASSWORD = process.env.SEED_PASSWORD ?? 'Karban@12345';

// deterministic RNG → same data every run
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(1404);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
const between = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000);
const daysAhead = (n: number) => new Date(Date.now() + n * 86400000);

// ───────────────────────── static data ─────────────────────────

const CITIES: [string, string, string, number, number][] = [
  ['tehran', 'تهران', 'تهران', 35.6892, 51.389],
  ['mashhad', 'مشهد', 'خراسان رضوی', 36.2605, 59.6168],
  ['isfahan', 'اصفهان', 'اصفهان', 32.6546, 51.668],
  ['shiraz', 'شیراز', 'فارس', 29.5918, 52.5837],
  ['tabriz', 'تبریز', 'آذربایجان شرقی', 38.08, 46.2919],
  ['karaj', 'کرج', 'البرز', 35.84, 50.9391],
  ['ahvaz', 'اهواز', 'خوزستان', 31.3183, 48.6706],
  ['qom', 'قم', 'قم', 34.6416, 50.8746],
  ['kermanshah', 'کرمانشاه', 'کرمانشاه', 34.3142, 47.065],
  ['rasht', 'رشت', 'گیلان', 37.2808, 49.5832],
  ['yazd', 'یزد', 'یزد', 31.8974, 54.3569],
  ['kerman', 'کرمان', 'کرمان', 30.2839, 57.0834],
  ['urmia', 'ارومیه', 'آذربایجان غربی', 37.5527, 45.0761],
  ['zahedan', 'زاهدان', 'سیستان و بلوچستان', 29.4963, 60.8629],
  ['bandar-abbas', 'بندرعباس', 'هرمزگان', 27.1865, 56.2808],
  ['hamedan', 'همدان', 'همدان', 34.7992, 48.5146],
  ['arak', 'اراک', 'مرکزی', 34.0917, 49.6892],
  ['sari', 'ساری', 'مازندران', 36.5633, 53.0601],
  ['qazvin', 'قزوین', 'قزوین', 36.2688, 50.0041],
  ['zanjan', 'زنجان', 'زنجان', 36.6736, 48.4787],
  ['sanandaj', 'سنندج', 'کردستان', 35.3219, 46.9862],
  ['ardabil', 'اردبیل', 'اردبیل', 38.2498, 48.2933],
  ['bushehr', 'بوشهر', 'بوشهر', 28.9234, 50.8203],
  ['birjand', 'بیرجند', 'خراسان جنوبی', 32.8649, 59.2262],
  ['bojnord', 'بجنورد', 'خراسان شمالی', 37.4747, 57.3290],
  ['semnan', 'سمنان', 'سمنان', 35.5769, 53.3920],
  ['khorramabad', 'خرم‌آباد', 'لرستان', 33.4878, 48.3558],
  ['ilam', 'ایلام', 'ایلام', 33.6374, 46.4227],
  ['yasuj', 'یاسوج', 'کهگیلویه و بویراحمد', 30.6682, 51.5880],
  ['shahrekord', 'شهرکرد', 'چهارمحال و بختیاری', 32.3256, 50.8644],
  ['gorgan', 'گرگان', 'گلستان', 36.8427, 54.4439],
];

// [slug, nameFa, children: [slug, nameFa][]]
const CATEGORIES: [string, string, [string, string][]][] = [
  ['it', 'فناوری اطلاعات و نرم‌افزار', [['frontend', 'توسعه فرانت‌اند'], ['backend', 'توسعه بک‌اند'], ['mobile', 'توسعه موبایل'], ['devops', 'دواپس و زیرساخت'], ['qa', 'تست و تضمین کیفیت'], ['data', 'داده و تحلیل']]],
  ['design', 'طراحی و خلاقیت', [['ui-ux', 'طراحی رابط و تجربه کاربری'], ['graphic', 'طراحی گرافیک'], ['motion', 'موشن‌گرافیک و ویدیو']]],
  ['marketing', 'بازاریابی و فروش', [['digital-marketing', 'دیجیتال مارکتینگ'], ['sales', 'کارشناس فروش'], ['content', 'تولید محتوا و کپی‌رایتینگ'], ['social', 'مدیریت شبکه‌های اجتماعی']]],
  ['finance', 'مالی و حسابداری', [['accounting', 'حسابداری'], ['financial-analysis', 'تحلیل مالی'], ['tax', 'مالیات و بیمه']]],
  ['hr-admin', 'منابع انسانی و اداری', [['recruiting', 'جذب و استخدام'], ['office', 'امور اداری و منشی‌گری']]],
  ['engineering', 'مهندسی و صنعت', [['mechanical', 'مهندسی مکانیک'], ['electrical', 'مهندسی برق و الکترونیک'], ['civil', 'عمران و ساخت‌وساز'], ['technician', 'تکنسین و اپراتور ماهر']]],
  ['services', 'خدمات و پشتیبانی', [['customer-support', 'پشتیبانی مشتریان'], ['logistics', 'حمل‌ونقل و لجستیک'], ['retail', 'فروشگاه و خرده‌فروشی']]],
  ['education-health', 'آموزش و سلامت', [['teaching', 'مدرس و مربی'], ['health', 'پرستاری و خدمات درمانی']]],
];

// [nameFa, aliases, categorySlug]
const SKILLS: [string, string[], string][] = [
  ['جاوااسکریپت', ['JavaScript', 'JS'], 'frontend'],
  ['تایپ‌اسکریپت', ['TypeScript', 'TS'], 'frontend'],
  ['ری‌اکت', ['React', 'React.js'], 'frontend'],
  ['نکست‌جی‌اس', ['Next.js', 'NextJS'], 'frontend'],
  ['ویو', ['Vue', 'Vue.js'], 'frontend'],
  ['تیلویند', ['Tailwind', 'Tailwind CSS'], 'frontend'],
  ['اچ‌تی‌ام‌ال و سی‌اس‌اس', ['HTML', 'CSS', 'HTML/CSS'], 'frontend'],
  ['نود.جی‌اس', ['Node.js', 'NodeJS'], 'backend'],
  ['نست‌جی‌اس', ['NestJS', 'Nest.js'], 'backend'],
  ['پایتون', ['Python'], 'backend'],
  ['جنگو', ['Django'], 'backend'],
  ['لاراول', ['Laravel', 'PHP'], 'backend'],
  ['پستگرس‌کیوال', ['PostgreSQL', 'Postgres'], 'backend'],
  ['مای‌اس‌کیوال', ['MySQL'], 'backend'],
  ['ردیس', ['Redis'], 'backend'],
  ['طراحی API', ['REST API', 'RESTful'], 'backend'],
  ['فلاتر', ['Flutter', 'Dart'], 'mobile'],
  ['اندروید', ['Android', 'Kotlin'], 'mobile'],
  ['داکر', ['Docker'], 'devops'],
  ['لینوکس', ['Linux', 'Ubuntu'], 'devops'],
  ['انجین‌اکس', ['Nginx'], 'devops'],
  ['گیت', ['Git', 'GitHub'], 'devops'],
  ['تست خودکار', ['Test Automation', 'Playwright', 'Cypress'], 'qa'],
  ['تحلیل داده', ['Data Analysis', 'Pandas'], 'data'],
  ['اس‌کیوال', ['SQL'], 'data'],
  ['پاور‌بی‌آی', ['Power BI'], 'data'],
  ['فیگما', ['Figma'], 'ui-ux'],
  ['طراحی تجربه کاربری', ['UX', 'User Experience'], 'ui-ux'],
  ['فتوشاپ', ['Photoshop'], 'graphic'],
  ['ایلاستریتور', ['Illustrator'], 'graphic'],
  ['افترافکت', ['After Effects'], 'motion'],
  ['سئو', ['SEO', 'بهینه‌سازی موتور جستجو'], 'digital-marketing'],
  ['تبلیغات گوگل', ['Google Ads', 'Adwords'], 'digital-marketing'],
  ['ایمیل مارکتینگ', ['Email Marketing'], 'digital-marketing'],
  ['مذاکره و فروش', ['Negotiation', 'فروش حضوری'], 'sales'],
  ['مدیریت ارتباط با مشتری', ['CRM'], 'sales'],
  ['تولید محتوا', ['Content Creation', 'کپی‌رایتینگ'], 'content'],
  ['مدیریت اینستاگرام', ['Instagram'], 'social'],
  ['اکسل پیشرفته', ['Excel', 'اکسل'], 'accounting'],
  ['نرم‌افزار هلو', ['هلو', 'Holoo'], 'accounting'],
  ['نرم‌افزار سپیدار', ['سپیدار', 'Sepidar'], 'accounting'],
  ['قوانین مالیاتی', ['مالیات', 'اظهارنامه'], 'tax'],
  ['صورت‌های مالی', ['Financial Statements'], 'financial-analysis'],
  ['جذب و مصاحبه', ['Recruitment', 'Interviewing'], 'recruiting'],
  ['مدیریت اسناد و بایگانی', ['بایگانی'], 'office'],
  ['اتوکد', ['AutoCAD'], 'mechanical'],
  ['سالیدورکس', ['SolidWorks'], 'mechanical'],
  ['PLC', ['پی‌ال‌سی', 'برنامه‌نویسی PLC'], 'electrical'],
  ['نقشه‌خوانی صنعتی', ['Blueprint Reading'], 'technician'],
  ['برآورد و متره', ['Quantity Surveying'], 'civil'],
  ['مهارت ارتباطی', ['Communication'], 'customer-support'],
  ['پاسخگویی تلفنی', ['Call Center'], 'customer-support'],
  ['انبارداری', ['Warehouse'], 'logistics'],
  ['مدیریت فروشگاه', ['Retail Management'], 'retail'],
  ['تدریس زبان انگلیسی', ['English Teaching', 'IELTS'], 'teaching'],
  ['مدیریت کلاس', ['Classroom Management'], 'teaching'],
  ['مراقبت از بیمار', ['Patient Care'], 'health'],
  ['مدیریت پروژه', ['Project Management', 'PMP', 'Scrum'], 'office'],
];

const PLANS = [
  { code: 'free', target: PlanTarget.EMPLOYER, nameFa: 'رایگان', priceToman: 0, jobLimit: 3, featuredSlots: 0, durationDays: 30 },
  { code: 'pro', target: PlanTarget.EMPLOYER, nameFa: 'حرفه‌ای', priceToman: 1_500_000, jobLimit: 10, featuredSlots: 1, durationDays: 30 },
  { code: 'enterprise', target: PlanTarget.EMPLOYER, nameFa: 'سازمانی', priceToman: 4_500_000, jobLimit: 40, featuredSlots: 4, durationDays: 30 },
  { code: 'single_job', target: PlanTarget.EMPLOYER, nameFa: 'آگهی تکی', priceToman: 400_000, jobLimit: 1, featuredSlots: 0, durationDays: 30 },
  { code: 'featured_7d', target: PlanTarget.EMPLOYER, nameFa: 'ارتقای ویژه ۷ روزه', priceToman: 300_000, jobLimit: 0, featuredSlots: 1, durationDays: 7 },
  { code: 'seeker_plus', target: PlanTarget.SEEKER, nameFa: 'اشتراک کارجو', priceToman: 150_000, jobLimit: 0, featuredSlots: 0, durationDays: 30 },
];

const BANNED: [string, BannedWordKind][] = [
  ['فقط آقایان', 'DISCRIMINATION'], ['فقط آقا', 'DISCRIMINATION'], ['فقط خانم', 'DISCRIMINATION'], ['فقط بانوان', 'DISCRIMINATION'],
  ['ویژه آقایان', 'DISCRIMINATION'], ['ویژه بانوان', 'DISCRIMINATION'], ['سن زیر', 'DISCRIMINATION'], ['حداکثر سن', 'DISCRIMINATION'],
  ['متاهل', 'DISCRIMINATION'], ['مجرد', 'DISCRIMINATION'], ['خوش‌ظاهر', 'DISCRIMINATION'], ['ظاهر مناسب', 'DISCRIMINATION'],
  ['کسب درآمد از خانه', 'SCAM'], ['درآمد دلاری', 'SCAM'], ['سرمایه‌گذاری تضمینی', 'SCAM'], ['پیش پرداخت', 'SCAM'],
  ['واریز وجه', 'SCAM'], ['هزینه ثبت نام استخدام', 'SCAM'], ['بدون نیاز به مهارت درآمد', 'SCAM'],
  ['کلیک کنید و ثروتمند شوید', 'SPAM'], ['عضویت در کانال', 'SPAM'],
] as [string, BannedWordKind][];

const COMPANIES: { nameFa: string; slug: string; cat: string; size: CompanySize; city: string; year: number; desc: string; verified: boolean }[] = [
  { nameFa: 'پارس‌نوین سافت', slug: 'pars-novin-soft', cat: 'it', size: 'S11_50', city: 'isfahan', year: 1397, desc: 'توسعه نرم‌افزارهای مالی و اتوماسیون اداری برای کسب‌وکارهای کوچک و متوسط.', verified: true },
  { nameFa: 'آتیه صنعت زاگرس', slug: 'atieh-sanat-zagros', cat: 'engineering', size: 'S51_200', city: 'kermanshah', year: 1389, desc: 'تولید قطعات صنعتی و خدمات نگهداری ماشین‌آلات برای واحدهای تولیدی غرب کشور.', verified: true },
  { nameFa: 'دیجی‌مارکت سبز', slug: 'digi-market-sabz', cat: 'marketing', size: 'S11_50', city: 'tehran', year: 1400, desc: 'آژانس بازاریابی دیجیتال با تمرکز بر فروشگاه‌های آنلاین و برندهای تازه‌تاسیس.', verified: false },
  { nameFa: 'گروه بازرگانی ایوان‌تجارت', slug: 'ivan-tejarat', cat: 'finance', size: 'S51_200', city: 'mashhad', year: 1385, desc: 'واردات و توزیع مواد اولیه صنعتی با شبکهٔ فروش در سراسر کشور.', verified: true },
  { nameFa: 'آموزشگاه زبان پرتوآموز', slug: 'parto-amouz', cat: 'education-health', size: 'S1_10', city: 'shiraz', year: 1393, desc: 'آموزشگاه زبان با کلاس‌های حضوری و آنلاین برای کودکان و بزرگسالان.', verified: false },
  { nameFa: 'کلینیک دندانپزشکی مهرآسا', slug: 'mehr-asa', cat: 'education-health', size: 'S11_50', city: 'tabriz', year: 1395, desc: 'مجموعهٔ درمانی با ده یونیت دندانپزشکی و واحد زیبایی.', verified: true },
  { nameFa: 'نوآوران داده خزر', slug: 'noavaran-dade-khazar', cat: 'it', size: 'S11_50', city: 'rasht', year: 1399, desc: 'تحلیل داده و داشبوردهای مدیریتی برای صنایع غذایی و کشاورزی شمال کشور.', verified: true },
  { nameFa: 'لجستیک سریع‌راه', slug: 'sarirah-logistics', cat: 'services', size: 'S201_500', city: 'ahvaz', year: 1387, desc: 'حمل‌ونقل جاده‌ای و انبارداری برای زنجیرهٔ تأمین صنایع جنوب.', verified: true },
  { nameFa: 'استودیو طراحی نقش‌آفرین', slug: 'naghsh-afarin', cat: 'design', size: 'S1_10', city: 'yazd', year: 1401, desc: 'استودیوی طراحی برند، رابط کاربری و موشن‌گرافیک.', verified: false },
  { nameFa: 'فروشگاه‌های زنجیره‌ای بازارچه', slug: 'bazarche-stores', cat: 'services', size: 'S201_500', city: 'karaj', year: 1383, desc: 'زنجیرهٔ فروشگاه‌های مواد غذایی و کالای اساسی در البرز و تهران.', verified: true },
];

// job templates: [title, category, workType, remote, salaryMin, salaryMax, expMin, [skillName, required, minLevel][], description]
type Tpl = [string, string, WorkType, RemoteType, number | null, number | null, number, [string, boolean, number][], string];
const JOB_TEMPLATES: Tpl[] = [
  ['برنامه‌نویس فرانت‌اند (React / Next.js)', 'frontend', 'FULL_TIME', 'HYBRID', 28e6, 42e6, 2, [['ری‌اکت', true, 3], ['تایپ‌اسکریپت', true, 3], ['نکست‌جی‌اس', false, 2], ['فیگما', false, 1], ['گیت', true, 2]], 'به تیم محصول ما بپیوندید و رابط کاربری سامانه‌های مالی را بسازید. کار تیمی، کد ریویو و یادگیری مستمر بخشی از فرهنگ ماست.'],
  ['برنامه‌نویس بک‌اند (Node.js / NestJS)', 'backend', 'FULL_TIME', 'HYBRID', 32e6, 50e6, 3, [['نود.جی‌اس', true, 3], ['نست‌جی‌اس', true, 3], ['پستگرس‌کیوال', true, 3], ['ردیس', false, 2], ['داکر', false, 2]], 'طراحی و توسعهٔ APIهای مقیاس‌پذیر، بهینه‌سازی کوئری‌ها و کار با صف‌ها.'],
  ['توسعه‌دهنده فلاتر', 'mobile', 'FULL_TIME', 'REMOTE', 30e6, 45e6, 2, [['فلاتر', true, 3], ['طراحی API', true, 2], ['گیت', true, 2]], 'توسعهٔ اپلیکیشن موبایل چندسکویی با تمرکز بر کیفیت و عملکرد.'],
  ['کارشناس دواپس', 'devops', 'FULL_TIME', 'ONSITE', 38e6, 55e6, 3, [['لینوکس', true, 4], ['داکر', true, 3], ['انجین‌اکس', true, 3], ['گیت', true, 3]], 'مدیریت زیرساخت، CI/CD، مانیتورینگ و بکاپ سرویس‌های تولیدی.'],
  ['تحلیلگر داده', 'data', 'FULL_TIME', 'HYBRID', 26e6, 40e6, 1, [['اس‌کیوال', true, 3], ['تحلیل داده', true, 3], ['پاور‌بی‌آی', false, 2], ['اکسل پیشرفته', false, 2]], 'ساخت داشبوردهای مدیریتی و تحلیل داده‌های فروش و تولید.'],
  ['طراح رابط و تجربه کاربری', 'ui-ux', 'PROJECT', 'REMOTE', null, null, 2, [['فیگما', true, 4], ['طراحی تجربه کاربری', false, 3]], 'طراحی ۱۲ صفحهٔ فروشگاه اینترنتی در مدت ۳ هفته، با تحویل فایل Figma و دیزاین‌سیستم پایه.'],
  ['طراح گرافیک', 'graphic', 'PART_TIME', 'ONSITE', 12e6, 18e6, 1, [['فتوشاپ', true, 3], ['ایلاستریتور', true, 3]], 'طراحی پست‌های شبکه‌های اجتماعی، بنر و مواد چاپی برای برندهای مشتری.'],
  ['موشن‌گرافر', 'motion', 'FREELANCE', 'REMOTE', null, null, 2, [['افترافکت', true, 3]], 'ساخت موشن‌گرافیک‌های کوتاه تبلیغاتی و آموزشی به‌صورت پروژه‌ای.'],
  ['کارشناس سئو', 'digital-marketing', 'FULL_TIME', 'HYBRID', 22e6, 34e6, 2, [['سئو', true, 3], ['تولید محتوا', false, 2], ['تبلیغات گوگل', false, 2]], 'بهینه‌سازی سایت‌های مشتریان، تحقیق کلمات کلیدی و گزارش‌دهی ماهانه.'],
  ['کارآموز دیجیتال مارکتینگ', 'digital-marketing', 'INTERNSHIP', 'HYBRID', 5e6, 7e6, 0, [['سئو', false, 1], ['تبلیغات گوگل', false, 1], ['مدیریت اینستاگرام', false, 1]], 'فرصت یادگیری عملی در کنار تیم کمپین‌ها؛ مناسب دانشجویان و فارغ‌التحصیلان تازه.'],
  ['کارشناس فروش B2B', 'sales', 'FULL_TIME', 'ONSITE', 20e6, 35e6, 1, [['مذاکره و فروش', true, 3], ['اکسل پیشرفته', false, 2], ['مدیریت ارتباط با مشتری', false, 2]], 'مسئول توسعه بازار و مذاکره با مشتریان سازمانی. حقوق ثابت به‌همراه پورسانت فروش.'],
  ['مدیر شبکه‌های اجتماعی', 'social', 'PART_TIME', 'REMOTE', 10e6, 16e6, 1, [['مدیریت اینستاگرام', true, 3], ['تولید محتوا', true, 2]], 'برنامه‌ریزی محتوا، مدیریت پیج و تعامل با مخاطبان برای چند برند.'],
  ['حسابدار مسلط به هلو', 'accounting', 'FULL_TIME', 'ONSITE', 17e6, 24e6, 2, [['نرم‌افزار هلو', true, 3], ['اکسل پیشرفته', true, 3], ['قوانین مالیاتی', false, 2]], 'ثبت اسناد، تهیه صورت‌های مالی ماهانه و همکاری با حسابرس.'],
  ['کارشناس مالیات و بیمه', 'tax', 'FULL_TIME', 'ONSITE', 19e6, 28e6, 3, [['قوانین مالیاتی', true, 4], ['نرم‌افزار سپیدار', false, 2]], 'تنظیم اظهارنامه‌ها، لیست بیمه و پیگیری امور مالیاتی شرکت.'],
  ['کارشناس جذب و استخدام', 'recruiting', 'FULL_TIME', 'HYBRID', 20e6, 30e6, 2, [['جذب و مصاحبه', true, 3], ['مهارت ارتباطی', true, 3]], 'مدیریت فرایند جذب از انتشار آگهی تا مصاحبه و پیشنهاد کار.'],
  ['منشی و مسئول دفتر', 'office', 'FULL_TIME', 'ONSITE', 14e6, 19e6, 1, [['مدیریت اسناد و بایگانی', true, 2], ['مهارت ارتباطی', true, 3], ['اکسل پیشرفته', false, 2]], 'پاسخگویی به تماس‌ها، هماهنگی جلسات و مدیریت مکاتبات اداری.'],
  ['تکنسین برق صنعتی (PLC)', 'technician', 'FULL_TIME', 'ONSITE', 18e6, 26e6, 3, [['PLC', true, 3], ['نقشه‌خوانی صنعتی', true, 3], ['اتوکد', false, 2]], 'نصب، راه‌اندازی و عیب‌یابی تابلوهای برق و سیستم‌های کنترل خطوط تولید.'],
  ['مهندس مکانیک (طراح قطعه)', 'mechanical', 'FULL_TIME', 'ONSITE', 27e6, 40e6, 2, [['سالیدورکس', true, 3], ['اتوکد', true, 3]], 'طراحی و بهینه‌سازی قطعات صنعتی و تهیهٔ نقشه‌های ساخت.'],
  ['کارشناس متره و برآورد', 'civil', 'FULL_TIME', 'ONSITE', 22e6, 32e6, 2, [['برآورد و متره', true, 3], ['اتوکد', true, 2], ['اکسل پیشرفته', false, 2]], 'تهیهٔ متره و برآورد پروژه‌های ساختمانی و صورت‌وضعیت‌ها.'],
  ['کارشناس پشتیبانی مشتریان', 'customer-support', 'FULL_TIME', 'ONSITE', 13e6, 18e6, 0, [['مهارت ارتباطی', true, 3], ['پاسخگویی تلفنی', true, 3]], 'پاسخگویی به مشتریان از طریق تلفن و پیام‌رسان و ثبت درخواست‌ها.'],
  ['انباردار', 'logistics', 'FULL_TIME', 'ONSITE', 14e6, 20e6, 1, [['انبارداری', true, 3]], 'دریافت و ارسال کالا، کنترل موجودی و تنظیم گزارش‌های انبار.'],
  ['سرپرست فروشگاه', 'retail', 'FULL_TIME', 'ONSITE', 16e6, 24e6, 2, [['مدیریت فروشگاه', true, 3], ['مهارت ارتباطی', true, 3]], 'مدیریت تیم فروش شعبه، چیدمان و کنترل موجودی.'],
  ['مدرس زبان انگلیسی (پاره‌وقت)', 'teaching', 'PART_TIME', 'ONSITE', 8e6, 14e6, 1, [['تدریس زبان انگلیسی', true, 3], ['مدیریت کلاس', true, 3]], 'تدریس در کلاس‌های عصر برای رده‌های سنی نوجوان و بزرگسال.'],
  ['دستیار دندانپزشک', 'health', 'FULL_TIME', 'ONSITE', 15e6, 21e6, 1, [['مراقبت از بیمار', true, 2], ['مهارت ارتباطی', true, 3]], 'همراهی با پزشک در درمان، آماده‌سازی یونیت و پذیرش بیماران.'],
  ['مدیر پروژه نرم‌افزار', 'office', 'FULL_TIME', 'HYBRID', 45e6, 65e6, 4, [['مدیریت پروژه', true, 4], ['مهارت ارتباطی', true, 4]], 'هماهنگی تیم‌های فنی و محصول، برنامه‌ریزی اسپرینت و گزارش به مدیریت.'],
];

const FIRST_F = ['نیلوفر', 'سارا', 'مینا', 'الهام', 'سمیرا', 'ریحانه', 'مریم', 'فاطمه', 'نگار', 'پرستو', 'مهسا', 'شقایق'];
const FIRST_M = ['پویا', 'مهدی', 'امیر', 'رضا', 'علی', 'حسین', 'آرش', 'کیان', 'سینا', 'بهرام', 'محسن', 'سعید'];
const LAST = ['کاظمی', 'شریفی', 'نوری', 'رضایی', 'احمدی', 'محمدی', 'حسینی', 'موسوی', 'صادقی', 'قنبری', 'جعفری', 'یوسفی', 'اکبری', 'فرهادی', 'رحیمی', 'سلیمانی'];

// ───────────────────────── helpers ─────────────────────────

let mobileCounter = 0;
const nextMobile = () => `+98900000${String(++mobileCounter).padStart(4, '0')}`;

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.SEED_FORCE !== '1') {
    throw new Error('Refusing to seed in production (set SEED_FORCE=1 to override).');
  }
  const t0 = Date.now();
  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10);

  if (process.env.SEED_RESET === '1') {
    console.log('↺ removing previous seed rows…');
    await prisma.job.deleteMany({ where: { isSeed: true } });
    await prisma.company.deleteMany({ where: { isSeed: true } });
    await prisma.user.deleteMany({ where: { isSeed: true } });
  }

  // 1) cities
  for (const [slug, nameFa, province, lat, lng] of CITIES) {
    await prisma.city.upsert({ where: { slug }, update: { nameFa, province, lat, lng }, create: { slug, nameFa, province, lat, lng } });
  }
  const cities = await prisma.city.findMany();
  const cityId = Object.fromEntries(cities.map((c) => [c.slug, c.id])) as Record<string, number>;

  // 2) categories
  for (const [i, [slug, nameFa, children]] of CATEGORIES.entries()) {
    const parent = await prisma.jobCategory.upsert({ where: { slug }, update: { nameFa, sort: i }, create: { slug, nameFa, sort: i } });
    for (const [j, [cslug, cname]] of children.entries()) {
      await prisma.jobCategory.upsert({ where: { slug: cslug }, update: { nameFa: cname, parentId: parent.id, sort: j }, create: { slug: cslug, nameFa: cname, parentId: parent.id, sort: j } });
    }
  }
  const cats = await prisma.jobCategory.findMany();
  const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id])) as Record<string, number>;

  // 3) skills
  for (const [nameFa, aliases, cat] of SKILLS) {
    const nameNormalized = normalizeFa(nameFa);
    await prisma.skill.upsert({ where: { nameNormalized }, update: { nameFa, aliases, categoryId: catId[cat] }, create: { nameFa, nameNormalized, aliases, categoryId: catId[cat] } });
  }
  const skills = await prisma.skill.findMany();
  const skillId = Object.fromEntries(skills.map((s) => [s.nameFa, s.id])) as Record<string, number>;

  // 4) plans & banned words
  for (const p of PLANS) {
    await prisma.plan.upsert({ where: { code: p.code }, update: p, create: p });
  }
  for (const [word, kind] of BANNED) {
    const normalized = normalizeFa(word);
    await prisma.bannedWord.upsert({ where: { normalized }, update: { word, kind }, create: { word, normalized, kind } });
  }

  // 5) staff users (one per back-office role)
  const staff: [string, Role, string][] = [
    ['+989000000001', Role.ADMIN, 'admin@karban.local'],
    ['+989000000002', Role.EDITOR, 'editor@karban.local'],
    ['+989000000003', Role.SUPPORT, 'support@karban.local'],
    ['+989000000004', Role.OFFICE, 'office@karban.local'],
  ];
  for (const [mobile, role, email] of staff) {
    await prisma.user.upsert({
      where: { mobile },
      update: {},
      create: { mobile, email, role, passwordHash, mobileVerifiedAt: new Date(), emailVerifiedAt: new Date(), trustLevel: 4, isSeed: true },
    });
  }
  mobileCounter = 10; // keep staff numbers 0001..0004 reserved

  // 6) companies (+ owners)
  const companyRows: { id: string; slug: string; ownerId: string; verified: boolean; cityKey: string }[] = [];
  for (const c of COMPANIES) {
    const existing = await prisma.company.findUnique({ where: { slug: c.slug } });
    if (existing) {
      companyRows.push({ id: existing.id, slug: c.slug, ownerId: existing.ownerId, verified: existing.verificationStatus === 'VERIFIED', cityKey: c.city });
      continue;
    }
    const owner = await prisma.user.create({
      data: {
        mobile: nextMobile(), email: `owner.${c.slug}@example.test`, role: Role.EMPLOYER, passwordHash,
        mobileVerifiedAt: new Date(), emailVerifiedAt: new Date(), trustLevel: c.verified ? 4 : 2, isSeed: true,
      },
    });
    const company = await prisma.company.create({
      data: {
        ownerId: owner.id, nameFa: c.nameFa, nameNormalized: normalizeFa(c.nameFa), slug: c.slug,
        categoryId: catId[c.cat], size: c.size, foundedYear: c.year, description: c.desc, cityId: cityId[c.city],
        verificationStatus: c.verified ? VerificationStatus.VERIFIED : VerificationStatus.NONE,
        verifiedAt: c.verified ? daysAgo(60) : null, badge: c.verified, approvedJobsCount: c.verified ? 5 : 0, isSeed: true,
        members: { create: { userId: owner.id, role: 'OWNER' } },
      },
    });
    companyRows.push({ id: company.id, slug: c.slug, ownerId: owner.id, verified: c.verified, cityKey: c.city });
  }

  // 7) jobs — every template appears at least once; extra jobs added by SCALE
  const jobsTarget = JOB_TEMPLATES.length + 14 * SCALE;
  const createdJobs: { id: string; tpl: Tpl; cityKey: string }[] = [];
  for (let i = 0; i < jobsTarget; i++) {
    const tpl = i < JOB_TEMPLATES.length ? JOB_TEMPLATES[i] : pick(JOB_TEMPLATES);
    const [title, cat, workType, remoteType, sMin, sMax, expMin, skillSpec, description] = tpl;
    // pick a company whose industry roughly fits, else any
    const co = companyRows[i % companyRows.length];
    const cityKey = remoteType === 'REMOTE' && rnd() < 0.5 ? 'tehran' : co.cityKey;
    const slug = `${slugify(title)}-${co.slug}-${i + 1}`.slice(0, 120);
    const exists = await prisma.job.findUnique({ where: { slug } });
    if (exists) { createdJobs.push({ id: exists.id, tpl, cityKey }); continue; }
    const publishedAt = daysAgo(between(0, 20));
    const job = await prisma.job.create({
      data: {
        companyId: co.id, createdById: co.ownerId, title, titleNormalized: normalizeFa(title), slug,
        categoryId: catId[cat], description, workType, remoteType, cityId: cityId[cityKey],
        salaryMin: sMin, salaryMax: sMax, salaryHidden: sMin === null, experienceMin: expMin,
        status: JobStatus.PUBLISHED, publishedAt, expiresAt: new Date(publishedAt.getTime() + 30 * 86400000),
        viewCount: between(20, 600), isFeatured: i % 11 === 0, featuredUntil: i % 11 === 0 ? daysAhead(5) : null, isSeed: true,
        benefits: i % 2 === 0 ? 'بیمه تکمیلی، ناهار، امکان رشد شغلی' : null,
        skills: { create: skillSpec.map(([n, required, minLevel]) => ({ skillId: skillId[n], required, minLevel })) },
      },
    });
    createdJobs.push({ id: job.id, tpl, cityKey });
  }
  // a few non-published jobs so the editor queue / expired state are populated
  const reviewCo = companyRows[2];
  for (const [k, status] of [['pending-1', JobStatus.PENDING_REVIEW], ['pending-2', JobStatus.PENDING_REVIEW], ['draft-1', JobStatus.DRAFT]] as const) {
    const slug = `seed-${k}`;
    if (await prisma.job.findUnique({ where: { slug } })) continue;
    await prisma.job.create({
      data: {
        companyId: reviewCo.id, createdById: reviewCo.ownerId, title: 'نیروی فروش و بازاریابی تلفنی', titleNormalized: normalizeFa('نیروی فروش و بازاریابی تلفنی'),
        slug, categoryId: catId['sales'], description: 'آگهی نمونه در انتظار بررسی ادیتور.', workType: WorkType.PART_TIME, remoteType: RemoteType.REMOTE,
        salaryMin: 9e6, salaryMax: 15e6, status, isSeed: true,
        skills: { create: [{ skillId: skillId['مذاکره و فروش'], required: true, minLevel: 2 }] },
      },
    });
  }

  // 8) seekers: 3 hand-made (match the demo jobs) + generated
  type SeekerSpec = { fullName: string; headline: string; city: string; years: number; wt: WorkType[]; rp: RemotePreference; sal: number | null; skills: [string, number][]; gender: Gender };
  const HAND: SeekerSpec[] = [
    { fullName: 'نیلوفر کاظمی', headline: 'توسعه‌دهندهٔ فرانت‌اند', city: 'isfahan', years: 3, wt: ['FULL_TIME', 'PROJECT'], rp: 'HYBRID', sal: 30e6, skills: [['ری‌اکت', 4], ['تایپ‌اسکریپت', 3], ['فیگما', 2], ['گیت', 3], ['نکست‌جی‌اس', 3]], gender: 'FEMALE' },
    { fullName: 'پویا شریفی', headline: 'کارشناس حسابداری', city: 'mashhad', years: 4, wt: ['FULL_TIME'], rp: 'ONSITE', sal: 20e6, skills: [['نرم‌افزار هلو', 4], ['اکسل پیشرفته', 4], ['قوانین مالیاتی', 3]], gender: 'MALE' },
    { fullName: 'سمیرا نوری', headline: 'طراح تجربه کاربری', city: 'tehran', years: 2, wt: ['FREELANCE', 'PROJECT'], rp: 'REMOTE', sal: null, skills: [['فیگما', 4], ['فتوشاپ', 3], ['طراحی تجربه کاربری', 3]], gender: 'FEMALE' },
  ];
  const seekerCount = 60 * SCALE;
  const generated: SeekerSpec[] = [];
  for (let i = 0; i < seekerCount; i++) {
    const t = pick(JOB_TEMPLATES);
    const female = rnd() < 0.5;
    generated.push({
      fullName: `${pick(female ? FIRST_F : FIRST_M)} ${pick(LAST)}`,
      headline: t[0].replace(/\s*\(.*\)/, ''),
      city: pick(CITIES)[0], years: between(0, 9), wt: [t[2]], rp: pick(['ONSITE', 'HYBRID', 'REMOTE', 'ANY'] as RemotePreference[]),
      sal: rnd() < 0.7 && t[4] ? Math.round((t[4] as number) * (0.85 + rnd() * 0.3) / 1e6) * 1e6 : null,
      skills: t[7].filter(() => rnd() < 0.85).map(([n, , min]) => [n, Math.min(5, Math.max(1, min + between(-1, 1)))] as [string, number]),
      gender: female ? 'FEMALE' : 'MALE',
    });
  }
  const seekerIds: { id: string; spec: SeekerSpec; hand: boolean }[] = [];
  const alreadySeeded = (await prisma.user.count({ where: { isSeed: true, role: Role.SEEKER } })) > 0;
  if (alreadySeeded) console.log('• seed seekers already exist — skipping seekers/applications (use SEED_RESET=1 to rebuild)');
  for (const [idx, spec] of (alreadySeeded ? [] : [...HAND, ...generated]).entries()) {
    const hand = idx < HAND.length;
    const user = await prisma.user.create({
      data: {
        mobile: nextMobile(), email: hand ? `seeker${idx + 1}@example.test` : null, role: Role.SEEKER, passwordHash,
        mobileVerifiedAt: new Date(), trustLevel: 1, isSeed: true,
        seekerProfile: {
          create: {
            fullName: spec.fullName, headline: spec.headline, cityId: cityId[spec.city], gender: spec.gender, experienceYears: spec.years,
            expectedSalaryMin: spec.sal, workTypes: spec.wt, remotePreference: spec.rp, visibility: hand ? ProfileVisibility.PUBLIC : ProfileVisibility.EMPLOYERS_ONLY,
            completeness: hand ? 90 : between(40, 85),
            skills: { create: spec.skills.filter(([n]) => skillId[n]).map(([n, level]) => ({ skillId: skillId[n], level, years: Math.min(spec.years, level + 1) })) },
          },
        },
      },
      include: { seekerProfile: true },
    });
    seekerIds.push({ id: user.seekerProfile!.id, spec, hand });
  }

  // 9) applications with computed match scores (hand seekers apply widely; others sparsely)
  // eslint-disable-next-line prefer-const
  const jobsFull = await prisma.job.findMany({ where: { id: { in: createdJobs.map((j) => j.id) } }, include: { skills: true } });
  let appCount = 0;
  const statuses: ApplicationStatus[] = ['SUBMITTED', 'VIEWED', 'SHORTLISTED', 'INTERVIEW', 'REJECTED'];
  for (const s of seekerIds) {
    const seekerSkillMap = new Map(s.spec.skills.filter(([n]) => skillId[n]).map(([n, l]) => [skillId[n], l] as [number, number]));
    const scored = jobsFull
      .map((j) => ({ j, r: computeMatch(
        { skills: seekerSkillMap, cityId: cityId[s.spec.city], remotePreference: s.spec.rp, workTypes: s.spec.wt, expectedSalaryMin: s.spec.sal },
        { skills: j.skills, cityId: j.cityId, remoteType: j.remoteType, workType: j.workType, salaryMax: j.salaryMax, salaryHidden: j.salaryHidden },
      ) }))
      .sort((a, b) => b.r.score - a.r.score)
      .slice(0, s.hand ? 5 : between(0, 2));
    for (const { j, r } of scored) {
      if (r.score < 40) continue;
      const status = pick(statuses);
      await prisma.application.create({
        data: {
          jobId: j.id, seekerId: s.id, status, matchScore: r.score, matchBreakdown: r.breakdown as unknown as Prisma.InputJsonValue,
          coverLetter: s.hand ? 'سلام، با توجه به تجربه‌ام در این حوزه مشتاق همکاری هستم.' : null,
          events: { create: { toStatus: 'SUBMITTED' } },
          thread: { create: {} },
        },
      });
      appCount++;
    }
  }
  for (const j of jobsFull) {
    const n = await prisma.application.count({ where: { jobId: j.id } });
    if (n) await prisma.job.update({ where: { id: j.id }, data: { applyCount: n } });
  }

  console.log(`✔ seed done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  console.log(`  cities=${cities.length} categories=${cats.length} skills=${skills.length} plans=${PLANS.length} bannedWords=${BANNED.length}`);
  console.log(`  companies=${companyRows.length} jobs=${createdJobs.length} seekers=${seekerIds.length} applications=${appCount}`);
  console.log(`  dev password for all seed users: ${DEV_PASSWORD}`);
  console.log(`  staff logins: +989000000001 (admin) … +989000000004 (office)`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
