import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CALCULATOR_COMPONENTS } from "@/calculators/components";
import { CALCULATORS, calcPath, getCalculator } from "@/calculators/registry";
import { CalcPage } from "@/components/CalcPage";

export const dynamicParams = false;

export function generateStaticParams() {
  return CALCULATORS.map((c) => ({ category: c.category, slug: c.slug }));
}

type Params = Promise<{ category: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category, slug } = await params;
  const meta = getCalculator(category, slug);
  if (!meta) return {};
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: calcPath(meta) },
    openGraph: { title: meta.title, description: meta.description, url: calcPath(meta), type: "website" },
  };
}

export default async function Page({ params }: { params: Params }) {
  const { category, slug } = await params;
  const meta = getCalculator(category, slug);
  const Calculator = CALCULATOR_COMPONENTS[slug];
  if (!meta || !Calculator) notFound();
  return (
    <CalcPage meta={meta}>
      <Calculator />
    </CalcPage>
  );
}
