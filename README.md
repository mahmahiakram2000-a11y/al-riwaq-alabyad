# الرواق الأبيض

موقع عقاري جزائري لعرض العقارات، والتعريف بالمهنيين، وسوق التجهيزات، ونشر المعرفة العقارية.

## التقنيات
- Next.js
- TypeScript
- Tailwind CSS
- PostgreSQL عبر مكتبة `pg` (اتصال خادمي فقط)

## تشغيل المشروع محلياً
```bash
npm install
npm run dev
```

ثم افتح http://localhost:3000

## اتصال قاعدة البيانات

توجد طبقة القراءة العامة الأولية في `lib/db`. راجع
[`lib/db/README.md`](lib/db/README.md) لمعرفة متغير البيئة وحدود الاتصال.
لا يلزم إعداد قاعدة بيانات لتشغيل الاختبارات:

```bash
npm run typecheck:public-db
npm run test:public-db
```
