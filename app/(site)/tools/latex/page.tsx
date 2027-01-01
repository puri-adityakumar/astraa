import { latexMetadata } from "@/lib/site-metadata";
import { LatexEditor } from "@/components/latex/latex-editor";

export const metadata = latexMetadata;

export default function LatexPage(): React.JSX.Element {
  return <LatexEditor />;
}
