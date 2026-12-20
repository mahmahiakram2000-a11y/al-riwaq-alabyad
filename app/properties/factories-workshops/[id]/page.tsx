import { redirect } from "next/navigation";

type FactoryWorkshopDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function RetiredFactoryWorkshopDetailPage({
  params,
}: FactoryWorkshopDetailPageProps) {
  await params;
  redirect("/properties");
}
