import Link from "next/link";

function getDates() {
  const now = new Date();
  const options = { timeZone: "Africa/Algiers" };
  const gregorian = new Intl.DateTimeFormat("ar-DZ", {
    ...options, day: "numeric", month: "long", year: "numeric",
  }).format(now);
  let hijri = "التاريخ الهجري";
  try {
    hijri = new Intl.DateTimeFormat("ar-DZ-u-ca-islamic-umalqura", {
      ...options, day: "numeric", month: "long", year: "numeric",
    }).format(now);
  } catch {}
  return { gregorian, hijri };
}

export function SiteInfoBar() {
  const dates = getDates();
  return (
    <section className="site-info-bar" aria-label="معلومات المنصة">
      <div className="site-info-bar__inner">
        <div className="site-info-bar__dates" aria-label="التقويم الميلادي والهجري">
          <div className="calendar-date-card">
            <span className="calendar-date-label block">التاريخ الميلادي</span>
            <strong className="calendar-date-value block">{dates.gregorian}</strong>
          </div>
          <div className="calendar-date-card">
            <span className="calendar-date-label block">التاريخ الهجري</span>
            <strong className="calendar-date-value block">{dates.hijri}</strong>
          </div>
        </div>
        <details className="site-info-bar__notice">
          <summary><span aria-hidden="true">♧</span><span>التنبيهات</span><span aria-hidden="true">⌄</span></summary>
          <div className="site-info-bar__notice-panel">
            ستظهر هنا التنبيهات المتعلقة بحسابك أو بتحديثات المنصة عند تفعيل نظام الإشعارات.
          </div>
        </details>
        <div className="site-info-bar__visitors">
          <span aria-hidden="true" className="text-xl">◉</span>
          <span><small>عدد الزوار</small><strong>سيُفعّل بعد ربط الإحصاءات</strong></span>
          <Link className="site-info-bar__report" href="/report">إبلاغ عن خلل</Link>
        </div>
      </div>
    </section>
  );
}
