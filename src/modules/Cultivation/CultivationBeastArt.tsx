import Image from "next/image";
import { cultivationSceneBackground } from "./cultivationSceneArt";
import "./cultivationSceneArt.css";

export function CultivationBeastArt({ name, image, priority = false }: { name: string; image: string; priority?: boolean }) {
  const background = cultivationSceneBackground(name);
  return (
    <span className={`cultivation-beast-art${background ? " cultivation-beast-art--layered" : ""}`}>
      {background && <Image className="cultivation-beast-art__habitat" src={background} alt="" width={640} height={640} sizes="(max-width: 560px) 90vw, 520px" priority={priority} />}
      <Image className="cultivation-beast-art__creature" src={image} alt={name} width={640} height={640} sizes="(max-width: 560px) 90vw, 520px" priority={priority} />
    </span>
  );
}
