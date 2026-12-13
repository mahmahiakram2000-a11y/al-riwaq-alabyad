-- Al-Riwaq Al-Abyad
-- Initial category data: five groups and all approved sections.
-- Safe to run more than once: existing slugs are left unchanged,
-- including administrative visibility, activation, and ordering settings.
-- Run after database/migrations/0001_core_tables.sql.

BEGIN;

INSERT INTO categories (name, slug, type, parent_id, code, description, sort_order)
VALUES
  ('الأراضي المعروضة للبيع', 'lands-for-sale', 'group', NULL, NULL, 'الأراضي المعروضة للبيع بمختلف تصنيفاتها.', 1),
  ('المباني المعروضة للبيع', 'buildings-for-sale', 'group', NULL, NULL, 'المباني والعقارات المعروضة للبيع.', 2),
  ('المشاريع المعروضة للبيع', 'projects-for-sale', 'group', NULL, NULL, 'المشاريع والأصول المعروضة للبيع.', 3),
  ('العقارات المعروضة للكراء', 'properties-for-rent', 'group', NULL, NULL, 'العقارات والوحدات المعروضة للكراء.', 4),
  ('العقارات قيد الإنجاز والحجز', 'under-construction-and-reservation', 'group', NULL, NULL, 'العقارات قيد الإنجاز والبيع وفق صيغ الحجز والتعاقد المعتمدة.', 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO categories (name, slug, type, parent_id, code, description, sort_order)
SELECT
  section.name,
  section.slug,
  'section',
  parent.id,
  section.code,
  section.description,
  section.sort_order
FROM (
  VALUES
    ('أراضٍ في منطقة حضرية', 'urban-land', 'lands-for-sale', 'LU', 'أراضٍ واقعة ضمن المناطق الحضرية.', 1),
    ('أراضٍ في منطقة فلاحية', 'agricultural-land', 'lands-for-sale', 'LA', 'أراضٍ ذات طابع أو استعمال فلاحي.', 2),
    ('أراضٍ في منطقة صناعية', 'industrial-land', 'lands-for-sale', 'LI', 'أراضٍ واقعة ضمن المناطق الصناعية.', 3),
    ('أراضٍ في منطقة سياحية', 'tourist-land', 'lands-for-sale', 'LT', 'أراضٍ مخصصة أو واقعة ضمن المناطق السياحية.', 4),

    ('شقق داخل العمارات', 'apartments-for-sale', 'buildings-for-sale', 'AP', 'شقق سكنية داخل العمارات معروضة للبيع.', 1),
    ('منازل مستقلة', 'independent-houses-for-sale', 'buildings-for-sale', 'HS', 'منازل مستقلة معروضة للبيع.', 2),
    ('محلات تجارية', 'commercial-shops-for-sale', 'buildings-for-sale', 'CS', 'محلات تجارية معروضة للبيع.', 3),
    ('مكاتب خدماتية', 'service-offices-for-sale', 'buildings-for-sale', 'SO', 'مكاتب وفضاءات مخصصة للخدمات معروضة للبيع.', 4),

    ('المشاريع الاستثمارية', 'investment-projects', 'projects-for-sale', 'IP', 'مشاريع استثمارية قائمة ومتكاملة معروضة للبيع.', 1),
    ('المشاريع الفلاحية', 'agricultural-projects', 'projects-for-sale', 'FP', 'مشاريع فلاحية معروضة للبيع.', 2),
    ('التجهيزات الطبية', 'medical-equipment', 'projects-for-sale', 'ME', 'تجهيزات طبية معروضة للبيع.', 3),
    ('الأصول التجارية', 'commercial-assets', 'projects-for-sale', 'BA', 'أصول وأنشطة تجارية قائمة معروضة للبيع.', 4),

    ('محلات تجارية للكراء', 'commercial-shops-for-rent', 'properties-for-rent', 'RC', 'محلات تجارية معروضة للكراء.', 1),
    ('شقق داخل العمارات للكراء', 'apartments-for-rent', 'properties-for-rent', 'AR', 'شقق داخل العمارات معروضة للكراء.', 2),
    ('منازل مستقلة للكراء', 'independent-houses-for-rent', 'properties-for-rent', 'RH', 'منازل مستقلة معروضة للكراء.', 3),
    ('قاعات الأفراح', 'wedding-halls-for-rent', 'properties-for-rent', 'WH', 'قاعات أفراح معروضة للكراء.', 4),

    ('عقد حفظ الحق', 'reservation-contracts', 'under-construction-and-reservation', 'CR', 'عروض البيع وفق عقد حفظ الحق.', 1),
    ('عقد البيع على التصاميم', 'plan-sales', 'under-construction-and-reservation', 'VE', 'عروض البيع على التصاميم.', 2)
) AS section(name, slug, parent_slug, code, description, sort_order)
JOIN categories AS parent
  ON parent.slug = section.parent_slug
 AND parent.type = 'group'
ON CONFLICT (slug) DO NOTHING;

COMMIT;

-- Expected initial catalog: 5 groups and 18 sections.
-- Verify with:
-- SELECT type, COUNT(*) FROM categories GROUP BY type ORDER BY type;
-- SELECT code, name FROM categories WHERE type = 'section' ORDER BY code;
