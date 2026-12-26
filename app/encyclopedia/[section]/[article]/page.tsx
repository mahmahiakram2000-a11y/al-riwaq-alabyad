import Link from "next/link";
import { notFound } from "next/navigation";
import { encyclopediaArticles, encyclopediaSections } from "@/data/mock/encyclopedia-articles";

export function generateStaticParams(){return encyclopediaArticles.map(article=>({section:article.section,article:article.slug}));}
export async function generateMetadata({params}:{params:Promise<{section:string;article:string}>}){const {section,article:slug}=await params;const item=encyclopediaArticles.find(a=>a.section===section&&a.slug===slug);return {title:item?item.title+" | الموسوعة العقارية":"موضوع من الموسوعة",description:item?.excerpt};}
export default async function EncyclopediaArticlePage({params}:{params:Promise<{section:string;article:string}>}){
 const {section:sectionSlug,article:slug}=await params;const article=encyclopediaArticles.find(a=>a.section===sectionSlug&&a.slug===slug);const section=encyclopediaSections.find(s=>s.slug===sectionSlug);if(!article||!section)notFound();
 return <main dir="rtl" className="min-h-screen bg-[#F2F6F3] px-4 py-8 text-[#1D3029] sm:px-6 md:py-12"><div className="mx-auto max-w-6xl">
  <nav className="mb-6 rounded-xl border border-[#DFE8E1] bg-white px-4 py-3 text-xs font-bold text-[#58675D] shadow-sm"><Link href="/">الرواق الأبيض</Link><span className="mx-2">←</span><Link href="/encyclopedia">الموسوعة</Link><span className="mx-2">←</span><Link href={"/encyclopedia/"+section.slug}>{section.title}</Link></nav>
  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
   <article className="min-w-0 rounded-[26px] border border-[#DFE8E1] bg-white p-6 shadow-[0_8px_24px_rgba(24,44,67,.07)] md:p-10">
    <span className="inline-flex rounded-full border px-3 py-1.5 text-xs font-extrabold" style={{color:section.color,borderColor:section.color+"55",backgroundColor:section.tint}}>{section.title}</span>
    <h1 className="mt-5 text-2xl font-black leading-relaxed text-[#153B2E] md:text-4xl">{article.title}</h1><p className="mt-4 text-base leading-9 text-[#58675D]">{article.intro}</p>
    <div className="mt-5 flex flex-wrap gap-3 border-y border-[#E8EEE9] py-4 text-xs font-bold text-[#718176]"><span>فريق الرواق الأبيض</span><span>·</span><span>{article.readMinutes} دقائق قراءة تقديرية</span><span>·</span><span>مسودة تجريبية</span></div>
    <div className="mt-7 rounded-xl border border-[#E5D9BD] bg-[#FBF8EF] p-4 text-xs leading-7 text-[#74684D]"><strong>تنبيه تحريري:</strong> هذه مادة أولية تجريبية وليست مقالة منشورة أو مراجعة قانونياً أو فنياً. يجب تدقيق المعلومات وإضافة المراجع الرسمية ومراجعة مختص جزائري قبل اعتمادها.</div>
    <details className="mt-6 rounded-xl border border-[#DFE8E1] bg-[#F8FAF8] p-4 lg:hidden"><summary className="cursor-pointer text-sm font-extrabold text-[#214632]">فهرس الموضوع</summary><ol className="mt-3 space-y-2">{article.headings.map((item,i)=><li key={item.title}><a href={"#topic-"+i} className="text-sm leading-7 text-[#58675D]">{i+1}. {item.title}</a></li>)}</ol></details>
    <div className="mt-8 space-y-8">{article.headings.map((block,i)=><section key={block.title} id={"topic-"+i} className="scroll-mt-24"><h2 className="border-r-4 pr-4 text-xl font-black leading-9 text-[#214632]" style={{borderColor:section.color}}>{block.title}</h2>{block.paragraphs.map((p,j)=><p key={j} className="mt-4 text-base leading-9 text-[#405449]">{p}</p>)}</section>)}</div>
    <section className="mt-9 rounded-xl border border-[#C9DCE5] bg-[#EFF5F8] p-5"><h2 className="font-black text-[#315E76]">المصادر والمراجعة</h2><p className="mt-2 text-sm leading-8 text-[#526A76]">لم تُضف بعد مراجع رسمية موثقة لهذه المسودة. قبل النشر يجب تحديد النصوص القانونية أو الجهات الإدارية أو المراجع الفنية المناسبة، مع ذكر تاريخ الاطلاع وآخر مراجعة.</p></section>
    <div className="mt-8 flex flex-wrap gap-3"><Link href={"/encyclopedia/"+section.slug} className="rounded-xl border border-[#C8D8CD] bg-[#F5F8F5] px-5 py-3 text-sm font-bold text-[#285C49]">العودة إلى القسم</Link><Link href="/encyclopedia" className="rounded-xl bg-[#153B2E] px-5 py-3 text-sm font-bold text-white">العودة إلى الموسوعة</Link></div>
   </article>
   <aside className="hidden h-fit rounded-2xl lg:block border border-[#DFE8E1] bg-white p-5 shadow-sm lg:sticky lg:top-24"><h2 className="font-black text-[#153B2E]">فهرس الموضوع</h2><ol className="mt-4 space-y-3">{article.headings.map((item,i)=><li key={item.title}><a href={"#topic-"+i} className="text-sm font-semibold leading-7 text-[#58675D] hover:text-[#286448]">{i+1}. {item.title}</a></li>)}</ol><div className="mt-5 border-t border-[#E8EEE9] pt-4"><p className="text-xs leading-7 text-[#718176]">تُعرض هذه المسودة لأغراض التصميم والتطوير فقط، ولا يعتمد عليها لاتخاذ قرار قانوني أو مالي أو هندسي.</p></div></aside>
  </div>
 </div></main>;
}
