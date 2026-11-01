import {LandingPage} from '@/modules/Marketing/LandingPage';
import {homeMetadata,siteJsonLd,serializeJsonLd} from '@/modules/Marketing/seo';

export const metadata=homeMetadata();

export default function Home() {
  return <><LandingPage/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(siteJsonLd())}}/></>;
}
