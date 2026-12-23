import { version } from "@/package.json";
import { welcomeEnabled } from "@/lib/web/welcome";
import { Welcome } from "./welcome";

export function LaunchWelcome({ terminal = false }: { terminal?: boolean }): React.ReactNode {
  const preview = process.env.NODE_ENV === "development" && process.env.ASTRAA_PREVIEW === "2.0";
  if (!welcomeEnabled(version, preview)) return null;
  return <Welcome preview={preview} terminal={terminal} />;
}
