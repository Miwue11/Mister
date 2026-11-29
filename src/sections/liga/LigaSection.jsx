import { InstallGuide } from "./InstallGuide.jsx";
import { MisterConnection } from "./MisterConnection.jsx";
import { PushSettings } from "./PushSettings.jsx";
import { ThemeSettings } from "./ThemeSettings.jsx";
import { RatioSettings } from "./RatioSettings.jsx";
import { WhoAmI } from "./WhoAmI.jsx";

export const LigaSection = () => (
  <>
    <WhoAmI />
    <PushSettings />
    <ThemeSettings />
    <MisterConnection />
    <InstallGuide />
    <RatioSettings />
  </>
);
